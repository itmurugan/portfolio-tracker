import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import db from '../database/db';
import { AppError } from '../middleware/errorHandler';
import { updateHoldings } from '../services/holdings.service';
import { getQuote } from '../services/marketData.service';

export const createTransaction = async (req: AuthRequest, res: Response) => {
  try {
    const {
      portfolioId,
      symbol,
      transactionType,
      assetType = 'STOCK',
      quantity,
      price,
      fees = 0,
      transactionDate,
      notes
    } = req.body;
    const userId = req.userId;

    // Verify portfolio ownership
    const portfolio = await db('portfolios')
      .where({ id: portfolioId, user_id: userId })
      .first();

    if (!portfolio) {
      throw new AppError('Portfolio not found', 404);
    }

    // Create transaction
    const [transaction] = await db('transactions')
      .insert({
        portfolio_id: portfolioId,
        symbol: symbol.toUpperCase(),
        transaction_type: transactionType,
        asset_type: assetType,
        quantity,
        price,
        fees,
        transaction_date: transactionDate,
        notes
      })
      .returning('*');

    // Update holdings
    await updateHoldings(portfolioId, symbol, assetType);

    // Fetch current price
    try {
      const quote = await getQuote(symbol);
      if (quote) {
        await db('holdings')
          .where({ portfolio_id: portfolioId, symbol: symbol.toUpperCase() })
          .update({
            current_price: quote.price,
            current_value: db.raw('quantity * ?', [quote.price]),
            unrealized_gain_loss: db.raw('(quantity * ?) - total_cost', [quote.price]),
            unrealized_gain_loss_percent: db.raw('((quantity * ?) - total_cost) / total_cost * 100', [quote.price]),
            last_updated: new Date()
          });
      }
    } catch (error) {
      console.error('Failed to fetch current price:', error);
    }

    res.status(201).json({ transaction });
  } catch (error) {
    if (error instanceof AppError) {
      return res.status(error.statusCode).json({ error: error.message });
    }
    console.error('Create transaction error:', error);
    res.status(500).json({ error: 'Failed to create transaction' });
  }
};

export const getTransactions = async (req: AuthRequest, res: Response) => {
  try {
    const { portfolioId } = req.params;
    const userId = req.userId;

    // Verify portfolio ownership
    const portfolio = await db('portfolios')
      .where({ id: portfolioId, user_id: userId })
      .first();

    if (!portfolio) {
      throw new AppError('Portfolio not found', 404);
    }

    const transactions = await db('transactions')
      .where({ portfolio_id: portfolioId })
      .orderBy('transaction_date', 'desc')
      .orderBy('created_at', 'desc');

    res.json({ transactions });
  } catch (error) {
    if (error instanceof AppError) {
      return res.status(error.statusCode).json({ error: error.message });
    }
    console.error('Get transactions error:', error);
    res.status(500).json({ error: 'Failed to fetch transactions' });
  }
};

export const updateTransaction = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.userId;
    const updates = req.body;

    // Get transaction with portfolio
    const transaction = await db('transactions as t')
      .join('portfolios as p', 't.portfolio_id', 'p.id')
      .where({ 't.id': id, 'p.user_id': userId })
      .select('t.*')
      .first();

    if (!transaction) {
      throw new AppError('Transaction not found', 404);
    }

    // Update transaction
    await db('transactions')
      .where({ id })
      .update({
        ...updates,
        updated_at: new Date()
      });

    // Update holdings
    await updateHoldings(transaction.portfolio_id, transaction.symbol, transaction.asset_type);

    const updated = await db('transactions').where({ id }).first();

    res.json({ transaction: updated });
  } catch (error) {
    if (error instanceof AppError) {
      return res.status(error.statusCode).json({ error: error.message });
    }
    console.error('Update transaction error:', error);
    res.status(500).json({ error: 'Failed to update transaction' });
  }
};

export const deleteTransaction = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.userId;

    // Get transaction with portfolio
    const transaction = await db('transactions as t')
      .join('portfolios as p', 't.portfolio_id', 'p.id')
      .where({ 't.id': id, 'p.user_id': userId })
      .select('t.*')
      .first();

    if (!transaction) {
      throw new AppError('Transaction not found', 404);
    }

    // Delete transaction
    await db('transactions').where({ id }).del();

    // Update holdings
    await updateHoldings(transaction.portfolio_id, transaction.symbol, transaction.asset_type);

    res.json({ message: 'Transaction deleted successfully' });
  } catch (error) {
    if (error instanceof AppError) {
      return res.status(error.statusCode).json({ error: error.message });
    }
    console.error('Delete transaction error:', error);
    res.status(500).json({ error: 'Failed to delete transaction' });
  }
};