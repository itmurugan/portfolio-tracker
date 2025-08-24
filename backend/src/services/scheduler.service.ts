import * as cron from 'node-cron';
import priceUpdateService from './priceUpdate.service';
import analyticsService from './analytics.service';
import db from '../database/db';

export class SchedulerService {
  private tasks: Map<string, cron.ScheduledTask> = new Map();

  init(): void {
    console.log('Initializing scheduled tasks...');
    
    // Schedule daily price update at 6:30 PM EST (after market close)
    // This is 23:30 UTC or 11:30 PM UTC
    this.scheduleDailyPriceUpdate();
    
    // Schedule portfolio performance calculation at 7:00 PM EST
    this.schedulePortfolioPerformanceUpdate();
    
    // Schedule cleanup of old data monthly
    this.scheduleMonthlyCleanup();
    
    console.log('Scheduled tasks initialized');
  }

  private scheduleDailyPriceUpdate(): void {
    // Run at 6:30 PM EST every weekday (Monday-Friday)
    // Cron format: minute hour day-of-month month day-of-week
    const task = cron.schedule('30 18 * * 1-5', async () => {
      console.log('Running daily price update...');
      try {
        await priceUpdateService.updateAllPrices();
        console.log('Daily price update completed');
      } catch (error) {
        console.error('Error in daily price update:', error);
      }
    }, {
      scheduled: true,
      timezone: "America/New_York"
    });
    
    this.tasks.set('daily-price-update', task);
  }

  private schedulePortfolioPerformanceUpdate(): void {
    // Run at 7:00 PM EST every weekday
    const task = cron.schedule('0 19 * * 1-5', async () => {
      console.log('Updating portfolio performance metrics...');
      try {
        const portfolios = await db('portfolios')
          .where('is_active', true)
          .select('id');
        
        for (const portfolio of portfolios) {
          await analyticsService.updateAssetPerformance(portfolio.id);
        }
        
        console.log(`Updated performance for ${portfolios.length} portfolios`);
      } catch (error) {
        console.error('Error updating portfolio performance:', error);
      }
    }, {
      scheduled: true,
      timezone: "America/New_York"
    });
    
    this.tasks.set('portfolio-performance-update', task);
  }

  private scheduleMonthlyCleanup(): void {
    // Run at 2:00 AM on the first day of each month
    const task = cron.schedule('0 2 1 * *', async () => {
      console.log('Running monthly cleanup...');
      try {
        // Keep only last 2 years of daily data
        const cutoffDate = new Date();
        cutoffDate.setFullYear(cutoffDate.getFullYear() - 2);
        const cutoffDateStr = cutoffDate.toISOString().split('T')[0];
        
        // Clean up old price history
        const deletedPrices = await db('price_history')
          .where('date', '<', cutoffDateStr)
          .delete();
        
        // Clean up old portfolio snapshots
        const deletedSnapshots = await db('portfolio_snapshots')
          .where('date', '<', cutoffDateStr)
          .delete();
        
        // Clean up old asset performance records
        const deletedPerformance = await db('asset_performance')
          .where('date', '<', cutoffDateStr)
          .delete();
        
        console.log(`Monthly cleanup completed. Deleted: ${deletedPrices} prices, ${deletedSnapshots} snapshots, ${deletedPerformance} performance records`);
      } catch (error) {
        console.error('Error in monthly cleanup:', error);
      }
    }, {
      scheduled: true,
      timezone: "America/New_York"
    });
    
    this.tasks.set('monthly-cleanup', task);
  }

  // Manual trigger for immediate price update
  async triggerPriceUpdate(): Promise<void> {
    console.log('Manually triggering price update...');
    await priceUpdateService.updateAllPrices();
    
    // Also update portfolio performance
    const portfolios = await db('portfolios')
      .where('is_active', true)
      .select('id');
    
    for (const portfolio of portfolios) {
      await analyticsService.updateAssetPerformance(portfolio.id);
    }
  }

  // Get status of all scheduled tasks
  getTaskStatus(): { [key: string]: string } {
    const status: { [key: string]: string } = {};
    
    this.tasks.forEach((task, name) => {
      status[name] = 'scheduled';
    });
    
    return status;
  }

  // Stop all scheduled tasks
  stopAll(): void {
    this.tasks.forEach((task, name) => {
      task.stop();
      console.log(`Stopped task: ${name}`);
    });
    this.tasks.clear();
  }

  // Start a specific task
  startTask(taskName: string): boolean {
    const task = this.tasks.get(taskName);
    if (task) {
      task.start();
      return true;
    }
    return false;
  }

  // Stop a specific task
  stopTask(taskName: string): boolean {
    const task = this.tasks.get(taskName);
    if (task) {
      task.stop();
      return true;
    }
    return false;
  }
}

export default new SchedulerService();