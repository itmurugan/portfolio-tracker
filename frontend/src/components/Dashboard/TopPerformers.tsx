import React from 'react';
import { Holding } from '../../types/api';
import { TrendingUp, TrendingDown } from 'lucide-react';

interface TopPerformersProps {
  title: string;
  holdings: Holding[];
  type: 'positive' | 'negative';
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

const TopPerformers: React.FC<TopPerformersProps> = ({ title, holdings, type }) => {
  const isPositive = type === 'positive';

  return (
    <div className="card">
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center">
          <div className={`rounded-lg p-2 mr-3 ${
            isPositive ? 'bg-success-100' : 'bg-danger-100'
          }`}>
            {isPositive ? (
              <TrendingUp className={`h-5 w-5 ${
                isPositive ? 'text-success-600' : 'text-danger-600'
              }`} />
            ) : (
              <TrendingDown className={`h-5 w-5 ${
                isPositive ? 'text-success-600' : 'text-danger-600'
              }`} />
            )}
          </div>
          <h3 className="text-lg font-medium text-gray-900">{title}</h3>
        </div>
      </div>
      
      <div className="divide-y divide-gray-200">
        {holdings.length === 0 ? (
          <div className="p-6 text-center text-gray-500">
            <p>No holdings to display</p>
          </div>
        ) : (
          holdings.map((holding) => (
            <div key={holding.id} className="p-4 hover:bg-gray-50 transition-colors">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-900">
                    {holding.symbol}
                  </p>
                  <p className="text-xs text-gray-500">
                    {holding.asset_type}
                  </p>
                  <p className="text-xs text-gray-500">
                    {holding.quantity} shares @ {formatCurrency(holding.average_cost)}
                  </p>
                </div>
                
                <div className="text-right">
                  <p className="text-sm font-medium text-gray-900">
                    {formatCurrency(holding.current_value || 0)}
                  </p>
                  <div className={`text-sm font-medium ${
                    (holding.unrealized_gain_loss || 0) >= 0 
                      ? 'text-success-600' 
                      : 'text-danger-600'
                  }`}>
                    {formatCurrency(holding.unrealized_gain_loss || 0)}
                  </div>
                  <div className={`text-xs ${
                    (holding.unrealized_gain_loss_percent || 0) >= 0 
                      ? 'text-success-600' 
                      : 'text-danger-600'
                  }`}>
                    {formatPercentage(holding.unrealized_gain_loss_percent || 0)}
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default TopPerformers;