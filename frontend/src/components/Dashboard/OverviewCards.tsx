import React from 'react';
import { DashboardOverview } from '../../types/api';
import { TrendingUp, TrendingDown, Briefcase, PieChart } from 'lucide-react';

interface OverviewCardsProps {
  overview: DashboardOverview;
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

const OverviewCards: React.FC<OverviewCardsProps> = ({ overview }) => {
  const isPositiveGainLoss = overview.totalGainLoss >= 0;

  const cards = [
    {
      title: 'Total Portfolio Value',
      value: formatCurrency(overview.totalValue),
      icon: PieChart,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
    },
    {
      title: 'Total Gain/Loss',
      value: formatCurrency(overview.totalGainLoss),
      subtitle: formatPercentage(overview.totalGainLossPercent),
      icon: isPositiveGainLoss ? TrendingUp : TrendingDown,
      color: isPositiveGainLoss ? 'text-success-600' : 'text-danger-600',
      bgColor: isPositiveGainLoss ? 'bg-success-50' : 'bg-danger-50',
    },
    {
      title: 'Portfolios',
      value: overview.portfoliosCount.toString(),
      icon: Briefcase,
      color: 'text-purple-600',
      bgColor: 'bg-purple-50',
    },
    {
      title: 'Total Holdings',
      value: overview.totalHoldings.toString(),
      icon: TrendingUp,
      color: 'text-green-600',
      bgColor: 'bg-green-50',
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {cards.map((card, index) => (
        <div key={index} className="card p-6">
          <div className="flex items-center">
            <div className={`${card.bgColor} rounded-lg p-3`}>
              <card.icon className={`h-6 w-6 ${card.color}`} />
            </div>
            <div className="ml-4 flex-1">
              <p className="text-sm font-medium text-gray-600">{card.title}</p>
              <p className="text-2xl font-semibold text-gray-900">{card.value}</p>
              {card.subtitle && (
                <p className={`text-sm font-medium ${card.color}`}>
                  {card.subtitle}
                </p>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default OverviewCards;