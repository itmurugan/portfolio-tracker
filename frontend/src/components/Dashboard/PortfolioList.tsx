import React from 'react';
import { Link } from 'react-router-dom';
import { Portfolio } from '../../types/api';
import { TrendingUp, TrendingDown, ExternalLink } from 'lucide-react';

interface PortfolioListProps {
  portfolios: Portfolio[];
}

const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
};

const formatPercentage = (percent: number): string => {
  return `${percent >= 0 ? '+' : ''}${percent.toFixed(2)}%`;
};

const PortfolioList: React.FC<PortfolioListProps> = ({ portfolios }) => {
  return (
    <div className="card">
      <div className="p-6 border-b border-gray-200">
        <div className="flex justify-between items-center">
          <h3 className="text-lg font-medium text-gray-900">Portfolios</h3>
          <Link
            to="/portfolios"
            className="text-primary-600 hover:text-primary-700 text-sm font-medium flex items-center"
          >
            View all
            <ExternalLink className="ml-1 h-4 w-4" />
          </Link>
        </div>
      </div>
      
      <div className="divide-y divide-gray-200">
        {portfolios.length === 0 ? (
          <div className="p-6 text-center text-gray-500">
            <p>No portfolios found</p>
            <Link to="/portfolios" className="btn-primary mt-4 inline-block">
              Create Portfolio
            </Link>
          </div>
        ) : (
          portfolios.map((portfolio) => {
            const isPositive = (portfolio.totalGainLoss || 0) >= 0;
            return (
              <div key={portfolio.id} className="p-6 hover:bg-gray-50 transition-colors">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center">
                      <h4 className="text-sm font-medium text-gray-900">
                        {portfolio.name}
                      </h4>
                      {portfolio.is_default && (
                        <span className="ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                          Default
                        </span>
                      )}
                    </div>
                    {portfolio.description && (
                      <p className="text-sm text-gray-500 mt-1">
                        {portfolio.description}
                      </p>
                    )}
                    <div className="flex items-center mt-2 text-sm text-gray-600">
                      <span>{portfolio.holdingsCount || 0} holdings</span>
                    </div>
                  </div>
                  
                  <div className="text-right">
                    <p className="text-sm font-medium text-gray-900">
                      {formatCurrency(portfolio.totalValue || 0)}
                    </p>
                    {portfolio.totalGainLoss !== undefined && (
                      <div className={`flex items-center justify-end mt-1 ${
                        isPositive ? 'text-success-600' : 'text-danger-600'
                      }`}>
                        {isPositive ? (
                          <TrendingUp className="h-4 w-4 mr-1" />
                        ) : (
                          <TrendingDown className="h-4 w-4 mr-1" />
                        )}
                        <span className="text-sm font-medium">
                          {formatCurrency(portfolio.totalGainLoss)}
                        </span>
                        <span className="text-xs ml-1">
                          ({formatPercentage(portfolio.totalGainLossPercent || 0)})
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default PortfolioList;