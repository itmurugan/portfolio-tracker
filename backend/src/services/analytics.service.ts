import db from '../database/db';
import priceUpdateService from './priceUpdate.service';

interface PortfolioMetrics {
  portfolioId: string;
  totalValue: number;
  totalCost: number;
  totalGain: number;
  totalGainPercent: number;
  dayChange: number;
  dayChangePercent: number;
  weekChange: number;
  weekChangePercent: number;
  monthChange: number;
  monthChangePercent: number;
  yearChange: number;
  yearChangePercent: number;
}

interface AssetAllocation {
  symbol: string;
  name: string;
  quantity: number;
  avgCost: number;
  currentPrice: number;
  marketValue: number;
  gain: number;
  gainPercent: number;
  allocation: number; // percentage of portfolio
}

interface PerformanceHistory {
  date: string;
  value: number;
  change: number;
  changePercent: number;
}

export class AnalyticsService {
  async getPortfolioMetrics(portfolioId: string): Promise<PortfolioMetrics> {
    // Get current holdings
    const holdings = await db('holdings')
      .where('portfolio_id', portfolioId)
      .select('*');
    
    // Get latest prices
    const symbols = holdings.map(h => h.symbol);
    const priceMap = await priceUpdateService.getLatestPrices(symbols);
    
    // Calculate total value and cost
    let totalValue = 0;
    let totalCost = 0;
    
    for (const holding of holdings) {
      const currentPrice = priceMap.get(holding.symbol.toUpperCase()) || 0;
      const marketValue = holding.quantity * currentPrice;
      const cost = holding.quantity * holding.avg_cost;
      
      totalValue += marketValue;
      totalCost += cost;
    }
    
    const totalGain = totalValue - totalCost;
    const totalGainPercent = totalCost > 0 ? (totalGain / totalCost) * 100 : 0;
    
    // Get historical performance
    const today = new Date();
    const dayAgo = new Date(today.getTime() - 24 * 60 * 60 * 1000);
    const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
    const monthAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);
    const yearAgo = new Date(today.getTime() - 365 * 24 * 60 * 60 * 1000);
    
    const [daySnapshot, weekSnapshot, monthSnapshot, yearSnapshot] = await Promise.all([
      this.getSnapshotValue(portfolioId, dayAgo),
      this.getSnapshotValue(portfolioId, weekAgo),
      this.getSnapshotValue(portfolioId, monthAgo),
      this.getSnapshotValue(portfolioId, yearAgo)
    ]);
    
    return {
      portfolioId,
      totalValue,
      totalCost,
      totalGain,
      totalGainPercent,
      dayChange: totalValue - (daySnapshot || totalValue),
      dayChangePercent: daySnapshot ? ((totalValue - daySnapshot) / daySnapshot) * 100 : 0,
      weekChange: totalValue - (weekSnapshot || totalValue),
      weekChangePercent: weekSnapshot ? ((totalValue - weekSnapshot) / weekSnapshot) * 100 : 0,
      monthChange: totalValue - (monthSnapshot || totalValue),
      monthChangePercent: monthSnapshot ? ((totalValue - monthSnapshot) / monthSnapshot) * 100 : 0,
      yearChange: totalValue - (yearSnapshot || totalValue),
      yearChangePercent: yearSnapshot ? ((totalValue - yearSnapshot) / yearSnapshot) * 100 : 0
    };
  }

  async getAssetAllocation(portfolioId: string): Promise<AssetAllocation[]> {
    const holdings = await db('holdings')
      .where('portfolio_id', portfolioId)
      .select('*');
    
    if (holdings.length === 0) return [];
    
    const symbols = holdings.map(h => h.symbol);
    const priceMap = await priceUpdateService.getLatestPrices(symbols);
    
    let totalValue = 0;
    const allocations: AssetAllocation[] = [];
    
    // First pass: calculate total value
    for (const holding of holdings) {
      const currentPrice = priceMap.get(holding.symbol.toUpperCase()) || 0;
      totalValue += holding.quantity * currentPrice;
    }
    
    // Second pass: calculate allocations
    for (const holding of holdings) {
      const currentPrice = priceMap.get(holding.symbol.toUpperCase()) || 0;
      const marketValue = holding.quantity * currentPrice;
      const cost = holding.quantity * holding.avg_cost;
      const gain = marketValue - cost;
      const gainPercent = cost > 0 ? (gain / cost) * 100 : 0;
      const allocation = totalValue > 0 ? (marketValue / totalValue) * 100 : 0;
      
      allocations.push({
        symbol: holding.symbol,
        name: holding.name || holding.symbol,
        quantity: holding.quantity,
        avgCost: holding.avg_cost,
        currentPrice,
        marketValue,
        gain,
        gainPercent,
        allocation
      });
    }
    
    // Sort by allocation percentage (largest first)
    allocations.sort((a, b) => b.allocation - a.allocation);
    
    return allocations;
  }

  async getPerformanceHistory(
    portfolioId: string, 
    days: number = 30
  ): Promise<PerformanceHistory[]> {
    const endDate = new Date();
    const startDate = new Date(endDate.getTime() - days * 24 * 60 * 60 * 1000);
    
    const snapshots = await db('portfolio_snapshots')
      .where('portfolio_id', portfolioId)
      .whereBetween('date', [
        startDate.toISOString().split('T')[0],
        endDate.toISOString().split('T')[0]
      ])
      .orderBy('date', 'asc')
      .select('*');
    
    const history: PerformanceHistory[] = [];
    let previousValue = 0;
    
    for (const snapshot of snapshots) {
      const change = previousValue > 0 ? snapshot.total_value - previousValue : 0;
      const changePercent = previousValue > 0 ? (change / previousValue) * 100 : 0;
      
      history.push({
        date: snapshot.date,
        value: snapshot.total_value,
        change,
        changePercent
      });
      
      previousValue = snapshot.total_value;
    }
    
    return history;
  }

  async getTopPerformers(userId: string, limit: number = 5): Promise<AssetAllocation[]> {
    // Get all portfolios for user
    const portfolios = await db('portfolios')
      .where('user_id', userId)
      .select('id');
    
    const allAssets: AssetAllocation[] = [];
    
    for (const portfolio of portfolios) {
      const assets = await this.getAssetAllocation(portfolio.id);
      allAssets.push(...assets);
    }
    
    // Sort by gain percentage and return top performers
    allAssets.sort((a, b) => b.gainPercent - a.gainPercent);
    return allAssets.slice(0, limit);
  }

  async getWorstPerformers(userId: string, limit: number = 5): Promise<AssetAllocation[]> {
    const portfolios = await db('portfolios')
      .where('user_id', userId)
      .select('id');
    
    const allAssets: AssetAllocation[] = [];
    
    for (const portfolio of portfolios) {
      const assets = await this.getAssetAllocation(portfolio.id);
      allAssets.push(...assets);
    }
    
    // Sort by gain percentage (ascending) and return worst performers
    allAssets.sort((a, b) => a.gainPercent - b.gainPercent);
    return allAssets.slice(0, limit);
  }

  private async getSnapshotValue(portfolioId: string, date: Date): Promise<number | null> {
    const snapshot = await db('portfolio_snapshots')
      .where('portfolio_id', portfolioId)
      .where('date', '<=', date.toISOString().split('T')[0])
      .orderBy('date', 'desc')
      .first();
    
    return snapshot ? snapshot.total_value : null;
  }

  async updateAssetPerformance(portfolioId: string): Promise<void> {
    const holdings = await db('holdings')
      .where('portfolio_id', portfolioId)
      .select('*');
    
    const symbols = holdings.map(h => h.symbol);
    const priceMap = await priceUpdateService.getLatestPrices(symbols);
    const date = new Date().toISOString().split('T')[0];
    
    for (const holding of holdings) {
      const currentPrice = priceMap.get(holding.symbol.toUpperCase()) || 0;
      const marketValue = holding.quantity * currentPrice;
      const unrealizedGain = marketValue - (holding.quantity * holding.avg_cost);
      const unrealizedGainPercent = holding.avg_cost > 0 
        ? (unrealizedGain / (holding.quantity * holding.avg_cost)) * 100 
        : 0;
      
      await db('asset_performance').insert({
        portfolio_id: portfolioId,
        symbol: holding.symbol,
        date,
        quantity: holding.quantity,
        avg_cost: holding.avg_cost,
        current_price: currentPrice,
        market_value: marketValue,
        unrealized_gain: unrealizedGain,
        unrealized_gain_percent: unrealizedGainPercent,
        created_at: new Date()
      }).onConflict(['portfolio_id', 'symbol', 'date']).merge();
    }
  }

  async calculateReturns(portfolioId: string): Promise<{
    totalReturn: number;
    totalReturnPercent: number;
    annualizedReturn: number;
    cagr: number;
  }> {
    // Get all transactions to calculate total invested
    const transactions = await db('transactions')
      .where('portfolio_id', portfolioId)
      .select('*');
    
    let totalInvested = 0;
    let totalProceeds = 0;
    const firstTransactionDate = transactions.length > 0 
      ? new Date(Math.min(...transactions.map(t => new Date(t.date).getTime())))
      : new Date();
    
    for (const transaction of transactions) {
      if (transaction.type === 'BUY') {
        totalInvested += transaction.quantity * transaction.price + (transaction.fees || 0);
      } else if (transaction.type === 'SELL') {
        totalProceeds += transaction.quantity * transaction.price - (transaction.fees || 0);
      }
    }
    
    // Get current portfolio value
    const currentValue = await priceUpdateService.calculatePortfolioValue(portfolioId);
    
    // Calculate returns
    const totalReturn = (currentValue + totalProceeds) - totalInvested;
    const totalReturnPercent = totalInvested > 0 ? (totalReturn / totalInvested) * 100 : 0;
    
    // Calculate annualized return
    const years = (new Date().getTime() - firstTransactionDate.getTime()) / (365 * 24 * 60 * 60 * 1000);
    const annualizedReturn = years > 0 ? totalReturnPercent / years : 0;
    
    // Calculate CAGR (Compound Annual Growth Rate)
    const endValue = currentValue + totalProceeds;
    const cagr = years > 0 && totalInvested > 0
      ? (Math.pow(endValue / totalInvested, 1 / years) - 1) * 100
      : 0;
    
    return {
      totalReturn,
      totalReturnPercent,
      annualizedReturn,
      cagr
    };
  }
}

export default new AnalyticsService();