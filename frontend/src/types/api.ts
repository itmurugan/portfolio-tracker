export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  createdAt?: string;
}

export interface Portfolio {
  id: string;
  user_id: string;
  name: string;
  description?: string;
  currency: string;
  is_default: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  total_value?: number;
  total_gain_loss?: number;
  holdingsCount?: number;
  totalCost?: number;
  totalGainLoss?: number;
  totalGainLossPercent?: number;
  totalValue?: number;
}

export interface Transaction {
  id: string;
  portfolio_id: string;
  symbol: string;
  transaction_type: 'BUY' | 'SELL';
  asset_type: 'STOCK' | 'ETF' | 'CRYPTO' | 'BOND' | 'COMMODITY';
  quantity: number;
  price: number;
  fees: number;
  transaction_date: string;
  notes?: string;
  created_at: string;
  updated_at: string;
  portfolio_name?: string;
}

export interface Holding {
  id: string;
  portfolio_id: string;
  symbol: string;
  asset_type: 'STOCK' | 'ETF' | 'CRYPTO' | 'BOND' | 'COMMODITY';
  quantity: number;
  average_cost: number;
  total_cost: number;
  current_price?: number;
  current_value?: number;
  unrealized_gain_loss?: number;
  unrealized_gain_loss_percent?: number;
  last_updated?: string;
  created_at: string;
  updated_at: string;
}

export interface Quote {
  symbol: string;
  price: number;
  change: number;
  changePercent: number;
  volume: number;
  marketCap?: number;
  high?: number;
  low?: number;
  open?: number;
  previousClose?: number;
}

export interface DashboardOverview {
  totalValue: number;
  totalCost: number;
  totalGainLoss: number;
  totalGainLossPercent: number;
  portfoliosCount: number;
  totalHoldings: number;
}

export interface DashboardData {
  overview: DashboardOverview;
  portfolios: Portfolio[];
  recentTransactions: Transaction[];
  topPerformers: Holding[];
  bottomPerformers: Holding[];
}