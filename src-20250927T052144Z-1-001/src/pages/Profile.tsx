import React, { useState, useEffect } from 'react';
import {
  Container,
  Box,
  Typography,
  TextField,
  Button,
  Paper,
  Avatar,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Alert,
  CircularProgress,
  Divider,
  InputAdornment,
  IconButton,
} from '@mui/material';
import { Auth } from 'aws-amplify';
import { useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import { Visibility, VisibilityOff, Edit } from '@mui/icons-material';

interface UserAttributes {
  email: string;
  given_name: string;
  family_name: string;
  'custom:monthlyBudget'?: string;
  sub: string;
}

const Profile: React.FC = () => {
  const navigate = useNavigate();
  const [userAttributes, setUserAttributes] = useState<UserAttributes | null>(null);
  const [monthlyBudget, setMonthlyBudget] = useState('');
  const [isEditingBudget, setIsEditingBudget] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
  const [openChangePasswordDialog, setOpenChangePasswordDialog] = useState(false);
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showOldPassword, setShowOldPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  useEffect(() => {
    fetchUserAttributes();
  }, []);

  const fetchUserAttributes = async () => {
    setIsLoading(true);
    try {
      const user = await Auth.currentAuthenticatedUser();
      const userAttrs = await Auth.userAttributes(user);
      
      // Convert array of attributes to object
      const attributesObject: any = {};
      userAttrs.forEach((attr) => {
        attributesObject[attr.Name] = attr.Value;
      });

      setUserAttributes(attributesObject as UserAttributes);
      setMonthlyBudget(attributesObject['custom:monthlyBudget'] || '3000');
    } catch (error) {
      console.error('Error fetching user attributes:', error);
      setError('Failed to load user profile');
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateBudget = async () => {
    setError('');
    setSuccess('');
    setIsLoading(true);

    try {
      const user = await Auth.currentAuthenticatedUser();
      await Auth.updateUserAttributes(user, {
        'custom:monthlyBudget': monthlyBudget,
      });

      setSuccess('Monthly budget updated successfully');
      setIsEditingBudget(false);
      fetchUserAttributes();
    } catch (error: any) {
      console.error('Error updating budget:', error);
      setError(error.message || 'Failed to update monthly budget');
    } finally {
      setIsLoading(false);
    }
  };

  const handleChangePassword = async () => {
    setError('');
    setSuccess('');

    if (newPassword !== confirmNewPassword) {
      setError('New passwords do not match');
      return;
    }

    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters long');
      return;
    }

    setIsLoading(true);

    try {
      const user = await Auth.currentAuthenticatedUser();
      await Auth.changePassword(user, oldPassword, newPassword);

      setSuccess('Password changed successfully');
      setOldPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setOpenChangePasswordDialog(false);
    } catch (error: any) {
      console.error('Error changing password:', error);
      if (error.code === 'NotAuthorizedException') {
        setError('Incorrect current password');
      } else {
        setError(error.message || 'Failed to change password');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    setError('');
    setIsLoading(true);

    try {
      const user = await Auth.currentAuthenticatedUser();
      await Auth.deleteUser();
      setOpenDeleteDialog(false);
      navigate('/login');
    } catch (error: any) {
      console.error('Error deleting account:', error);
      setError(error.message || 'Failed to delete account');
    } finally {
      setIsLoading(false);
    }
  };

  const handleExportData = () => {
    // This would connect to AWS Lambda to export user data
    alert('This feature would export your data from DynamoDB');
  };

  if (isLoading && !userAttributes) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <div>
      <Header />
      <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
        <Paper elevation={3} sx={{ p: 4, borderRadius: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 4 }}>
            <Avatar
              sx={{ width: 80, height: 80, bgcolor: 'primary.main', fontSize: '2rem', mr: 3 }}
            >
              {userAttributes?.given_name?.charAt(0)}{userAttributes?.family_name?.charAt(0)}
            </Avatar>
            <Box>
              <Typography variant="h5" component="div" sx={{ fontWeight: 'bold' }}>
                {userAttributes?.given_name} {userAttributes?.family_name}
              </Typography>
              <Typography variant="body1" color="text.secondary">
                {userAttributes?.email}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Member since {new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
              </Typography>
            </Box>
          </Box>

          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
          {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}

          <Typography variant="h6" sx={{ mb: 2, mt: 4 }}>
            Budget Settings
          </Typography>
          <Divider sx={{ mb: 3 }} />

          <Box sx={{ mb: 4 }}>
            <Typography variant="subtitle1" sx={{ mb: 1 }}>
              Monthly Budget
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              {isEditingBudget ? (
                <Box sx={{ display: 'flex', alignItems: 'center', width: '100%' }}>
                  <TextField
                    type="number"
                    value={monthlyBudget}
                    onChange={(e) => setMonthlyBudget(e.target.value)}
                    variant="outlined"
                    size="small"
                    InputProps={{
                      startAdornment: <InputAdornment position="start">$</InputAdornment>,
                    }}
                    sx={{ mr: 2, width: '200px' }}
                  />
                  <Button
                    variant="contained"
                    onClick={handleUpdateBudget}
                    disabled={isLoading}
                    sx={{ mr: 1 }}
                  >
                    Save
                  </Button>
                  <Button
                    variant="outlined"
                    onClick={() => setIsEditingBudget(false)}
                    disabled={isLoading}
                  >
                    Cancel
                  </Button>
                </Box>
              ) : (
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  <Typography variant="h5" sx={{ fontWeight: 'medium', mr: 2 }}>
                    ${monthlyBudget}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mr: 2 }}>
                    Your total monthly budget for tracking expenses
                  </Typography>
                  <IconButton onClick={() => setIsEditingBudget(true)} size="small">
                    <Edit />
                  </IconButton>
                </Box>
              )}
            </Box>
          </Box>

          <Typography variant="h6" sx={{ mb: 2, mt: 4 }}>
            Account
          </Typography>
          <Divider sx={{ mb: 3 }} />

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <Button
              variant="outlined"
              onClick={() => setOpenChangePasswordDialog(true)}
              sx={{ alignSelf: 'flex-start' }}
            >
              Change Password
            </Button>

            <Button
              variant="outlined"
              onClick={handleExportData}
              sx={{ alignSelf: 'flex-start' }}
            >
              Export Data
            </Button>

            <Button
              variant="outlined"
              color="error"
              onClick={() => setOpenDeleteDialog(true)}
              sx={{ alignSelf: 'flex-start', mt: 2 }}
            >
              Delete Account
            </Button>
          </Box>
        </Paper>
      </Container>

      {/* Change Password Dialog */}
      <Dialog open={openChangePasswordDialog} onClose={() => setOpenChangePasswordDialog(false)}>
        <DialogTitle>Change Password</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ mb: 2 }}>
            Please enter your current password and a new password.
          </DialogContentText>
          <TextField
            margin="dense"
            label="Current Password"
            type={showOldPassword ? 'text' : 'password'}
            fullWidth
            variant="outlined"
            value={oldPassword}
            onChange={(e) => setOldPassword(e.target.value)}
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    aria-label="toggle password visibility"
                    onClick={() => setShowOldPassword(!showOldPassword)}
                    edge="end"
                  >
                    {showOldPassword ? <VisibilityOff /> : <Visibility />}
                  </IconButton>
                </InputAdornment>
              ),
            }}
          />
          <TextField
            margin="dense"
            label="New Password"
            type={showNewPassword ? 'text' : 'password'}
            fullWidth
            variant="outlined"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    aria-label="toggle password visibility"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    edge="end"
                  >
                    {showNewPassword ? <VisibilityOff /> : <Visibility />}
                  </IconButton>
                </InputAdornment>
              ),
            }}
          />
          <TextField
            margin="dense"
            label="Confirm New Password"
            type={showConfirmPassword ? 'text' : 'password'}
            fullWidth
            variant="outlined"
            value={confirmNewPassword}
            onChange={(e) => setConfirmNewPassword(e.target.value)}
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    aria-label="toggle password visibility"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    edge="end"
                  >
                    {showConfirmPassword ? <VisibilityOff /> : <Visibility />}
                  </IconButton>
                </InputAdornment>
              ),
            }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenChangePasswordDialog(false)}>Cancel</Button>
          <Button onClick={handleChangePassword} variant="contained">
            Change Password
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Account Dialog */}
      <Dialog open={openDeleteDialog} onClose={() => setOpenDeleteDialog(false)}>
        <DialogTitle>Delete Account</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to delete your account? This action cannot be undone and all your data will be permanently lost.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDeleteDialog(false)}>Cancel</Button>
          <Button onClick={handleDeleteAccount} color="error" variant="contained">
            Delete Account
          </Button>
        </DialogActions>
      </Dialog>
    </div>
  );
};

export default Profile;