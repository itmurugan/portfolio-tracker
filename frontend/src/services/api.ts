import axios from 'axios';
import { User, Portfolio, Transaction, Holding, Quote, DashboardData } from '../types/api';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('authToken');
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('authToken');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  register: async (data: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
  }) => {
    const response = await api.post('/auth/register', data);
    return response.data as { token: string; user: User; message: string };
  },

  login: async (data: { email: string; password: string }) => {
    const response = await api.post('/auth/login', data);
    return response.data as { token: string; user: User; message: string };
  },

  getProfile: async (): Promise<{ user: User }> => {
    const response = await api.get('/auth/profile');
    return response.data as { user: User };
  },
};

// Portfolio API
export const portfolioAPI = {
  create: async (data: {
    name: string;
    description?: string;
    currency?: string;
  }): Promise<{ portfolio: Portfolio }> => {
    const response = await api.post('/portfolios', data);
    return response.data as any;
  },

  getAll: async (): Promise<{ portfolios: Portfolio[] }> => {
    const response = await api.get('/portfolios');
    return response.data as any;
  },

  getById: async (id: string): Promise<{
    portfolio: Portfolio;
    holdings: Holding[];
    recentTransactions: Transaction[];
    summary: {
      totalValue: number;
      totalCost: number;
      totalGainLoss: number;
      totalGainLossPercent: number;
    };
  }> => {
    const response = await api.get(`/portfolios/${id}`);
    return response.data as any;
  },

  update: async (id: string, data: { name?: string; description?: string }) => {
    const response = await api.put(`/portfolios/${id}`, data);
    return response.data as any;
  },

  delete: async (id: string) => {
    const response = await api.delete(`/portfolios/${id}`);
    return response.data as any;
  },
};

// Transaction API
export const transactionAPI = {
  create: async (data: {
    portfolioId: string;
    symbol: string;
    transactionType: 'BUY' | 'SELL';
    assetType?: 'STOCK' | 'ETF' | 'CRYPTO' | 'BOND' | 'COMMODITY';
    quantity: number;
    price: number;
    fees?: number;
    transactionDate: string;
    notes?: string;
  }): Promise<{ transaction: Transaction }> => {
    const response = await api.post('/transactions', data);
    return response.data as any;
  },

  getByPortfolio: async (portfolioId: string): Promise<{ transactions: Transaction[] }> => {
    const response = await api.get(`/transactions/portfolio/${portfolioId}`);
    return response.data as any;
  },

  update: async (id: string, data: Partial<Transaction>) => {
    const response = await api.put(`/transactions/${id}`, data);
    return response.data as any;
  },

  delete: async (id: string) => {
    const response = await api.delete(`/transactions/${id}`);
    return response.data as any;
  },
};

// Market Data API
export const marketAPI = {
  getQuote: async (symbol: string): Promise<{ quote: Quote }> => {
    const response = await api.get(`/market/quote/${symbol}`);
    return response.data as any;
  },

  getBatchQuotes: async (symbols: string[]): Promise<{ quotes: Record<string, Quote> }> => {
    const response = await api.post('/market/quotes', { symbols });
    return response.data as any;
  },

  getHistorical: async (symbol: string, interval: 'daily' | 'weekly' | 'monthly' = 'daily') => {
    const response = await api.get(`/market/historical/${symbol}?interval=${interval}`);
    return response.data as any;
  },
};

// Dashboard API
export const dashboardAPI = {
  getOverview: async (): Promise<DashboardData> => {
    const response = await api.get('/dashboard/overview');
    return response.data as any;
  },
};

export default api;