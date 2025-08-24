import React, { useState, useEffect } from 'react';
import {
  Card,
  CardContent,
  Typography,
  Grid,
  Box,
  Chip,
  CircularProgress,
  ToggleButton,
  ToggleButtonGroup,
  useTheme
} from '@mui/material';
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';
import { format, parseISO } from 'date-fns';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import api from '../../services/api';

interface PortfolioMetrics {
  portfolioId: string;
  totalValue: number;
  totalCost: number;
  totalGain: number;
  totalGainPercent: number;
  dayChange: number;
  dayChangePercent: number;
  weekChange: number;
  weekChangePercent: number;
  monthChange: number;
  monthChangePercent: number;
  yearChange: number;
  yearChangePercent: number;
}

interface AssetAllocation {
  symbol: string;
  name: string;
  quantity: number;
  avgCost: number;
  currentPrice: number;
  marketValue: number;
  gain: number;
  gainPercent: number;
  allocation: number;
}

interface PerformanceHistory {
  date: string;
  value: number;
  change: number;
  changePercent: number;
}

interface PortfolioPerformanceProps {
  portfolioId: string;
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d'];

export const PortfolioPerformance: React.FC<PortfolioPerformanceProps> = ({ portfolioId }) => {
  const theme = useTheme();
  const [metrics, setMetrics] = useState<PortfolioMetrics | null>(null);
  const [allocation, setAllocation] = useState<AssetAllocation[]>([]);
  const [performanceHistory, setPerformanceHistory] = useState<PerformanceHistory[]>([]);
  const [period, setPeriod] = useState<number>(30);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchAnalytics();
  }, [portfolioId, period]);

  const fetchAnalytics = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const [metricsRes, allocationRes, performanceRes] = await Promise.all([
        api.get(`/analytics/portfolio/${portfolioId}/metrics`),
        api.get(`/analytics/portfolio/${portfolioId}/allocation`),
        api.get(`/analytics/portfolio/${portfolioId}/performance?days=${period}`)
      ]);
      
      setMetrics(metricsRes.data);
      setAllocation(allocationRes.data);
      setPerformanceHistory(performanceRes.data);
    } catch (err) {
      console.error('Error fetching analytics:', err);
      setError('Failed to load portfolio analytics');
    } finally {
      setLoading(false);
    }
  };

  const handlePeriodChange = (event: React.MouseEvent<HTMLElement>, newPeriod: number | null) => {
    if (newPeriod !== null) {
      setPeriod(newPeriod);
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(value);
  };

  const formatPercent = (value: number) => {
    return `${value >= 0 ? '+' : ''}${value.toFixed(2)}%`;
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight={400}>
        <CircularProgress />
      </Box>
    );
  }

  if (error || !metrics) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight={400}>
        <Typography color="error">{error || 'No data available'}</Typography>
      </Box>
    );
  }

  const pieData = allocation.slice(0, 5).map(asset => ({
    name: asset.symbol,
    value: asset.marketValue,
    percentage: asset.allocation
  }));

  return (
    <Box>
      {/* Portfolio Summary Cards */}
      <Grid container spacing={3} mb={3}>
        <Grid item xs={12} md={3}>
          <Card>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Total Value
              </Typography>
              <Typography variant="h4">
                {formatCurrency(metrics.totalValue)}
              </Typography>
              <Box display="flex" alignItems="center" mt={1}>
                {metrics.dayChange >= 0 ? (
                  <TrendingUpIcon color="success" fontSize="small" />
                ) : (
                  <TrendingDownIcon color="error" fontSize="small" />
                )}
                <Typography
                  variant="body2"
                  color={metrics.dayChange >= 0 ? 'success.main' : 'error.main'}
                  ml={0.5}
                >
                  {formatCurrency(Math.abs(metrics.dayChange))} ({formatPercent(metrics.dayChangePercent)})
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={3}>
          <Card>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Total Gain/Loss
              </Typography>
              <Typography variant="h4" color={metrics.totalGain >= 0 ? 'success.main' : 'error.main'}>
                {formatCurrency(metrics.totalGain)}
              </Typography>
              <Typography variant="body2" color="textSecondary" mt={1}>
                {formatPercent(metrics.totalGainPercent)} all-time
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={3}>
          <Card>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Week Change
              </Typography>
              <Typography 
                variant="h4" 
                color={metrics.weekChange >= 0 ? 'success.main' : 'error.main'}
              >
                {formatPercent(metrics.weekChangePercent)}
              </Typography>
              <Typography variant="body2" color="textSecondary" mt={1}>
                {formatCurrency(Math.abs(metrics.weekChange))}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={3}>
          <Card>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Month Change
              </Typography>
              <Typography 
                variant="h4" 
                color={metrics.monthChange >= 0 ? 'success.main' : 'error.main'}
              >
                {formatPercent(metrics.monthChangePercent)}
              </Typography>
              <Typography variant="body2" color="textSecondary" mt={1}>
                {formatCurrency(Math.abs(metrics.monthChange))}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Performance Chart */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
            <Typography variant="h6">Portfolio Performance</Typography>
            <ToggleButtonGroup
              value={period}
              exclusive
              onChange={handlePeriodChange}
              size="small"
            >
              <ToggleButton value={7}>1W</ToggleButton>
              <ToggleButton value={30}>1M</ToggleButton>
              <ToggleButton value={90}>3M</ToggleButton>
              <ToggleButton value={180}>6M</ToggleButton>
              <ToggleButton value={365}>1Y</ToggleButton>
            </ToggleButtonGroup>
          </Box>
          
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={performanceHistory}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis 
                dataKey="date" 
                tickFormatter={(date) => format(parseISO(date), 'MMM dd')}
              />
              <YAxis 
                tickFormatter={(value) => formatCurrency(value)}
              />
              <Tooltip 
                labelFormatter={(date) => format(parseISO(date as string), 'MMM dd, yyyy')}
                formatter={(value: number) => formatCurrency(value)}
              />
              <Area 
                type="monotone" 
                dataKey="value" 
                stroke={theme.palette.primary.main}
                fill={theme.palette.primary.light}
                fillOpacity={0.3}
              />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Asset Allocation */}
      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Asset Allocation
              </Typography>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ percentage }) => `${percentage.toFixed(1)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: number) => formatCurrency(value)} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Top Holdings
              </Typography>
              <Box>
                {allocation.slice(0, 5).map((asset, index) => (
                  <Box key={asset.symbol} py={1.5} borderBottom={index < 4 ? 1 : 0} borderColor="divider">
                    <Box display="flex" justifyContent="space-between" alignItems="center">
                      <Box>
                        <Typography variant="subtitle1">
                          {asset.symbol}
                        </Typography>
                        <Typography variant="body2" color="textSecondary">
                          {asset.quantity} shares @ {formatCurrency(asset.currentPrice)}
                        </Typography>
                      </Box>
                      <Box textAlign="right">
                        <Typography variant="subtitle1">
                          {formatCurrency(asset.marketValue)}
                        </Typography>
                        <Chip
                          label={formatPercent(asset.gainPercent)}
                          size="small"
                          color={asset.gain >= 0 ? 'success' : 'error'}
                          variant="outlined"
                        />
                      </Box>
                    </Box>
                  </Box>
                ))}
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};