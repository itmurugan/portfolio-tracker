import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Box,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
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
  CircularProgress,
  Grid,
  Card,
  CardContent,
  InputAdornment
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Search as SearchIcon,
  FilterList as FilterIcon
} from '@mui/icons-material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { format, parseISO } from 'date-fns';
import api from '../../services/api';

interface Portfolio {
  id: string;
  name: string;
  currency: string;
}

interface Transaction {
  id: string;
  portfolio_id: string;
  type: 'BUY' | 'SELL';
  symbol: string;
  quantity: number;
  price: number;
  fees: number;
  date: string;
  notes: string;
  created_at: string;
  portfolio?: Portfolio;
}

interface TransactionFormData {
  portfolio_id: string;
  type: 'BUY' | 'SELL';
  symbol: string;
  quantity: number;
  price: number;
  fees: number;
  date: Date;
  notes: string;
}

interface TransactionStats {
  totalTransactions: number;
  totalBuys: number;
  totalSells: number;
  totalVolume: number;
  avgTransactionValue: number;
}

export const TransactionManagement: React.FC = () => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [portfolios, setPortfolios] = useState<Portfolio[]>([]);
  const [stats, setStats] = useState<TransactionStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [transactionToDelete, setTransactionToDelete] = useState<Transaction | null>(null);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  
  // Pagination
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  
  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [filterPortfolio, setFilterPortfolio] = useState('');
  const [filterType, setFilterType] = useState('');

  const [formData, setFormData] = useState<TransactionFormData>({
    portfolio_id: '',
    type: 'BUY',
    symbol: '',
    quantity: 0,
    price: 0,
    fees: 0,
    date: new Date(),
    notes: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [transactionsResponse, portfoliosResponse] = await Promise.all([
        api.get('/transactions'),
        api.get('/portfolios')
      ]);
      
      setTransactions(transactionsResponse.data as Transaction[]);
      setPortfolios(portfoliosResponse.data as Portfolio[]);
      
      // Calculate stats
      const transactionsData = transactionsResponse.data as Transaction[];
      const transactionStats = calculateStats(transactionsData);
      setStats(transactionStats);
      
    } catch (error) {
      console.error('Error fetching data:', error);
      setMessage({ text: 'Failed to load transactions', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = (transactions: Transaction[]): TransactionStats => {
    const totalTransactions = transactions.length;
    const totalBuys = transactions.filter(t => t.type === 'BUY').length;
    const totalSells = transactions.filter(t => t.type === 'SELL').length;
    const totalVolume = transactions.reduce((sum, t) => sum + (t.quantity * t.price), 0);
    const avgTransactionValue = totalTransactions > 0 ? totalVolume / totalTransactions : 0;
    
    return {
      totalTransactions,
      totalBuys,
      totalSells,
      totalVolume,
      avgTransactionValue
    };
  };

  const handleOpenDialog = (transaction?: Transaction) => {
    if (transaction) {
      setEditingTransaction(transaction);
      setFormData({
        portfolio_id: transaction.portfolio_id,
        type: transaction.type,
        symbol: transaction.symbol,
        quantity: transaction.quantity,
        price: transaction.price,
        fees: transaction.fees,
        date: parseISO(transaction.date),
        notes: transaction.notes || ''
      });
    } else {
      setEditingTransaction(null);
      setFormData({
        portfolio_id: portfolios.length > 0 ? portfolios[0].id : '',
        type: 'BUY',
        symbol: '',
        quantity: 0,
        price: 0,
        fees: 0,
        date: new Date(),
        notes: ''
      });
    }
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setEditingTransaction(null);
  };

  const handleSaveTransaction = async () => {
    try {
      const transactionData = {
        ...formData,
        date: format(formData.date, 'yyyy-MM-dd')
      };

      if (editingTransaction) {
        await api.put(`/transactions/${editingTransaction.id}`, transactionData);
        setMessage({ text: 'Transaction updated successfully', type: 'success' });
      } else {
        await api.post('/transactions', transactionData);
        setMessage({ text: 'Transaction created successfully', type: 'success' });
      }
      
      handleCloseDialog();
      fetchData();
    } catch (error) {
      console.error('Error saving transaction:', error);
      setMessage({ text: 'Failed to save transaction', type: 'error' });
    }
  };

  const handleDeleteTransaction = async () => {
    if (!transactionToDelete) return;
    
    try {
      await api.delete(`/transactions/${transactionToDelete.id}`);
      setMessage({ text: 'Transaction deleted successfully', type: 'success' });
      setDeleteDialogOpen(false);
      setTransactionToDelete(null);
      fetchData();
    } catch (error) {
      console.error('Error deleting transaction:', error);
      setMessage({ text: 'Failed to delete transaction', type: 'error' });
    }
  };

  const filteredTransactions = transactions.filter((transaction) => {
    const matchesSearch = transaction.symbol.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         transaction.notes.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesPortfolio = !filterPortfolio || transaction.portfolio_id === filterPortfolio;
    const matchesType = !filterType || transaction.type === filterType;
    
    return matchesSearch && matchesPortfolio && matchesType;
  });

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(value);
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
    <LocalizationProvider dateAdapter={AdapterDateFns}>
      <Container maxWidth="xl">
        <Box sx={{ py: 3 }}>
          <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
            <Typography variant="h4" component="h1">
              Transaction Management
            </Typography>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => handleOpenDialog()}
              disabled={portfolios.length === 0}
            >
              Add Transaction
            </Button>
          </Box>

          {/* Statistics Cards */}
          {stats && (
            <Grid container spacing={3} mb={3}>
              <Grid item xs={12} sm={6} md={3}>
                <Card>
                  <CardContent>
                    <Typography color="textSecondary" gutterBottom>
                      Total Transactions
                    </Typography>
                    <Typography variant="h4">
                      {stats.totalTransactions}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Card>
                  <CardContent>
                    <Typography color="textSecondary" gutterBottom>
                      Buys / Sells
                    </Typography>
                    <Typography variant="h4">
                      {stats.totalBuys} / {stats.totalSells}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Card>
                  <CardContent>
                    <Typography color="textSecondary" gutterBottom>
                      Total Volume
                    </Typography>
                    <Typography variant="h4">
                      {formatCurrency(stats.totalVolume)}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Card>
                  <CardContent>
                    <Typography color="textSecondary" gutterBottom>
                      Avg Transaction
                    </Typography>
                    <Typography variant="h4">
                      {formatCurrency(stats.avgTransactionValue)}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>
          )}

          {/* Filters */}
          <Paper sx={{ p: 2, mb: 3 }}>
            <Grid container spacing={2} alignItems="center">
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  placeholder="Search by symbol or notes..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchIcon />
                      </InputAdornment>
                    ),
                  }}
                />
              </Grid>
              <Grid item xs={12} md={3}>
                <FormControl fullWidth>
                  <InputLabel>Portfolio</InputLabel>
                  <Select
                    value={filterPortfolio}
                    onChange={(e) => setFilterPortfolio(e.target.value)}
                    label="Portfolio"
                  >
                    <MenuItem value="">All Portfolios</MenuItem>
                    {portfolios.map((portfolio) => (
                      <MenuItem key={portfolio.id} value={portfolio.id}>
                        {portfolio.name}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} md={3}>
                <FormControl fullWidth>
                  <InputLabel>Type</InputLabel>
                  <Select
                    value={filterType}
                    onChange={(e) => setFilterType(e.target.value)}
                    label="Type"
                  >
                    <MenuItem value="">All Types</MenuItem>
                    <MenuItem value="BUY">Buy</MenuItem>
                    <MenuItem value="SELL">Sell</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} md={2}>
                <Button
                  fullWidth
                  variant="outlined"
                  onClick={() => {
                    setSearchTerm('');
                    setFilterPortfolio('');
                    setFilterType('');
                  }}
                >
                  Clear Filters
                </Button>
              </Grid>
            </Grid>
          </Paper>

          {/* Transactions Table */}
          <Paper>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Date</TableCell>
                    <TableCell>Type</TableCell>
                    <TableCell>Symbol</TableCell>
                    <TableCell align="right">Quantity</TableCell>
                    <TableCell align="right">Price</TableCell>
                    <TableCell align="right">Total</TableCell>
                    <TableCell align="right">Fees</TableCell>
                    <TableCell>Portfolio</TableCell>
                    <TableCell>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredTransactions
                    .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                    .map((transaction) => {
                      const portfolio = portfolios.find(p => p.id === transaction.portfolio_id);
                      const total = transaction.quantity * transaction.price;
                      
                      return (
                        <TableRow key={transaction.id}>
                          <TableCell>
                            {format(parseISO(transaction.date), 'MMM dd, yyyy')}
                          </TableCell>
                          <TableCell>
                            <Chip
                              label={transaction.type}
                              color={transaction.type === 'BUY' ? 'success' : 'error'}
                              size="small"
                            />
                          </TableCell>
                          <TableCell>
                            <Typography variant="subtitle2">
                              {transaction.symbol}
                            </Typography>
                          </TableCell>
                          <TableCell align="right">
                            {transaction.quantity.toLocaleString()}
                          </TableCell>
                          <TableCell align="right">
                            {formatCurrency(transaction.price)}
                          </TableCell>
                          <TableCell align="right">
                            {formatCurrency(total)}
                          </TableCell>
                          <TableCell align="right">
                            {formatCurrency(transaction.fees)}
                          </TableCell>
                          <TableCell>
                            {portfolio?.name || 'Unknown'}
                          </TableCell>
                          <TableCell>
                            <IconButton
                              onClick={() => handleOpenDialog(transaction)}
                              size="small"
                            >
                              <EditIcon />
                            </IconButton>
                            <IconButton
                              onClick={() => {
                                setTransactionToDelete(transaction);
                                setDeleteDialogOpen(true);
                              }}
                              size="small"
                              color="error"
                            >
                              <DeleteIcon />
                            </IconButton>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                </TableBody>
              </Table>
            </TableContainer>
            <TablePagination
              rowsPerPageOptions={[10, 25, 50]}
              component="div"
              count={filteredTransactions.length}
              rowsPerPage={rowsPerPage}
              page={page}
              onPageChange={(event, newPage) => setPage(newPage)}
              onRowsPerPageChange={(event) => {
                setRowsPerPage(parseInt(event.target.value, 10));
                setPage(0);
              }}
            />
          </Paper>

          {filteredTransactions.length === 0 && !loading && (
            <Box textAlign="center" py={6}>
              <Typography variant="h6" color="textSecondary" gutterBottom>
                No transactions found
              </Typography>
              <Typography variant="body2" color="textSecondary" mb={3}>
                {transactions.length === 0 
                  ? "Add your first transaction to start tracking your investments"
                  : "Try adjusting your search filters"
                }
              </Typography>
              {portfolios.length > 0 && (
                <Button
                  variant="contained"
                  startIcon={<AddIcon />}
                  onClick={() => handleOpenDialog()}
                >
                  Add Transaction
                </Button>
              )}
            </Box>
          )}

          {/* Create/Edit Dialog */}
          <Dialog open={dialogOpen} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
            <DialogTitle>
              {editingTransaction ? 'Edit Transaction' : 'Add Transaction'}
            </DialogTitle>
            <DialogContent>
              <Box pt={1}>
                <Grid container spacing={2}>
                  <Grid item xs={12} sm={6}>
                    <FormControl fullWidth margin="normal">
                      <InputLabel>Portfolio</InputLabel>
                      <Select
                        value={formData.portfolio_id}
                        onChange={(e) => setFormData({ ...formData, portfolio_id: e.target.value })}
                        label="Portfolio"
                        required
                      >
                        {portfolios.map((portfolio) => (
                          <MenuItem key={portfolio.id} value={portfolio.id}>
                            {portfolio.name}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <FormControl fullWidth margin="normal">
                      <InputLabel>Type</InputLabel>
                      <Select
                        value={formData.type}
                        onChange={(e) => setFormData({ ...formData, type: e.target.value as 'BUY' | 'SELL' })}
                        label="Type"
                      >
                        <MenuItem value="BUY">Buy</MenuItem>
                        <MenuItem value="SELL">Sell</MenuItem>
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid item xs={12}>
                    <TextField
                      fullWidth
                      label="Symbol"
                      value={formData.symbol}
                      onChange={(e) => setFormData({ ...formData, symbol: e.target.value.toUpperCase() })}
                      margin="normal"
                      required
                      placeholder="e.g., AAPL, GOOGL"
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      label="Quantity"
                      type="number"
                      value={formData.quantity}
                      onChange={(e) => setFormData({ ...formData, quantity: parseFloat(e.target.value) || 0 })}
                      margin="normal"
                      required
                      inputProps={{ min: 0, step: 0.001 }}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      label="Price per Share"
                      type="number"
                      value={formData.price}
                      onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) || 0 })}
                      margin="normal"
                      required
                      inputProps={{ min: 0, step: 0.01 }}
                      InputProps={{
                        startAdornment: <InputAdornment position="start">$</InputAdornment>,
                      }}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      label="Fees"
                      type="number"
                      value={formData.fees}
                      onChange={(e) => setFormData({ ...formData, fees: parseFloat(e.target.value) || 0 })}
                      margin="normal"
                      inputProps={{ min: 0, step: 0.01 }}
                      InputProps={{
                        startAdornment: <InputAdornment position="start">$</InputAdornment>,
                      }}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <DatePicker
                      label="Transaction Date"
                      value={formData.date}
                      onChange={(newValue) => {
                        if (newValue) {
                          setFormData({ ...formData, date: newValue });
                        }
                      }}
                      slotProps={{ textField: { fullWidth: true, margin: 'normal' } }}
                    />
                  </Grid>
                  <Grid item xs={12}>
                    <TextField
                      fullWidth
                      label="Notes"
                      value={formData.notes}
                      onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                      margin="normal"
                      multiline
                      rows={2}
                      placeholder="Optional notes about this transaction"
                    />
                  </Grid>
                </Grid>
                
                {formData.quantity > 0 && formData.price > 0 && (
                  <Box mt={2} p={2} bgcolor="grey.100" borderRadius={1}>
                    <Typography variant="subtitle2" gutterBottom>
                      Transaction Summary:
                    </Typography>
                    <Typography variant="body2">
                      Total: {formatCurrency(formData.quantity * formData.price)}
                    </Typography>
                    {formData.fees > 0 && (
                      <Typography variant="body2">
                        With fees: {formatCurrency(formData.quantity * formData.price + formData.fees)}
                      </Typography>
                    )}
                  </Box>
                )}
              </Box>
            </DialogContent>
            <DialogActions>
              <Button onClick={handleCloseDialog}>Cancel</Button>
              <Button 
                onClick={handleSaveTransaction} 
                variant="contained"
                disabled={!formData.portfolio_id || !formData.symbol || formData.quantity <= 0 || formData.price <= 0}
              >
                {editingTransaction ? 'Update' : 'Add'}
              </Button>
            </DialogActions>
          </Dialog>

          {/* Delete Confirmation Dialog */}
          <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
            <DialogTitle>Delete Transaction</DialogTitle>
            <DialogContent>
              <Typography>
                Are you sure you want to delete this transaction? This action cannot be undone.
              </Typography>
              {transactionToDelete && (
                <Box mt={2}>
                  <Typography variant="body2" color="textSecondary">
                    {transactionToDelete.type} {transactionToDelete.quantity} shares of {transactionToDelete.symbol} 
                    at {formatCurrency(transactionToDelete.price)} on {format(parseISO(transactionToDelete.date), 'MMM dd, yyyy')}
                  </Typography>
                </Box>
              )}
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setDeleteDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleDeleteTransaction} color="error" variant="contained">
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
    </LocalizationProvider>
  );
};