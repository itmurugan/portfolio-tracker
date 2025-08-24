import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Box,
  Grid,
  Card,
  CardContent,
  CardActions,
  Button,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  Avatar,
  LinearProgress,
  Alert,
  CircularProgress,
  Divider
} from '@mui/material';
import {
  TrendingUp,
  TrendingDown,
  AccountBalance,
  ShowChart,
  Timeline,
  Assessment,
  Add as AddIcon,
  Visibility as ViewIcon
} from '@mui/icons-material';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from 'recharts';
import { format, parseISO } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';

interface DashboardData {
  portfoliosSummary: {
    totalValue: number;
    totalGain: number;
    totalGainPercent: number;
    dayChange: number;
    dayChangePercent: number;
    portfoliosCount: number;
  };
  recentTransactions: Array<{
    id: string;
    type: 'BUY' | 'SELL';
    symbol: string;
    quantity: number;
    price: number;
    date: string;
    portfolio_name: string;
  }>;
  topPerformers: Array<{
    symbol: string;
    gainPercent: number;
    marketValue: number;
    allocation: number;
  }>;
  assetAllocation: Array<{
    name: string;
    value: number;
    percentage: number;
  }>;
  portfolioPerformance: Array<{
    date: string;
    value: number;
  }>;
  marketIndices: Array<{
    symbol: string;
    name: string;
    price: number;
    change: number;
    changePercent: number;
  }>;
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d'];

export const EnhancedDashboard: React.FC = () => {
  const navigate = useNavigate();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    setLoading(true);
    setError(null);

    try {
      // Fetch all required data in parallel
      const [
        portfoliosRes,
        transactionsRes,
        topPerformersRes,
        marketIndicesRes
      ] = await Promise.all([
        api.get('/portfolios'),
        api.get('/transactions?limit=5'),
        api.get('/analytics/top-performers?limit=5'),
        api.post('/analytics/prices/latest', {
          symbols: ['^GSPC', '^DJI', '^IXIC', '^RUT']
        }).catch(() => ({ data: [] })) // Fallback if market data fails
      ]);

      const portfolios = portfoliosRes.data;
      
      // Calculate portfolio summaries
      let totalValue = 0;
      let totalGain = 0;
      let totalCost = 0;
      let dayChange = 0;
      const allAssets: any[] = [];

      for (const portfolio of portfolios) {
        try {
          const [metricsRes, allocationRes] = await Promise.all([
            api.get(`/analytics/portfolio/${portfolio.id}/metrics`),
            api.get(`/analytics/portfolio/${portfolio.id}/allocation`)
          ]);
          
          const metrics = metricsRes.data;
          const allocation = allocationRes.data;
          
          totalValue += metrics.totalValue || 0;
          totalGain += metrics.totalGain || 0;
          totalCost += metrics.totalCost || 0;
          dayChange += metrics.dayChange || 0;
          
          allAssets.push(...allocation.map((asset: any) => ({
            ...asset,
            portfolioName: portfolio.name
          })));
        } catch (err) {
          console.warn(`Failed to fetch metrics for portfolio ${portfolio.id}:`, err);
        }
      }

      const totalGainPercent = totalCost > 0 ? (totalGain / totalCost) * 100 : 0;
      const dayChangePercent = totalValue > 0 && dayChange !== 0 ? (dayChange / (totalValue - dayChange)) * 100 : 0;

      // Process asset allocation for pie chart
      const assetAllocation = allAssets
        .reduce((acc, asset) => {
          const existing = acc.find((a: any) => a.name === asset.symbol);
          if (existing) {
            existing.value += asset.marketValue;
          } else {
            acc.push({
              name: asset.symbol,
              value: asset.marketValue,
              percentage: 0 // Will calculate after grouping
            });
          }
          return acc;
        }, [])
        .sort((a: any, b: any) => b.value - a.value)
        .slice(0, 6);

      // Calculate percentages
      assetAllocation.forEach((asset: any) => {
        asset.percentage = totalValue > 0 ? (asset.value / totalValue) * 100 : 0;
      });

      // Format market indices data
      const marketIndices = marketIndicesRes.data.map((index: any) => ({
        symbol: index.symbol,
        name: getIndexName(index.symbol),
        price: index.price,
        change: index.change,
        changePercent: index.changePercent
      }));

      const dashboardData: DashboardData = {
        portfoliosSummary: {
          totalValue,
          totalGain,
          totalGainPercent,
          dayChange,
          dayChangePercent,
          portfoliosCount: portfolios.length
        },
        recentTransactions: transactionsRes.data.map((t: any) => ({
          ...t,
          portfolio_name: portfolios.find((p: any) => p.id === t.portfolio_id)?.name || 'Unknown'
        })),
        topPerformers: topPerformersRes.data.slice(0, 5),
        assetAllocation,
        portfolioPerformance: [], // Would need historical data
        marketIndices
      };

      setData(dashboardData);
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
      setError('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const getIndexName = (symbol: string) => {
    const names: { [key: string]: string } = {
      '^GSPC': 'S&P 500',
      '^DJI': 'Dow Jones',
      '^IXIC': 'NASDAQ',
      '^RUT': 'Russell 2000'
    };
    return names[symbol] || symbol;
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(value);
  };

  const formatPercent = (value: number) => {
    return `${value >= 0 ? '+' : ''}${value.toFixed(2)}%`;
  };

  if (loading) {
    return (
      <Container>
        <Box display="flex" justifyContent="center" alignItems="center" minHeight={400}>
          <CircularProgress />
        </Box>
      </Container>
    );
  }

  if (error || !data) {
    return (
      <Container>
        <Alert severity="error" sx={{ mt: 2 }}>
          {error || 'Failed to load dashboard data'}
        </Alert>
      </Container>
    );
  }

  return (
    <Container maxWidth="xl">
      <Box sx={{ py: 3 }}>
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
          <Box>
            <Typography variant="h4" component="h1" gutterBottom>
              Investment Dashboard
            </Typography>
            <Typography variant="body2" color="textSecondary">
              Welcome back! Here's your portfolio overview
            </Typography>
          </Box>
          <Box>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => navigate('/transactions')}
              sx={{ mr: 1 }}
            >
              Add Transaction
            </Button>
            <Button
              variant="outlined"
              startIcon={<ViewIcon />}
              onClick={() => navigate('/performance')}
            >
              View Analytics
            </Button>
          </Box>
        </Box>

        {/* Summary Cards */}
        <Grid container spacing={3} mb={3}>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Box display="flex" alignItems="center" mb={1}>
                  <Avatar sx={{ bgcolor: 'primary.main', mr: 1 }}>
                    <AccountBalance />
                  </Avatar>
                  <Typography variant="h6">Total Value</Typography>
                </Box>
                <Typography variant="h4" color="primary">
                  {formatCurrency(data.portfoliosSummary.totalValue)}
                </Typography>
                <Box display="flex" alignItems="center" mt={1}>
                  {data.portfoliosSummary.dayChange >= 0 ? (
                    <TrendingUp color="success" fontSize="small" />
                  ) : (
                    <TrendingDown color="error" fontSize="small" />
                  )}
                  <Typography
                    variant="body2"
                    color={data.portfoliosSummary.dayChange >= 0 ? 'success.main' : 'error.main'}
                    ml={0.5}
                  >
                    {formatCurrency(Math.abs(data.portfoliosSummary.dayChange))} today
                  </Typography>
                </Box>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Box display="flex" alignItems="center" mb={1}>
                  <Avatar sx={{ bgcolor: data.portfoliosSummary.totalGain >= 0 ? 'success.main' : 'error.main', mr: 1 }}>
                    <ShowChart />
                  </Avatar>
                  <Typography variant="h6">Total Gain/Loss</Typography>
                </Box>
                <Typography 
                  variant="h4" 
                  color={data.portfoliosSummary.totalGain >= 0 ? 'success.main' : 'error.main'}
                >
                  {formatCurrency(data.portfoliosSummary.totalGain)}
                </Typography>
                <Typography variant="body2" color="textSecondary">
                  {formatPercent(data.portfoliosSummary.totalGainPercent)}
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Box display="flex" alignItems="center" mb={1}>
                  <Avatar sx={{ bgcolor: 'info.main', mr: 1 }}>
                    <Timeline />
                  </Avatar>
                  <Typography variant="h6">Day Change</Typography>
                </Box>
                <Typography 
                  variant="h4" 
                  color={data.portfoliosSummary.dayChangePercent >= 0 ? 'success.main' : 'error.main'}
                >
                  {formatPercent(data.portfoliosSummary.dayChangePercent)}
                </Typography>
                <Typography variant="body2" color="textSecondary">
                  {formatCurrency(Math.abs(data.portfoliosSummary.dayChange))}
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Box display="flex" alignItems="center" mb={1}>
                  <Avatar sx={{ bgcolor: 'secondary.main', mr: 1 }}>
                    <Assessment />
                  </Avatar>
                  <Typography variant="h6">Portfolios</Typography>
                </Box>
                <Typography variant="h4">
                  {data.portfoliosSummary.portfoliosCount}
                </Typography>
                <Typography variant="body2" color="textSecondary">
                  Active portfolios
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        <Grid container spacing={3}>
          {/* Asset Allocation */}
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Asset Allocation
                </Typography>
                {data.assetAllocation.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={data.assetAllocation}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ percentage }) => `${percentage.toFixed(1)}%`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {data.assetAllocation.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value: number) => formatCurrency(value)} />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <Box textAlign="center" py={4}>
                    <Typography variant="body2" color="textSecondary">
                      No assets to display. Add some transactions to see your allocation.
                    </Typography>
                  </Box>
                )}
              </CardContent>
            </Card>
          </Grid>

          {/* Top Performers */}
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Top Performers
                </Typography>
                {data.topPerformers.length > 0 ? (
                  <TableContainer>
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>Symbol</TableCell>
                          <TableCell align="right">Value</TableCell>
                          <TableCell align="right">Gain</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {data.topPerformers.map((asset, index) => (
                          <TableRow key={asset.symbol}>
                            <TableCell>
                              <Box display="flex" alignItems="center">
                                <Avatar
                                  sx={{ 
                                    width: 32, 
                                    height: 32, 
                                    mr: 1, 
                                    bgcolor: COLORS[index % COLORS.length] 
                                  }}
                                >
                                  {asset.symbol.charAt(0)}
                                </Avatar>
                                <Typography variant="subtitle2">
                                  {asset.symbol}
                                </Typography>
                              </Box>
                            </TableCell>
                            <TableCell align="right">
                              {formatCurrency(asset.marketValue)}
                            </TableCell>
                            <TableCell align="right">
                              <Chip
                                label={formatPercent(asset.gainPercent)}
                                color="success"
                                size="small"
                                variant="outlined"
                              />
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                ) : (
                  <Box textAlign="center" py={4}>
                    <Typography variant="body2" color="textSecondary">
                      No performance data available yet.
                    </Typography>
                  </Box>
                )}
              </CardContent>
              <CardActions>
                <Button size="small" onClick={() => navigate('/performance')}>
                  View All Analytics
                </Button>
              </CardActions>
            </Card>
          </Grid>

          {/* Market Indices */}
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Market Overview
                </Typography>
                <Grid container spacing={2}>
                  {data.marketIndices.map((index) => (
                    <Grid item xs={6} key={index.symbol}>
                      <Paper variant="outlined" sx={{ p: 2 }}>
                        <Typography variant="body2" color="textSecondary">
                          {index.name}
                        </Typography>
                        <Typography variant="h6">
                          {formatCurrency(index.price)}
                        </Typography>
                        <Box display="flex" alignItems="center">
                          {index.change >= 0 ? (
                            <TrendingUp color="success" fontSize="small" />
                          ) : (
                            <TrendingDown color="error" fontSize="small" />
                          )}
                          <Typography
                            variant="caption"
                            color={index.change >= 0 ? 'success.main' : 'error.main'}
                            ml={0.5}
                          >
                            {formatPercent(index.changePercent)}
                          </Typography>
                        </Box>
                      </Paper>
                    </Grid>
                  ))}
                </Grid>
              </CardContent>
            </Card>
          </Grid>

          {/* Recent Transactions */}
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Recent Transactions
                </Typography>
                {data.recentTransactions.length > 0 ? (
                  <TableContainer>
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>Date</TableCell>
                          <TableCell>Type</TableCell>
                          <TableCell>Symbol</TableCell>
                          <TableCell align="right">Amount</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {data.recentTransactions.map((transaction) => (
                          <TableRow key={transaction.id}>
                            <TableCell>
                              {format(parseISO(transaction.date), 'MMM dd')}
                            </TableCell>
                            <TableCell>
                              <Chip
                                label={transaction.type}
                                color={transaction.type === 'BUY' ? 'success' : 'error'}
                                size="small"
                              />
                            </TableCell>
                            <TableCell>{transaction.symbol}</TableCell>
                            <TableCell align="right">
                              {formatCurrency(transaction.quantity * transaction.price)}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                ) : (
                  <Box textAlign="center" py={4}>
                    <Typography variant="body2" color="textSecondary" gutterBottom>
                      No transactions yet
                    </Typography>
                    <Button
                      variant="outlined"
                      size="small"
                      onClick={() => navigate('/transactions')}
                    >
                      Add Transaction
                    </Button>
                  </Box>
                )}
              </CardContent>
              <CardActions>
                <Button size="small" onClick={() => navigate('/transactions')}>
                  View All Transactions
                </Button>
              </CardActions>
            </Card>
          </Grid>
        </Grid>
      </Box>
    </Container>
  );
};