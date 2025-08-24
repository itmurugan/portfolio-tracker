import { Router, Request, Response } from 'express';
import { authenticate } from '../middleware/auth';
import bcrypt from 'bcrypt';
import db from '../database/db';

const router = Router();

// Get user profile
router.get('/profile', authenticate, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    const user = await db('users')
      .where('id', userId)
      .select('id', 'username', 'email', 'created_at', 'updated_at')
      .first();
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    res.json(user);
  } catch (error) {
    console.error('Error fetching profile:', error);
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

// Update user profile
router.put('/profile', authenticate, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    const { username, email } = req.body;
    
    // Check if username or email already exists (for other users)
    const existingUser = await db('users')
      .where(function() {
        this.where('username', username).orWhere('email', email);
      })
      .andWhere('id', '!=', userId)
      .first();
    
    if (existingUser) {
      if (existingUser.username === username) {
        return res.status(400).json({ error: 'Username already exists' });
      }
      if (existingUser.email === email) {
        return res.status(400).json({ error: 'Email already exists' });
      }
    }
    
    const updatedUser = await db('users')
      .where('id', userId)
      .update({
        username,
        email,
        updated_at: new Date()
      })
      .returning(['id', 'username', 'email', 'created_at', 'updated_at']);
    
    res.json(updatedUser[0]);
  } catch (error) {
    console.error('Error updating profile:', error);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

// Change password
router.put('/change-password', authenticate, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    const { currentPassword, newPassword } = req.body;
    
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Current password and new password are required' });
    }
    
    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters long' });
    }
    
    // Get current user
    const user = await db('users').where('id', userId).first();
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    // Verify current password
    const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.password_hash);
    if (!isCurrentPasswordValid) {
      return res.status(400).json({ error: 'Current password is incorrect' });
    }
    
    // Hash new password
    const saltRounds = 12;
    const newPasswordHash = await bcrypt.hash(newPassword, saltRounds);
    
    // Update password
    await db('users')
      .where('id', userId)
      .update({
        password_hash: newPasswordHash,
        updated_at: new Date()
      });
    
    res.json({ message: 'Password updated successfully' });
  } catch (error) {
    console.error('Error changing password:', error);
    res.status(500).json({ error: 'Failed to change password' });
  }
});

// Delete account
router.delete('/account', authenticate, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    const { password } = req.body;
    
    if (!password) {
      return res.status(400).json({ error: 'Password confirmation required' });
    }
    
    // Get current user
    const user = await db('users').where('id', userId).first();
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password_hash);
    if (!isPasswordValid) {
      return res.status(400).json({ error: 'Password is incorrect' });
    }
    
    // Delete user (this will cascade delete all related data)
    await db('users').where('id', userId).delete();
    
    res.json({ message: 'Account deleted successfully' });
  } catch (error) {
    console.error('Error deleting account:', error);
    res.status(500).json({ error: 'Failed to delete account' });
  }
});

// Export user data
router.get('/export/:format', authenticate, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    const { format } = req.params;
    
    if (!['json', 'csv'].includes(format)) {
      return res.status(400).json({ error: 'Invalid format. Use json or csv' });
    }
    
    // Get user data
    const user = await db('users')
      .where('id', userId)
      .select('username', 'email', 'created_at')
      .first();
    
    const portfolios = await db('portfolios')
      .where('user_id', userId)
      .select('*');
    
    const transactions = await db('transactions')
      .whereIn('portfolio_id', portfolios.map(p => p.id))
      .select('*');
    
    const holdings = await db('holdings')
      .whereIn('portfolio_id', portfolios.map(p => p.id))
      .select('*');
    
    const exportData = {
      user,
      portfolios,
      transactions,
      holdings,
      exportedAt: new Date().toISOString()
    };
    
    if (format === 'json') {
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="portfolio-data-${Date.now()}.json"`);
      res.json(exportData);
    } else if (format === 'csv') {
      // For CSV, we'll export transactions as the main data
      const csvHeaders = [
        'Date',
        'Portfolio',
        'Type',
        'Symbol',
        'Quantity',
        'Price',
        'Total',
        'Fees',
        'Notes'
      ];
      
      const csvRows = transactions.map(t => {
        const portfolio = portfolios.find(p => p.id === t.portfolio_id);
        return [
          t.date,
          portfolio?.name || 'Unknown',
          t.type,
          t.symbol,
          t.quantity,
          t.price,
          t.quantity * t.price,
          t.fees || 0,
          t.notes || ''
        ];
      });
      
      const csvContent = [
        csvHeaders.join(','),
        ...csvRows.map(row => row.map(cell => `"${cell}"`).join(','))
      ].join('\n');
      
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="portfolio-transactions-${Date.now()}.csv"`);
      res.send(csvContent);
    }
  } catch (error) {
    console.error('Error exporting data:', error);
    res.status(500).json({ error: 'Failed to export data' });
  }
});

export default router;