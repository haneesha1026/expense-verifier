import React from 'react';
import { AppBar, Toolbar, Typography, Button, IconButton, Box, useMediaQuery, useTheme } from '@mui/material';
import { Link, useNavigate } from 'react-router-dom';
import NotificationsIcon from '@mui/icons-material/Notifications';
import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import AttachMoneyIcon from '@mui/icons-material/AttachMoney';
import { Auth } from 'aws-amplify';

interface HeaderProps {
  setIsAuthenticated?: (isAuthenticated: boolean) => void;
}

const Header: React.FC<HeaderProps> = ({ setIsAuthenticated }) => {
  const navigate = useNavigate();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  const handleSignOut = async () => {
    try {
      await Auth.signOut();
      if (setIsAuthenticated) {
        setIsAuthenticated(false);
      }
      navigate('/login');
    } catch (error) {
      console.error('Error signing out: ', error);
    }
  };

  const handleProfileClick = () => {
    navigate('/profile');
  };

  return (
    <AppBar position="static" color="primary" elevation={0}>
      <Toolbar>
        <Box display="flex" alignItems="center" sx={{ flexGrow: 1 }}>
          <AttachMoneyIcon sx={{ mr: 1 }} />
          <Typography 
            variant="h6" 
            component={Link} 
            to="/" 
            sx={{ 
              textDecoration: 'none', 
              color: 'white',
              fontWeight: 'bold'
            }}
          >
            ExpenseTracker
          </Typography>
        </Box>

        {!isMobile && (
          <Button 
            color="inherit" 
            variant="outlined" 
            sx={{ 
              mr: 2,
              borderColor: 'rgba(255, 255, 255, 0.5)',
              '&:hover': {
                borderColor: 'white',
              }
            }}
            component={Link}
            to="/add-expense"
          >
            Add Expense
          </Button>
        )}

        <IconButton color="inherit" sx={{ mr: 1 }}>
          <NotificationsIcon />
        </IconButton>

        <IconButton color="inherit" onClick={handleProfileClick}>
          <AccountCircleIcon />
        </IconButton>
      </Toolbar>
    </AppBar>
  );
};

export default Header;