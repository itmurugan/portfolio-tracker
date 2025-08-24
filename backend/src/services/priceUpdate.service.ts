import yahooFinance from 'yahoo-finance2';
import db from '../database/db';

interface PriceData {
  symbol: string;
  price: number;
  previousClose: number;
  change: number;
  changePercent: number;
  marketCap?: number;
  volume?: number;
  updatedAt: Date;
}

interface HistoricalPrice {
  symbol: string;
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export class PriceUpdateService {
  async fetchCurrentPrice(symbol: string): Promise<PriceData | null> {
    try {
      const quote = await yahooFinance.quote(symbol);
      
      return {
        symbol: symbol.toUpperCase(),
        price: quote.regularMarketPrice || 0,
        previousClose: quote.regularMarketPreviousClose || 0,
        change: quote.regularMarketChange || 0,
        changePercent: quote.regularMarketChangePercent || 0,
        marketCap: quote.marketCap,
        volume: quote.regularMarketVolume,
        updatedAt: new Date()
      };
    } catch (error) {
      console.error(`Error fetching price for ${symbol}:`, error);
      return null;
    }
  }

  async fetchMultiplePrices(symbols: string[]): Promise<Map<string, PriceData>> {
    const priceMap = new Map<string, PriceData>();
    
    // Fetch prices in batches to avoid rate limiting
    const batchSize = 10;
    for (let i = 0; i < symbols.length; i += batchSize) {
      const batch = symbols.slice(i, i + batchSize);
      const promises = batch.map(symbol => this.fetchCurrentPrice(symbol));
      const results = await Promise.all(promises);
      
      results.forEach((price, index) => {
        if (price) {
          priceMap.set(batch[index].toUpperCase(), price);
        }
      });
      
      // Add small delay between batches to avoid rate limiting
      if (i + batchSize < symbols.length) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }
    
    return priceMap;
  }

  async fetchHistoricalPrices(
    symbol: string, 
    period1: Date, 
    period2: Date = new Date()
  ): Promise<HistoricalPrice[]> {
    try {
      const result = await yahooFinance.historical(symbol, {
        period1,
        period2,
        interval: '1d'
      });
      
      return result.map(day => ({
        symbol: symbol.toUpperCase(),
        date: day.date.toISOString().split('T')[0],
        open: day.open,
        high: day.high,
        low: day.low,
        close: day.close,
        volume: day.volume
      }));
    } catch (error) {
      console.error(`Error fetching historical prices for ${symbol}:`, error);
      return [];
    }
  }

  async updatePriceHistory(symbol: string, priceData: PriceData): Promise<void> {
    const date = new Date().toISOString().split('T')[0];
    
    await db('price_history').insert({
      symbol: symbol.toUpperCase(),
      date,
      price: priceData.price,
      previous_close: priceData.previousClose,
      change: priceData.change,
      change_percent: priceData.changePercent,
      volume: priceData.volume,
      market_cap: priceData.marketCap,
      created_at: new Date(),
      updated_at: new Date()
    }).onConflict(['symbol', 'date']).merge();
  }

  async getLatestPrices(symbols: string[]): Promise<Map<string, number>> {
    const prices = await db('price_history')
      .whereIn('symbol', symbols.map(s => s.toUpperCase()))
      .andWhere('date', db.raw('(SELECT MAX(date) FROM price_history)'))
      .select('symbol', 'price');
    
    const priceMap = new Map<string, number>();
    prices.forEach(row => {
      priceMap.set(row.symbol, row.price);
    });
    
    return priceMap;
  }

  async getAllUniqueSymbols(): Promise<string[]> {
    const holdings = await db('holdings')
      .distinct('symbol')
      .whereNotNull('symbol')
      .pluck('symbol');
    
    const transactions = await db('transactions')
      .distinct('symbol')
      .whereNotNull('symbol')
      .pluck('symbol');
    
    const uniqueSymbols = [...new Set([...holdings, ...transactions])];
    return uniqueSymbols.filter(s => s && s.length > 0);
  }

  async updateAllPrices(): Promise<void> {
    console.log('Starting daily price update...');
    
    try {
      const symbols = await this.getAllUniqueSymbols();
      
      if (symbols.length === 0) {
        console.log('No symbols to update');
        return;
      }
      
      console.log(`Updating prices for ${symbols.length} symbols...`);
      const priceMap = await this.fetchMultiplePrices(symbols);
      
      for (const [symbol, priceData] of priceMap) {
        await this.updatePriceHistory(symbol, priceData);
      }
      
      console.log(`Successfully updated ${priceMap.size} prices`);
      
      // Update portfolio snapshots after price update
      await this.createPortfolioSnapshots();
      
    } catch (error) {
      console.error('Error updating prices:', error);
    }
  }

  async createPortfolioSnapshots(): Promise<void> {
    const date = new Date().toISOString().split('T')[0];
    
    // Get all portfolios
    const portfolios = await db('portfolios').select('*');
    
    for (const portfolio of portfolios) {
      const totalValue = await this.calculatePortfolioValue(portfolio.id);
      
      await db('portfolio_snapshots').insert({
        portfolio_id: portfolio.id,
        date,
        total_value: totalValue,
        created_at: new Date()
      }).onConflict(['portfolio_id', 'date']).merge();
    }
    
    console.log(`Created snapshots for ${portfolios.length} portfolios`);
  }

  async calculatePortfolioValue(portfolioId: string): Promise<number> {
    const holdings = await db('holdings')
      .where('portfolio_id', portfolioId)
      .select('symbol', 'quantity');
    
    if (holdings.length === 0) return 0;
    
    const symbols = holdings.map(h => h.symbol);
    const latestPrices = await this.getLatestPrices(symbols);
    
    let totalValue = 0;
    for (const holding of holdings) {
      const price = latestPrices.get(holding.symbol.toUpperCase()) || 0;
      totalValue += holding.quantity * price;
    }
    
    return totalValue;
  }
}

export default new PriceUpdateService();