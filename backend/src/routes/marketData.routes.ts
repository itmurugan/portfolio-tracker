import { Router } from 'express';
import { Response } from 'express';
import { AuthRequest, authenticate } from '../middleware/auth';
import { getQuote, getBatchQuotes, getHistoricalData } from '../services/marketData.service';

const router = Router();

// All routes require authentication
router.use(authenticate);

router.get('/quote/:symbol', async (req: AuthRequest, res: Response) => {
  try {
    const { symbol } = req.params;
    const quote = await getQuote(symbol);
    
    if (!quote) {
      return res.status(404).json({ error: 'Quote not found' });
    }
    
    res.json({ quote });
  } catch (error) {
    console.error('Quote error:', error);
    res.status(500).json({ error: 'Failed to fetch quote' });
  }
});

router.post('/quotes', async (req: AuthRequest, res: Response) => {
  try {
    const { symbols } = req.body;
    
    if (!Array.isArray(symbols)) {
      return res.status(400).json({ error: 'Symbols must be an array' });
    }
    
    const quotes = await getBatchQuotes(symbols);
    const quotesObject = Object.fromEntries(quotes);
    
    res.json({ quotes: quotesObject });
  } catch (error) {
    console.error('Batch quotes error:', error);
    res.status(500).json({ error: 'Failed to fetch quotes' });
  }
});

router.get('/historical/:symbol', async (req: AuthRequest, res: Response) => {
  try {
    const { symbol } = req.params;
    const { interval = 'daily' } = req.query;
    
    const data = await getHistoricalData(
      symbol,
      interval as 'daily' | 'weekly' | 'monthly'
    );
    
    if (!data) {
      return res.status(404).json({ error: 'Historical data not found' });
    }
    
    res.json({ data });
  } catch (error) {
    console.error('Historical data error:', error);
    res.status(500).json({ error: 'Failed to fetch historical data' });
  }
});

export default router;