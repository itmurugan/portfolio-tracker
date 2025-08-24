import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Box,
  Paper,
  Grid,
  Card,
  CardContent,
  CardActions,
  TextField,
  Button,
  Switch,
  FormControl,
  FormControlLabel,
  InputLabel,
  Select,
  MenuItem,
  Divider,
  Alert,
  Snackbar,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  Chip
} from '@mui/material';
import {
  Person,
  Notifications,
  Security,
  Palette,
  DataUsage,
  Schedule,
  GetApp,
  Delete,
  Refresh
} from '@mui/icons-material';
import { format } from 'date-fns';
import api from '../../services/api';

interface UserProfile {
  id: string;
  username: string;
  email: string;
  created_at: string;
  updated_at: string;
}

interface UserSettings {
  defaultCurrency: string;
  timezone: string;
  emailNotifications: boolean;
  priceAlerts: boolean;
  darkMode: boolean;
  autoRefresh: boolean;
  refreshInterval: number; // in minutes
  dataRetention: number; // in months
  showPercentages: boolean;
  compactView: boolean;
}

interface SchedulerStatus {
  'daily-price-update': string;
  'portfolio-performance-update': string;
  'monthly-cleanup': string;
}

export const SettingsPage: React.FC = () => {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [settings, setSettings] = useState<UserSettings>({
    defaultCurrency: 'USD',
    timezone: 'America/New_York',
    emailNotifications: true,
    priceAlerts: false,
    darkMode: false,
    autoRefresh: true,
    refreshInterval: 15,
    dataRetention: 24,
    showPercentages: true,
    compactView: false
  });
  const [schedulerStatus, setSchedulerStatus] = useState<SchedulerStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [changePasswordDialogOpen, setChangePasswordDialogOpen] = useState(false);
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  const currencies = ['USD', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD', 'CHF', 'CNY', 'INR'];
  const timezones = [
    'America/New_York',
    'America/Los_Angeles', 
    'Europe/London',
    'Europe/Berlin',
    'Asia/Tokyo',
    'Asia/Shanghai',
    'Asia/Kolkata',
    'Australia/Sydney'
  ];

  useEffect(() => {
    fetchUserData();
  }, []);

  const fetchUserData = async () => {
    setLoading(true);
    try {
      const [profileRes, schedulerRes] = await Promise.all([
        api.get('/auth/profile'),
        api.get('/analytics/scheduler/status').catch(() => ({ data: null }))
      ]);
      
      setProfile(profileRes.data);
      if (schedulerRes.data) {
        setSchedulerStatus(schedulerRes.data);
      }
    } catch (error) {
      console.error('Error fetching user data:', error);
      setMessage({ text: 'Failed to load user settings', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleSettingsChange = (field: keyof UserSettings, value: any) => {
    setSettings(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const saveSettings = async () => {
    setSaving(true);
    try {
      // In a real app, this would save to a user settings endpoint
      // For now, we'll just simulate a save
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Save to localStorage for persistence
      localStorage.setItem('userSettings', JSON.stringify(settings));
      
      setMessage({ text: 'Settings saved successfully', type: 'success' });
    } catch (error) {
      console.error('Error saving settings:', error);
      setMessage({ text: 'Failed to save settings', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async () => {
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setMessage({ text: 'New passwords do not match', type: 'error' });
      return;
    }

    if (passwordForm.newPassword.length < 6) {
      setMessage({ text: 'Password must be at least 6 characters', type: 'error' });
      return;
    }

    try {
      await api.put('/auth/change-password', {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword
      });
      
      setMessage({ text: 'Password changed successfully', type: 'success' });
      setChangePasswordDialogOpen(false);
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (error) {
      console.error('Error changing password:', error);
      setMessage({ text: 'Failed to change password', type: 'error' });
    }
  };

  const handleDeleteAccount = async () => {
    try {
      await api.delete('/auth/account');
      setMessage({ text: 'Account deleted successfully', type: 'success' });
      // In a real app, this would redirect to login
      setDeleteDialogOpen(false);
    } catch (error) {
      console.error('Error deleting account:', error);
      setMessage({ text: 'Failed to delete account', type: 'error' });
    }
  };

  const triggerPriceUpdate = async () => {
    try {
      await api.post('/analytics/update-prices');
      setMessage({ text: 'Price update triggered successfully', type: 'success' });
      // Refresh scheduler status
      setTimeout(() => {
        fetchUserData();
      }, 2000);
    } catch (error) {
      console.error('Error triggering price update:', error);
      setMessage({ text: 'Failed to trigger price update', type: 'error' });
    }
  };

  const exportData = async (format: 'json' | 'csv') => {
    try {
      // In a real app, this would call an export endpoint
      setMessage({ text: `Data export started (${format.toUpperCase()})`, type: 'success' });
    } catch (error) {
      console.error('Error exporting data:', error);
      setMessage({ text: 'Failed to export data', type: 'error' });
    }
  };

  if (loading || !profile) {
    return (
      <Container>
        <Box display="flex" justifyContent="center" alignItems="center" minHeight={400}>
          <Typography>Loading settings...</Typography>
        </Box>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg">
      <Box sx={{ py: 3 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Settings
        </Typography>
        <Typography variant="body2" color="textSecondary" mb={4}>
          Manage your account settings and preferences
        </Typography>

        <Grid container spacing={3}>
          {/* Profile Settings */}
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Box display="flex" alignItems="center" mb={2}>
                  <Person sx={{ mr: 1 }} />
                  <Typography variant="h6">Profile</Typography>
                </Box>
                <Box mb={2}>
                  <TextField
                    fullWidth
                    label="Username"
                    value={profile.username}
                    disabled
                    margin="normal"
                  />
                  <TextField
                    fullWidth
                    label="Email"
                    value={profile.email}
                    disabled
                    margin="normal"
                  />
                  <Typography variant="body2" color="textSecondary" sx={{ mt: 2 }}>
                    Member since: {format(new Date(profile.created_at), 'MMMM dd, yyyy')}
                  </Typography>
                </Box>
              </CardContent>
              <CardActions>
                <Button onClick={() => setChangePasswordDialogOpen(true)}>
                  Change Password
                </Button>
                <Button color="error" onClick={() => setDeleteDialogOpen(true)}>
                  Delete Account
                </Button>
              </CardActions>
            </Card>
          </Grid>

          {/* Display Settings */}
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Box display="flex" alignItems="center" mb={2}>
                  <Palette sx={{ mr: 1 }} />
                  <Typography variant="h6">Display</Typography>
                </Box>
                <FormControl fullWidth margin="normal">
                  <InputLabel>Default Currency</InputLabel>
                  <Select
                    value={settings.defaultCurrency}
                    onChange={(e) => handleSettingsChange('defaultCurrency', e.target.value)}
                    label="Default Currency"
                  >
                    {currencies.map((currency) => (
                      <MenuItem key={currency} value={currency}>
                        {currency}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
                <FormControl fullWidth margin="normal">
                  <InputLabel>Timezone</InputLabel>
                  <Select
                    value={settings.timezone}
                    onChange={(e) => handleSettingsChange('timezone', e.target.value)}
                    label="Timezone"
                  >
                    {timezones.map((timezone) => (
                      <MenuItem key={timezone} value={timezone}>
                        {timezone}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
                <FormControlLabel
                  control={
                    <Switch
                      checked={settings.showPercentages}
                      onChange={(e) => handleSettingsChange('showPercentages', e.target.checked)}
                    />
                  }
                  label="Show percentages"
                />
                <FormControlLabel
                  control={
                    <Switch
                      checked={settings.compactView}
                      onChange={(e) => handleSettingsChange('compactView', e.target.checked)}
                    />
                  }
                  label="Compact view"
                />
                <FormControlLabel
                  control={
                    <Switch
                      checked={settings.darkMode}
                      onChange={(e) => handleSettingsChange('darkMode', e.target.checked)}
                    />
                  }
                  label="Dark mode (coming soon)"
                  disabled
                />
              </CardContent>
            </Card>
          </Grid>

          {/* Notifications */}
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Box display="flex" alignItems="center" mb={2}>
                  <Notifications sx={{ mr: 1 }} />
                  <Typography variant="h6">Notifications</Typography>
                </Box>
                <FormControlLabel
                  control={
                    <Switch
                      checked={settings.emailNotifications}
                      onChange={(e) => handleSettingsChange('emailNotifications', e.target.checked)}
                    />
                  }
                  label="Email notifications"
                />
                <FormControlLabel
                  control={
                    <Switch
                      checked={settings.priceAlerts}
                      onChange={(e) => handleSettingsChange('priceAlerts', e.target.checked)}
                    />
                  }
                  label="Price alerts (coming soon)"
                  disabled
                />
                <FormControlLabel
                  control={
                    <Switch
                      checked={settings.autoRefresh}
                      onChange={(e) => handleSettingsChange('autoRefresh', e.target.checked)}
                    />
                  }
                  label="Auto-refresh data"
                />
                {settings.autoRefresh && (
                  <TextField
                    type="number"
                    label="Refresh interval (minutes)"
                    value={settings.refreshInterval}
                    onChange={(e) => handleSettingsChange('refreshInterval', parseInt(e.target.value))}
                    inputProps={{ min: 1, max: 60 }}
                    fullWidth
                    margin="normal"
                  />
                )}
              </CardContent>
            </Card>
          </Grid>

          {/* Data Management */}
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Box display="flex" alignItems="center" mb={2}>
                  <DataUsage sx={{ mr: 1 }} />
                  <Typography variant="h6">Data Management</Typography>
                </Box>
                <TextField
                  type="number"
                  label="Data retention (months)"
                  value={settings.dataRetention}
                  onChange={(e) => handleSettingsChange('dataRetention', parseInt(e.target.value))}
                  inputProps={{ min: 1, max: 60 }}
                  fullWidth
                  margin="normal"
                  helperText="How long to keep historical data"
                />
                <Box mt={2}>
                  <Typography variant="subtitle2" gutterBottom>
                    Export Data
                  </Typography>
                  <Button
                    variant="outlined"
                    startIcon={<GetApp />}
                    onClick={() => exportData('json')}
                    sx={{ mr: 1, mb: 1 }}
                  >
                    JSON
                  </Button>
                  <Button
                    variant="outlined"
                    startIcon={<GetApp />}
                    onClick={() => exportData('csv')}
                    sx={{ mb: 1 }}
                  >
                    CSV
                  </Button>
                </Box>
              </CardContent>
            </Card>
          </Grid>

          {/* System Status */}
          <Grid item xs={12}>
            <Card>
              <CardContent>
                <Box display="flex" alignItems="center" mb={2}>
                  <Schedule sx={{ mr: 1 }} />
                  <Typography variant="h6">System Status</Typography>
                </Box>
                {schedulerStatus && (
                  <List>
                    <ListItem>
                      <ListItemText
                        primary="Daily Price Updates"
                        secondary="Runs weekdays at 6:30 PM EST"
                      />
                      <ListItemSecondaryAction>
                        <Chip
                          label={schedulerStatus['daily-price-update'] || 'scheduled'}
                          color="success"
                          size="small"
                        />
                      </ListItemSecondaryAction>
                    </ListItem>
                    <ListItem>
                      <ListItemText
                        primary="Portfolio Performance"
                        secondary="Updates at 7:00 PM EST"
                      />
                      <ListItemSecondaryAction>
                        <Chip
                          label={schedulerStatus['portfolio-performance-update'] || 'scheduled'}
                          color="success"
                          size="small"
                        />
                      </ListItemSecondaryAction>
                    </ListItem>
                    <ListItem>
                      <ListItemText
                        primary="Data Cleanup"
                        secondary="Monthly cleanup of old data"
                      />
                      <ListItemSecondaryAction>
                        <Chip
                          label={schedulerStatus['monthly-cleanup'] || 'scheduled'}
                          color="info"
                          size="small"
                        />
                      </ListItemSecondaryAction>
                    </ListItem>
                  </List>
                )}
                <Divider sx={{ my: 2 }} />
                <Button
                  variant="outlined"
                  startIcon={<Refresh />}
                  onClick={triggerPriceUpdate}
                  sx={{ mr: 1 }}
                >
                  Manual Price Update
                </Button>
              </CardContent>
            </Card>
          </Grid>

          {/* Save Settings */}
          <Grid item xs={12}>
            <Paper sx={{ p: 3 }}>
              <Box display="flex" justifyContent="space-between" alignItems="center">
                <Typography variant="body2" color="textSecondary">
                  Don't forget to save your changes
                </Typography>
                <Button
                  variant="contained"
                  onClick={saveSettings}
                  disabled={saving}
                >
                  {saving ? 'Saving...' : 'Save Settings'}
                </Button>
              </Box>
            </Paper>
          </Grid>
        </Grid>

        {/* Change Password Dialog */}
        <Dialog open={changePasswordDialogOpen} onClose={() => setChangePasswordDialogOpen(false)} maxWidth="sm" fullWidth>
          <DialogTitle>Change Password</DialogTitle>
          <DialogContent>
            <TextField
              fullWidth
              type="password"
              label="Current Password"
              value={passwordForm.currentPassword}
              onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
              margin="normal"
            />
            <TextField
              fullWidth
              type="password"
              label="New Password"
              value={passwordForm.newPassword}
              onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
              margin="normal"
            />
            <TextField
              fullWidth
              type="password"
              label="Confirm New Password"
              value={passwordForm.confirmPassword}
              onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
              margin="normal"
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setChangePasswordDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleChangePassword} variant="contained">
              Change Password
            </Button>
          </DialogActions>
        </Dialog>

        {/* Delete Account Dialog */}
        <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
          <DialogTitle>Delete Account</DialogTitle>
          <DialogContent>
            <Typography gutterBottom>
              Are you sure you want to delete your account? This action cannot be undone.
            </Typography>
            <Typography variant="body2" color="error">
              All your portfolios, transactions, and data will be permanently deleted.
            </Typography>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDeleteDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleDeleteAccount} color="error" variant="contained">
              Delete Account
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