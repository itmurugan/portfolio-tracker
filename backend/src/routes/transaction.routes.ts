import { Router } from 'express';
import { body } from 'express-validator';
import {
  createTransaction,
  getTransactions,
  updateTransaction,
  deleteTransaction
} from '../controllers/transaction.controller';
import { authenticate } from '../middleware/auth';

const router = Router();

// All routes require authentication
router.use(authenticate);

router.post(
  '/',
  [
    body('portfolioId').isUUID(),
    body('symbol').notEmpty().trim(),
    body('transactionType').isIn(['BUY', 'SELL']),
    body('assetType').optional().isIn(['STOCK', 'ETF', 'CRYPTO', 'BOND', 'COMMODITY']),
    body('quantity').isFloat({ min: 0.00000001 }),
    body('price').isFloat({ min: 0.00000001 }),
    body('fees').optional().isFloat({ min: 0 }),
    body('transactionDate').isISO8601(),
    body('notes').optional().trim()
  ],
  createTransaction
);

router.get('/portfolio/:portfolioId', getTransactions);

router.put(
  '/:id',
  [
    body('quantity').optional().isFloat({ min: 0.00000001 }),
    body('price').optional().isFloat({ min: 0.00000001 }),
    body('fees').optional().isFloat({ min: 0 }),
    body('transactionDate').optional().isISO8601(),
    body('notes').optional().trim()
  ],
  updateTransaction
);

router.delete('/:id', deleteTransaction);

export default router;