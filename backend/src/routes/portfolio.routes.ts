import { Router } from 'express';
import { body } from 'express-validator';
import {
  createPortfolio,
  getPortfolios,
  getPortfolioById,
  updatePortfolio,
  deletePortfolio
} from '../controllers/portfolio.controller';
import { authenticate } from '../middleware/auth';

const router = Router();

// All routes require authentication
router.use(authenticate);

router.post(
  '/',
  [
    body('name').notEmpty().trim(),
    body('description').optional().trim(),
    body('currency').optional().isIn(['USD', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD'])
  ],
  createPortfolio
);

router.get('/', getPortfolios);
router.get('/:id', getPortfolioById);

router.put(
  '/:id',
  [
    body('name').optional().notEmpty().trim(),
    body('description').optional().trim()
  ],
  updatePortfolio
);

router.delete('/:id', deletePortfolio);

export default router;