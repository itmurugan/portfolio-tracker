import { Router } from 'express';
import { Response } from 'express';
import { AuthRequest, authenticate } from '../middleware/auth';
import db from '../database/db';
import { getBatchQuotes } from '../services/marketData.service';

const router = Router();

// All routes require authentication
router.use(authenticate);

router.get('/overview', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId;

    // Get all portfolios
    const portfolios = await db('portfolios')
      .where({ user_id: userId, is_active: true });

    // Get all holdings across all portfolios
    const holdings = await db('holdings as h')
      .join('portfolios as p', 'h.portfolio_id', 'p.id')
      .where({ 'p.user_id': userId, 'p.is_active': true })
      .select('h.*', 'p.name as portfolio_name');

    // Get unique symbols for batch quote
    const symbols = [...new Set(holdings.map(h => h.symbol))];
    const quotes = await getBatchQuotes(symbols);

    // Update holdings with current prices
    for (const holding of holdings) {
      const quote = quotes.get(holding.symbol);
      if (quote) {
        const currentValue = holding.quantity * quote.price;
        const unrealizedGainLoss = currentValue - holding.total_cost;
        const unrealizedGainLossPercent = (unrealizedGainLoss / holding.total_cost) * 100;

        // Update in database
        await db('holdings')
          .where({ id: holding.id })
          .update({
            current_price: quote.price,
            current_value: currentValue,
            unrealized_gain_loss: unrealizedGainLoss,
            unrealized_gain_loss_percent: unrealizedGainLossPercent,
            last_updated: new Date()
          });

        // Update local object for response
        holding.current_price = quote.price;
        holding.current_value = currentValue;
        holding.unrealized_gain_loss = unrealizedGainLoss;
        holding.unrealized_gain_loss_percent = unrealizedGainLossPercent;
      }
    }

    // Calculate total portfolio values
    const portfolioSummaries = await Promise.all(
      portfolios.map(async (portfolio) => {
        const portfolioHoldings = holdings.filter(h => h.portfolio_id === portfolio.id);
        
        const totalValue = portfolioHoldings.reduce((sum, h) => sum + (h.current_value || 0), 0);
        const totalCost = portfolioHoldings.reduce((sum, h) => sum + h.total_cost, 0);
        const totalGainLoss = totalValue - totalCost;
        const totalGainLossPercent = totalCost > 0 ? (totalGainLoss / totalCost) * 100 : 0;

        return {
          ...portfolio,
          totalValue,
          totalCost,
          totalGainLoss,
          totalGainLossPercent,
          holdingsCount: portfolioHoldings.length
        };
      })
    );

    // Overall summary
    const overallTotalValue = portfolioSummaries.reduce((sum, p) => sum + p.totalValue, 0);
    const overallTotalCost = portfolioSummaries.reduce((sum, p) => sum + p.totalCost, 0);
    const overallTotalGainLoss = overallTotalValue - overallTotalCost;
    const overallTotalGainLossPercent = overallTotalCost > 0 
      ? (overallTotalGainLoss / overallTotalCost) * 100 
      : 0;

    // Recent transactions
    const recentTransactions = await db('transactions as t')
      .join('portfolios as p', 't.portfolio_id', 'p.id')
      .where({ 'p.user_id': userId })
      .select('t.*', 'p.name as portfolio_name')
      .orderBy('t.transaction_date', 'desc')
      .limit(10);

    // Top performers
    const topPerformers = holdings
      .filter(h => h.unrealized_gain_loss_percent)
      .sort((a, b) => b.unrealized_gain_loss_percent - a.unrealized_gain_loss_percent)
      .slice(0, 5);

    const bottomPerformers = holdings
      .filter(h => h.unrealized_gain_loss_percent)
      .sort((a, b) => a.unrealized_gain_loss_percent - b.unrealized_gain_loss_percent)
      .slice(0, 5);

    res.json({
      overview: {
        totalValue: overallTotalValue,
        totalCost: overallTotalCost,
        totalGainLoss: overallTotalGainLoss,
        totalGainLossPercent: overallTotalGainLossPercent,
        portfoliosCount: portfolios.length,
        totalHoldings: holdings.length
      },
      portfolios: portfolioSummaries,
      recentTransactions,
      topPerformers,
      bottomPerformers
    });
  } catch (error) {
    console.error('Dashboard overview error:', error);
    res.status(500).json({ error: 'Failed to fetch dashboard data' });
  }
});

export default router;