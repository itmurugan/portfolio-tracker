import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Box,
  Tab,
  Tabs,
  Paper,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  SelectChangeEvent,
  Button,
  Alert,
  Snackbar
} from '@mui/material';
import RefreshIcon from '@mui/icons-material/Refresh';
import { PortfolioPerformance } from './PortfolioPerformance';
import { MarketOverview } from './MarketOverview';
import api from '../../services/api';

interface Portfolio {
  id: string;
  name: string;
  description: string;
  is_default: boolean;
}

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;

  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`analytics-tabpanel-${index}`}
      aria-labelledby={`analytics-tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ p: 3 }}>{children}</Box>}
    </div>
  );
}

export const AnalyticsPage: React.FC = () => {
  const [tabValue, setTabValue] = useState(0);
  const [portfolios, setPortfolios] = useState<Portfolio[]>([]);
  const [selectedPortfolio, setSelectedPortfolio] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    fetchPortfolios();
  }, []);

  const fetchPortfolios = async () => {
    try {
      const response = await api.get('/portfolios');
      const portfoliosData = response.data as Portfolio[];
      setPortfolios(portfoliosData);
      
      // Select default portfolio or first one
      const defaultPortfolio = portfoliosData.find((p: Portfolio) => p.is_default);
      if (defaultPortfolio) {
        setSelectedPortfolio(defaultPortfolio.id);
      } else if (portfoliosData.length > 0) {
        setSelectedPortfolio(portfoliosData[0].id);
      }
    } catch (error) {
      console.error('Error fetching portfolios:', error);
      setMessage({ text: 'Failed to load portfolios', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  const handlePortfolioChange = (event: SelectChangeEvent) => {
    setSelectedPortfolio(event.target.value);
  };

  const handleUpdatePrices = async () => {
    setUpdating(true);
    try {
      await api.post('/analytics/update-prices');
      setMessage({ text: 'Price update triggered successfully', type: 'success' });
      
      // Refresh the current view after a delay
      setTimeout(() => {
        window.location.reload();
      }, 2000);
    } catch (error) {
      console.error('Error updating prices:', error);
      setMessage({ text: 'Failed to update prices', type: 'error' });
    } finally {
      setUpdating(false);
    }
  };

  const handleCloseMessage = () => {
    setMessage(null);
  };

  if (loading) {
    return (
      <Container>
        <Typography>Loading...</Typography>
      </Container>
    );
  }

  return (
    <Container maxWidth="xl">
      <Box sx={{ py: 3 }}>
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
          <Typography variant="h4" component="h1">
            Portfolio Analytics
          </Typography>
          
          <Box display="flex" gap={2} alignItems="center">
            {portfolios.length > 0 && (
              <FormControl variant="outlined" size="small" sx={{ minWidth: 200 }}>
                <InputLabel>Portfolio</InputLabel>
                <Select
                  value={selectedPortfolio}
                  onChange={handlePortfolioChange}
                  label="Portfolio"
                >
                  {portfolios.map((portfolio) => (
                    <MenuItem key={portfolio.id} value={portfolio.id}>
                      {portfolio.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            )}
            
            <Button
              variant="outlined"
              startIcon={<RefreshIcon />}
              onClick={handleUpdatePrices}
              disabled={updating}
            >
              {updating ? 'Updating...' : 'Update Prices'}
            </Button>
          </Box>
        </Box>

        <Paper sx={{ width: '100%' }}>
          <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
            <Tabs value={tabValue} onChange={handleTabChange}>
              <Tab label="Performance" />
              <Tab label="Market Overview" />
            </Tabs>
          </Box>
          
          <TabPanel value={tabValue} index={0}>
            {selectedPortfolio ? (
              <PortfolioPerformance portfolioId={selectedPortfolio} />
            ) : (
              <Alert severity="info">
                Please create a portfolio to view analytics
              </Alert>
            )}
          </TabPanel>
          
          <TabPanel value={tabValue} index={1}>
            <MarketOverview />
          </TabPanel>
        </Paper>
      </Box>

      <Snackbar
        open={!!message}
        autoHideDuration={6000}
        onClose={handleCloseMessage}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        {message && (
          <Alert onClose={handleCloseMessage} severity={message.type} sx={{ width: '100%' }}>
            {message.text}
          </Alert>
        )}
      </Snackbar>
    </Container>
  );
};