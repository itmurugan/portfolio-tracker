import React, { useState, useEffect } from 'react';
import {
  Grid,
  Card,
  CardContent,
  Typography,
  Box,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  CircularProgress
} from '@mui/material';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import api from '../../services/api';

interface TopPerformer {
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

interface PriceData {
  symbol: string;
  price: number;
  previousClose: number;
  change: number;
  changePercent: number;
  marketCap?: number;
  volume?: number;
  updatedAt: string;
}

export const MarketOverview: React.FC = () => {
  const [topPerformers, setTopPerformers] = useState<TopPerformer[]>([]);
  const [worstPerformers, setWorstPerformers] = useState<TopPerformer[]>([]);
  const [marketIndices, setMarketIndices] = useState<PriceData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchMarketData();
  }, []);

  const fetchMarketData = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const [topRes, worstRes, indicesRes] = await Promise.all([
        api.get('/analytics/top-performers?limit=5'),
        api.get('/analytics/worst-performers?limit=5'),
        api.post('/analytics/prices/latest', {
          symbols: ['^GSPC', '^DJI', '^IXIC', '^RUT', 'GC=F', 'CL=F', 'BTC-USD', 'ETH-USD']
        })
      ]);
      
      setTopPerformers(topRes.data);
      setWorstPerformers(worstRes.data);
      setMarketIndices(indicesRes.data);
    } catch (err) {
      console.error('Error fetching market data:', err);
      setError('Failed to load market data');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(value);
  };

  const formatPercent = (value: number) => {
    return `${value >= 0 ? '+' : ''}${value.toFixed(2)}%`;
  };

  const formatMarketCap = (value: number) => {
    if (value >= 1e12) return `$${(value / 1e12).toFixed(2)}T`;
    if (value >= 1e9) return `$${(value / 1e9).toFixed(2)}B`;
    if (value >= 1e6) return `$${(value / 1e6).toFixed(2)}M`;
    return formatCurrency(value);
  };

  const getIndexName = (symbol: string) => {
    const names: { [key: string]: string } = {
      '^GSPC': 'S&P 500',
      '^DJI': 'Dow Jones',
      '^IXIC': 'NASDAQ',
      '^RUT': 'Russell 2000',
      'GC=F': 'Gold',
      'CL=F': 'Crude Oil',
      'BTC-USD': 'Bitcoin',
      'ETH-USD': 'Ethereum'
    };
    return names[symbol] || symbol;
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight={400}>
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight={400}>
        <Typography color="error">{error}</Typography>
      </Box>
    );
  }

  return (
    <Box>
      {/* Market Indices */}
      <Typography variant="h6" gutterBottom>
        Market Indices
      </Typography>
      <Grid container spacing={2} mb={4}>
        {marketIndices.map((index) => (
          <Grid item xs={12} sm={6} md={3} key={index.symbol}>
            <Card>
              <CardContent>
                <Typography color="textSecondary" gutterBottom variant="body2">
                  {getIndexName(index.symbol)}
                </Typography>
                <Typography variant="h6">
                  {formatCurrency(index.price)}
                </Typography>
                <Box display="flex" alignItems="center" mt={1}>
                  {index.change >= 0 ? (
                    <TrendingUpIcon color="success" fontSize="small" />
                  ) : (
                    <TrendingDownIcon color="error" fontSize="small" />
                  )}
                  <Typography
                    variant="body2"
                    color={index.change >= 0 ? 'success.main' : 'error.main'}
                    ml={0.5}
                  >
                    {formatCurrency(Math.abs(index.change))} ({formatPercent(index.changePercent)})
                  </Typography>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Top and Worst Performers */}
      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Top Performers
              </Typography>
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Symbol</TableCell>
                      <TableCell align="right">Price</TableCell>
                      <TableCell align="right">Gain</TableCell>
                      <TableCell align="right">% Change</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {topPerformers.map((asset) => (
                      <TableRow key={asset.symbol}>
                        <TableCell>
                          <Typography variant="subtitle2">{asset.symbol}</Typography>
                          <Typography variant="caption" color="textSecondary">
                            {asset.quantity} shares
                          </Typography>
                        </TableCell>
                        <TableCell align="right">
                          {formatCurrency(asset.currentPrice)}
                        </TableCell>
                        <TableCell align="right" style={{ color: '#4caf50' }}>
                          {formatCurrency(asset.gain)}
                        </TableCell>
                        <TableCell align="right">
                          <Chip
                            label={formatPercent(asset.gainPercent)}
                            size="small"
                            color="success"
                            variant="outlined"
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                    {topPerformers.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={4} align="center">
                          <Typography variant="body2" color="textSecondary">
                            No data available
                          </Typography>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Worst Performers
              </Typography>
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Symbol</TableCell>
                      <TableCell align="right">Price</TableCell>
                      <TableCell align="right">Loss</TableCell>
                      <TableCell align="right">% Change</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {worstPerformers.map((asset) => (
                      <TableRow key={asset.symbol}>
                        <TableCell>
                          <Typography variant="subtitle2">{asset.symbol}</Typography>
                          <Typography variant="caption" color="textSecondary">
                            {asset.quantity} shares
                          </Typography>
                        </TableCell>
                        <TableCell align="right">
                          {formatCurrency(asset.currentPrice)}
                        </TableCell>
                        <TableCell align="right" style={{ color: '#f44336' }}>
                          {formatCurrency(asset.gain)}
                        </TableCell>
                        <TableCell align="right">
                          <Chip
                            label={formatPercent(asset.gainPercent)}
                            size="small"
                            color="error"
                            variant="outlined"
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                    {worstPerformers.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={4} align="center">
                          <Typography variant="body2" color="textSecondary">
                            No data available
                          </Typography>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};