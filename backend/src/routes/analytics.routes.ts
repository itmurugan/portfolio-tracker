import { Router, Request, Response } from 'express';
import { authenticate } from '../middleware/auth';
import analyticsService from '../services/analytics.service';
import priceUpdateService from '../services/priceUpdate.service';
import schedulerService from '../services/scheduler.service';

const router = Router();

// Get portfolio metrics
router.get('/portfolio/:portfolioId/metrics', authenticate, async (req: Request, res: Response) => {
  try {
    const { portfolioId } = req.params;
    const metrics = await analyticsService.getPortfolioMetrics(portfolioId);
    res.json(metrics);
  } catch (error) {
    console.error('Error fetching portfolio metrics:', error);
    res.status(500).json({ error: 'Failed to fetch portfolio metrics' });
  }
});

// Get asset allocation
router.get('/portfolio/:portfolioId/allocation', authenticate, async (req: Request, res: Response) => {
  try {
    const { portfolioId } = req.params;
    const allocation = await analyticsService.getAssetAllocation(portfolioId);
    res.json(allocation);
  } catch (error) {
    console.error('Error fetching asset allocation:', error);
    res.status(500).json({ error: 'Failed to fetch asset allocation' });
  }
});

// Get performance history
router.get('/portfolio/:portfolioId/performance', authenticate, async (req: Request, res: Response) => {
  try {
    const { portfolioId } = req.params;
    const { days = '30' } = req.query;
    const performance = await analyticsService.getPerformanceHistory(
      portfolioId, 
      parseInt(days as string)
    );
    res.json(performance);
  } catch (error) {
    console.error('Error fetching performance history:', error);
    res.status(500).json({ error: 'Failed to fetch performance history' });
  }
});

// Get portfolio returns
router.get('/portfolio/:portfolioId/returns', authenticate, async (req: Request, res: Response) => {
  try {
    const { portfolioId } = req.params;
    const returns = await analyticsService.calculateReturns(portfolioId);
    res.json(returns);
  } catch (error) {
    console.error('Error calculating returns:', error);
    res.status(500).json({ error: 'Failed to calculate returns' });
  }
});

// Get top performers across all portfolios
router.get('/top-performers', authenticate, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    const { limit = '5' } = req.query;
    const topPerformers = await analyticsService.getTopPerformers(
      userId, 
      parseInt(limit as string)
    );
    res.json(topPerformers);
  } catch (error) {
    console.error('Error fetching top performers:', error);
    res.status(500).json({ error: 'Failed to fetch top performers' });
  }
});

// Get worst performers across all portfolios
router.get('/worst-performers', authenticate, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    const { limit = '5' } = req.query;
    const worstPerformers = await analyticsService.getWorstPerformers(
      userId, 
      parseInt(limit as string)
    );
    res.json(worstPerformers);
  } catch (error) {
    console.error('Error fetching worst performers:', error);
    res.status(500).json({ error: 'Failed to fetch worst performers' });
  }
});

// Trigger manual price update (admin only or limited use)
router.post('/update-prices', authenticate, async (req: Request, res: Response) => {
  try {
    // Add rate limiting or admin check here in production
    await schedulerService.triggerPriceUpdate();
    res.json({ message: 'Price update triggered successfully' });
  } catch (error) {
    console.error('Error triggering price update:', error);
    res.status(500).json({ error: 'Failed to trigger price update' });
  }
});

// Get latest prices for symbols
router.post('/prices/latest', authenticate, async (req: Request, res: Response) => {
  try {
    const { symbols } = req.body;
    if (!symbols || !Array.isArray(symbols)) {
      return res.status(400).json({ error: 'Symbols array required' });
    }
    
    const prices = await priceUpdateService.fetchMultiplePrices(symbols);
    const priceData = Array.from(prices.entries()).map(([symbol, data]) => ({
      symbol,
      ...data
    }));
    
    res.json(priceData);
  } catch (error) {
    console.error('Error fetching latest prices:', error);
    res.status(500).json({ error: 'Failed to fetch latest prices' });
  }
});

// Get historical prices for a symbol
router.get('/prices/:symbol/history', authenticate, async (req: Request, res: Response) => {
  try {
    const { symbol } = req.params;
    const { period = '30' } = req.query;
    
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(period as string));
    
    const history = await priceUpdateService.fetchHistoricalPrices(
      symbol,
      startDate,
      endDate
    );
    
    res.json(history);
  } catch (error) {
    console.error('Error fetching historical prices:', error);
    res.status(500).json({ error: 'Failed to fetch historical prices' });
  }
});

// Get scheduler status
router.get('/scheduler/status', authenticate, async (req: Request, res: Response) => {
  try {
    const status = schedulerService.getTaskStatus();
    res.json(status);
  } catch (error) {
    console.error('Error fetching scheduler status:', error);
    res.status(500).json({ error: 'Failed to fetch scheduler status' });
  }
});

export default router;