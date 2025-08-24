import React from 'react';
import { Link } from 'react-router-dom';
import { Transaction } from '../../types/api';
import { ArrowUpCircle, ArrowDownCircle, ExternalLink } from 'lucide-react';
import { format } from 'date-fns';

interface RecentTransactionsProps {
  transactions: Transaction[];
}

const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
};

const RecentTransactions: React.FC<RecentTransactionsProps> = ({ transactions }) => {
  return (
    <div className="card">
      <div className="p-6 border-b border-gray-200">
        <div className="flex justify-between items-center">
          <h3 className="text-lg font-medium text-gray-900">Recent Transactions</h3>
          <Link
            to="/transactions"
            className="text-primary-600 hover:text-primary-700 text-sm font-medium flex items-center"
          >
            View all
            <ExternalLink className="ml-1 h-4 w-4" />
          </Link>
        </div>
      </div>
      
      <div className="divide-y divide-gray-200">
        {transactions.length === 0 ? (
          <div className="p-6 text-center text-gray-500">
            <p>No transactions found</p>
            <Link to="/transactions" className="btn-primary mt-4 inline-block">
              Add Transaction
            </Link>
          </div>
        ) : (
          transactions.map((transaction) => (
            <div key={transaction.id} className="p-6 hover:bg-gray-50 transition-colors">
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <div className={`rounded-full p-2 ${
                    transaction.transaction_type === 'BUY' 
                      ? 'bg-success-100 text-success-600' 
                      : 'bg-danger-100 text-danger-600'
                  }`}>
                    {transaction.transaction_type === 'BUY' ? (
                      <ArrowUpCircle className="h-5 w-5" />
                    ) : (
                      <ArrowDownCircle className="h-5 w-5" />
                    )}
                  </div>
                  
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-900">
                      {transaction.transaction_type} {transaction.symbol}
                    </p>
                    <p className="text-sm text-gray-500">
                      {transaction.portfolio_name}
                    </p>
                    <p className="text-xs text-gray-400">
                      {format(new Date(transaction.transaction_date), 'MMM dd, yyyy')}
                    </p>
                  </div>
                </div>
                
                <div className="text-right">
                  <p className="text-sm font-medium text-gray-900">
                    {transaction.quantity} shares
                  </p>
                  <p className="text-sm text-gray-500">
                    @ {formatCurrency(transaction.price)}
                  </p>
                  <p className="text-sm font-medium text-gray-900">
                    {formatCurrency(transaction.quantity * transaction.price)}
                  </p>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default RecentTransactions;