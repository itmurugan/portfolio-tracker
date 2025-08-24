import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import db from '../database/db';
import { AppError } from '../middleware/errorHandler';

export const createPortfolio = async (req: AuthRequest, res: Response) => {
  try {
    const { name, description, currency = 'USD' } = req.body;
    const userId = req.userId;

    // Check if portfolio with same name exists
    const existing = await db('portfolios')
      .where({ user_id: userId, name })
      .first();
    
    if (existing) {
      throw new AppError('Portfolio with this name already exists', 400);
    }

    const [portfolio] = await db('portfolios')
      .insert({
        user_id: userId,
        name,
        description,
        currency,
        is_default: false
      })
      .returning('*');

    res.status(201).json({ portfolio });
  } catch (error) {
    if (error instanceof AppError) {
      return res.status(error.statusCode).json({ error: error.message });
    }
    console.error('Create portfolio error:', error);
    res.status(500).json({ error: 'Failed to create portfolio' });
  }
};

export const getPortfolios = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId;

    const portfolios = await db('portfolios')
      .where({ user_id: userId, is_active: true })
      .orderBy('is_default', 'desc')
      .orderBy('created_at', 'desc');

    // Get total values for each portfolio
    const portfolioValues = await Promise.all(
      portfolios.map(async (portfolio) => {
        const holdings = await db('holdings')
          .where({ portfolio_id: portfolio.id })
          .select(
            db.raw('SUM(current_value) as total_value'),
            db.raw('SUM(unrealized_gain_loss) as total_gain_loss')
          )
          .first();

        return {
          ...portfolio,
          total_value: parseFloat(holdings?.total_value || '0'),
          total_gain_loss: parseFloat(holdings?.total_gain_loss || '0')
        };
      })
    );

    res.json({ portfolios: portfolioValues });
  } catch (error) {
    console.error('Get portfolios error:', error);
    res.status(500).json({ error: 'Failed to fetch portfolios' });
  }
};

export const getPortfolioById = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.userId;

    const portfolio = await db('portfolios')
      .where({ id, user_id: userId })
      .first();

    if (!portfolio) {
      throw new AppError('Portfolio not found', 404);
    }

    // Get holdings
    const holdings = await db('holdings')
      .where({ portfolio_id: id })
      .orderBy('current_value', 'desc');

    // Get recent transactions
    const transactions = await db('transactions')
      .where({ portfolio_id: id })
      .orderBy('transaction_date', 'desc')
      .limit(10);

    // Calculate totals
    const totals = await db('holdings')
      .where({ portfolio_id: id })
      .select(
        db.raw('SUM(current_value) as total_value'),
        db.raw('SUM(total_cost) as total_cost'),
        db.raw('SUM(unrealized_gain_loss) as total_gain_loss')
      )
      .first();

    res.json({
      portfolio,
      holdings,
      recentTransactions: transactions,
      summary: {
        totalValue: parseFloat(totals?.total_value || '0'),
        totalCost: parseFloat(totals?.total_cost || '0'),
        totalGainLoss: parseFloat(totals?.total_gain_loss || '0'),
        totalGainLossPercent: totals?.total_cost > 0 
          ? ((totals.total_value - totals.total_cost) / totals.total_cost * 100)
          : 0
      }
    });
  } catch (error) {
    if (error instanceof AppError) {
      return res.status(error.statusCode).json({ error: error.message });
    }
    console.error('Get portfolio error:', error);
    res.status(500).json({ error: 'Failed to fetch portfolio' });
  }
};

export const updatePortfolio = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { name, description } = req.body;
    const userId = req.userId;

    const portfolio = await db('portfolios')
      .where({ id, user_id: userId })
      .first();

    if (!portfolio) {
      throw new AppError('Portfolio not found', 404);
    }

    await db('portfolios')
      .where({ id })
      .update({
        name,
        description,
        updated_at: new Date()
      });

    const updated = await db('portfolios').where({ id }).first();

    res.json({ portfolio: updated });
  } catch (error) {
    if (error instanceof AppError) {
      return res.status(error.statusCode).json({ error: error.message });
    }
    console.error('Update portfolio error:', error);
    res.status(500).json({ error: 'Failed to update portfolio' });
  }
};

export const deletePortfolio = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.userId;

    const portfolio = await db('portfolios')
      .where({ id, user_id: userId })
      .first();

    if (!portfolio) {
      throw new AppError('Portfolio not found', 404);
    }

    if (portfolio.is_default) {
      throw new AppError('Cannot delete default portfolio', 400);
    }

    await db('portfolios')
      .where({ id })
      .update({ is_active: false });

    res.json({ message: 'Portfolio deleted successfully' });
  } catch (error) {
    if (error instanceof AppError) {
      return res.status(error.statusCode).json({ error: error.message });
    }
    console.error('Delete portfolio error:', error);
    res.status(500).json({ error: 'Failed to delete portfolio' });
  }
};