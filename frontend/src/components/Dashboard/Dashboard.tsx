import React, { useState, useEffect } from 'react';
import { DashboardData } from '../../types/api';
import { dashboardAPI } from '../../services/api';
import OverviewCards from './OverviewCards';
import PortfolioList from './PortfolioList';
import RecentTransactions from './RecentTransactions';
import TopPerformers from './TopPerformers';

const Dashboard: React.FC = () => {
  const [data, setData] = useState<DashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const dashboardData = await dashboardAPI.getOverview();
      setData(dashboardData);
    } catch (error: any) {
      console.error('Failed to load dashboard data:', error);
      setError('Failed to load dashboard data');
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center" style={{minHeight: '24rem'}}>
        <div style={{textAlign: 'center'}}>
          <div style={{
            width: '3rem',
            height: '3rem',
            borderRadius: '50%',
            border: '2px solid #e5e7eb',
            borderTopColor: '#2563eb',
            animation: 'spin 1s linear infinite',
            margin: '0 auto'
          }}></div>
          <p style={{marginTop: '1rem', color: '#6b7280'}}>Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md">
        {error}
      </div>
    );
  }

  if (!data) {
    return null;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <button
          onClick={loadDashboardData}
          className="btn-secondary"
        >
          Refresh
        </button>
      </div>

      <OverviewCards overview={data.overview} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <PortfolioList portfolios={data.portfolios} />
        <RecentTransactions transactions={data.recentTransactions} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <TopPerformers 
          title="Top Performers" 
          holdings={data.topPerformers} 
          type="positive"
        />
        <TopPerformers 
          title="Bottom Performers" 
          holdings={data.bottomPerformers} 
          type="negative"
        />
      </div>
    </div>
  );
};

export default Dashboard;