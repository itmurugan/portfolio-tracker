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
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  IconButton,
  Chip,
  Alert,
  Snackbar,
  CircularProgress
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Star as StarIcon,
  StarBorder as StarBorderIcon,
  TrendingUp,
  TrendingDown
} from '@mui/icons-material';
import { format } from 'date-fns';
import api from '../../services/api';

interface Portfolio {
  id: string;
  name: string;
  description: string;
  currency: string;
  is_default: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  totalValue?: number;
  totalGain?: number;
  totalGainPercent?: number;
}

interface PortfolioFormData {
  name: string;
  description: string;
  currency: string;
  is_default: boolean;
}

export const PortfolioManagement: React.FC = () => {
  const [portfolios, setPortfolios] = useState<Portfolio[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingPortfolio, setEditingPortfolio] = useState<Portfolio | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [portfolioToDelete, setPortfolioToDelete] = useState<Portfolio | null>(null);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  
  const [formData, setFormData] = useState<PortfolioFormData>({
    name: '',
    description: '',
    currency: 'USD',
    is_default: false
  });

  const currencies = ['USD', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD', 'CHF'];

  useEffect(() => {
    fetchPortfolios();
  }, []);

  const fetchPortfolios = async () => {
    setLoading(true);
    try {
      const response = await api.get('/portfolios');
      const portfoliosData = response.data as Portfolio[];
      
      // Fetch portfolio metrics for each portfolio
      const portfoliosWithMetrics = await Promise.all(
        portfoliosData.map(async (portfolio) => {
          try {
            const metricsResponse = await api.get(`/analytics/portfolio/${portfolio.id}/metrics`);
            const metrics = metricsResponse.data;
            return {
              ...portfolio,
              totalValue: metrics.totalValue || 0,
              totalGain: metrics.totalGain || 0,
              totalGainPercent: metrics.totalGainPercent || 0
            };
          } catch (error) {
            return portfolio; // Return portfolio without metrics if failed
          }
        })
      );
      
      setPortfolios(portfoliosWithMetrics);
    } catch (error) {
      console.error('Error fetching portfolios:', error);
      setMessage({ text: 'Failed to load portfolios', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDialog = (portfolio?: Portfolio) => {
    if (portfolio) {
      setEditingPortfolio(portfolio);
      setFormData({
        name: portfolio.name,
        description: portfolio.description || '',
        currency: portfolio.currency,
        is_default: portfolio.is_default
      });
    } else {
      setEditingPortfolio(null);
      setFormData({
        name: '',
        description: '',
        currency: 'USD',
        is_default: false
      });
    }
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setEditingPortfolio(null);
  };

  const handleSavePortfolio = async () => {
    try {
      if (editingPortfolio) {
        await api.put(`/portfolios/${editingPortfolio.id}`, formData);
        setMessage({ text: 'Portfolio updated successfully', type: 'success' });
      } else {
        await api.post('/portfolios', formData);
        setMessage({ text: 'Portfolio created successfully', type: 'success' });
      }
      
      handleCloseDialog();
      fetchPortfolios();
    } catch (error) {
      console.error('Error saving portfolio:', error);
      setMessage({ text: 'Failed to save portfolio', type: 'error' });
    }
  };

  const handleDeletePortfolio = async () => {
    if (!portfolioToDelete) return;
    
    try {
      await api.delete(`/portfolios/${portfolioToDelete.id}`);
      setMessage({ text: 'Portfolio deleted successfully', type: 'success' });
      setDeleteDialogOpen(false);
      setPortfolioToDelete(null);
      fetchPortfolios();
    } catch (error) {
      console.error('Error deleting portfolio:', error);
      setMessage({ text: 'Failed to delete portfolio', type: 'error' });
    }
  };

  const handleSetDefault = async (portfolioId: string) => {
    try {
      await api.put(`/portfolios/${portfolioId}`, { is_default: true });
      setMessage({ text: 'Default portfolio updated', type: 'success' });
      fetchPortfolios();
    } catch (error) {
      console.error('Error setting default portfolio:', error);
      setMessage({ text: 'Failed to update default portfolio', type: 'error' });
    }
  };

  const formatCurrency = (value: number, currency: string = 'USD') => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency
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

  return (
    <Container maxWidth="xl">
      <Box sx={{ py: 3 }}>
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
          <Typography variant="h4" component="h1">
            Portfolio Management
          </Typography>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => handleOpenDialog()}
          >
            Create Portfolio
          </Button>
        </Box>

        <Grid container spacing={3}>
          {portfolios.map((portfolio) => (
            <Grid item xs={12} md={6} lg={4} key={portfolio.id}>
              <Card>
                <CardContent>
                  <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={2}>
                    <Box>
                      <Typography variant="h6" component="h2">
                        {portfolio.name}
                        {portfolio.is_default && (
                          <StarIcon color="primary" sx={{ ml: 1, fontSize: 20 }} />
                        )}
                      </Typography>
                      <Typography variant="body2" color="textSecondary">
                        {portfolio.description || 'No description'}
                      </Typography>
                    </Box>
                    <Chip
                      label={portfolio.currency}
                      size="small"
                      variant="outlined"
                    />
                  </Box>

                  {portfolio.totalValue !== undefined && (
                    <Box mb={2}>
                      <Typography variant="h5" color="primary">
                        {formatCurrency(portfolio.totalValue, portfolio.currency)}
                      </Typography>
                      {portfolio.totalGain !== undefined && (
                        <Box display="flex" alignItems="center" mt={1}>
                          {portfolio.totalGain >= 0 ? (
                            <TrendingUp color="success" fontSize="small" />
                          ) : (
                            <TrendingDown color="error" fontSize="small" />
                          )}
                          <Typography
                            variant="body2"
                            color={portfolio.totalGain >= 0 ? 'success.main' : 'error.main'}
                            ml={0.5}
                          >
                            {formatCurrency(Math.abs(portfolio.totalGain), portfolio.currency)} (
                            {formatPercent(portfolio.totalGainPercent || 0)})
                          </Typography>
                        </Box>
                      )}
                    </Box>
                  )}

                  <Typography variant="caption" color="textSecondary">
                    Created: {format(new Date(portfolio.created_at), 'MMM dd, yyyy')}
                  </Typography>
                </CardContent>

                <CardActions>
                  <IconButton
                    onClick={() => handleSetDefault(portfolio.id)}
                    disabled={portfolio.is_default}
                    title="Set as default"
                  >
                    {portfolio.is_default ? <StarIcon /> : <StarBorderIcon />}
                  </IconButton>
                  <IconButton
                    onClick={() => handleOpenDialog(portfolio)}
                    title="Edit portfolio"
                  >
                    <EditIcon />
                  </IconButton>
                  <IconButton
                    onClick={() => {
                      setPortfolioToDelete(portfolio);
                      setDeleteDialogOpen(true);
                    }}
                    title="Delete portfolio"
                    disabled={portfolio.is_default}
                  >
                    <DeleteIcon />
                  </IconButton>
                </CardActions>
              </Card>
            </Grid>
          ))}
        </Grid>

        {portfolios.length === 0 && (
          <Box textAlign="center" py={6}>
            <Typography variant="h6" color="textSecondary" gutterBottom>
              No portfolios found
            </Typography>
            <Typography variant="body2" color="textSecondary" mb={3}>
              Create your first portfolio to start tracking your investments
            </Typography>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => handleOpenDialog()}
            >
              Create Portfolio
            </Button>
          </Box>
        )}

        {/* Create/Edit Dialog */}
        <Dialog open={dialogOpen} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
          <DialogTitle>
            {editingPortfolio ? 'Edit Portfolio' : 'Create Portfolio'}
          </DialogTitle>
          <DialogContent>
            <Box pt={1}>
              <TextField
                autoFocus
                fullWidth
                label="Portfolio Name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                margin="normal"
                required
              />
              <TextField
                fullWidth
                label="Description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                margin="normal"
                multiline
                rows={3}
              />
              <FormControl fullWidth margin="normal">
                <InputLabel>Currency</InputLabel>
                <Select
                  value={formData.currency}
                  onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                  label="Currency"
                >
                  {currencies.map((currency) => (
                    <MenuItem key={currency} value={currency}>
                      {currency}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Box>
          </DialogContent>
          <DialogActions>
            <Button onClick={handleCloseDialog}>Cancel</Button>
            <Button onClick={handleSavePortfolio} variant="contained">
              {editingPortfolio ? 'Update' : 'Create'}
            </Button>
          </DialogActions>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
          <DialogTitle>Delete Portfolio</DialogTitle>
          <DialogContent>
            <Typography>
              Are you sure you want to delete "{portfolioToDelete?.name}"? This action cannot be undone.
              All transactions and holdings in this portfolio will also be deleted.
            </Typography>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDeleteDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleDeletePortfolio} color="error" variant="contained">
              Delete
            </Button>
          </DialogActions>
        </Dialog>

        {/* Message Snackbar */}
        <Snackbar
          open={!!message}
          autoHideDuration={6000}
          onClose={() => setMessage(null)}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        >
          {message && (
            <Alert onClose={() => setMessage(null)} severity={message.type} sx={{ width: '100%' }}>
              {message.text}
            </Alert>
          )}
        </Snackbar>
      </Box>
    </Container>
  );
};