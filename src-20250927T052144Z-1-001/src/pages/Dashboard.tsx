import React, { useState, useEffect } from 'react';
import { 
  Container, 
  Grid, 
  Paper, 
  Typography, 
  Box, 
  Button, 
  List, 
  ListItem, 
  ListItemText, 
  ListItemAvatar, 
  Avatar, 
  Divider,
  LinearProgress,
  IconButton,
  Fab,
  useTheme
} from '@mui/material';
import { 
  Restaurant as RestaurantIcon,
  ElectricBolt as UtilitiesIcon,
  LocalHospital as HealthcareIcon,
  ShoppingBag as ShoppingIcon,
  Business as OfficeIcon,
  Home as AccommodationIcon,
  DirectionsCar as TransportationIcon,
  Theaters as EntertainmentIcon,
  Add as AddIcon,
  MoreVert as MoreVertIcon
} from '@mui/icons-material';
import { Pie, Bar } from 'react-chartjs-2';
import { Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, Title } from 'chart.js';
import Header from '../components/Header';
import { useNavigate } from 'react-router-dom';
import { API, Auth } from 'aws-amplify';

// Register ChartJS components
ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, Title);

// Mock data - would be replaced with API calls to AWS backend
const mockBudgetData = {
  totalBudget: 3000,
  totalSpent: 2156.49,
  remaining: 843.51,
  percentUsed: 71.9,
  percentRemaining: 28.1,
};

const mockCategoryData = {
  labels: ['Food & Dining', 'Shopping', 'Entertainment', 'Office Supplies', 'Transportation', 'Healthcare', 'Utilities', 'Accommodation'],
  percentages: [23, 13, 6, 8, 9, 28, 13, 13],
  colors: [
    'rgba(54, 162, 235, 0.8)',   // Food & Dining - Blue
    'rgba(255, 159, 64, 0.8)',     // Utilities - Orange
    'rgba(75, 192, 192, 0.8)',     // Entertainment - Green
    'rgba(153, 102, 255, 0.8)',    // Office Supplies - Purple
    'rgba(201, 203, 207, 0.8)',    // Transportation - Gray
    'rgba(255, 99, 132, 0.8)',     // Healthcare - Pink
    'rgba(255, 205, 86, 0.8)',     // Shopping - Yellow
    'rgba(255, 99, 71, 0.8)'       // Accommodation - Red
  ]
};

const mockWeeklyData = {
  labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4'],
  amounts: [450, 620, 530, 540]
};

const mockRecentExpenses = [
  { id: 1, title: 'bhigjq', category: 'Food & Dining', amount: 45.00, date: 'Jul 28', icon: <RestaurantIcon />, subcategory: 'sde' },
  { id: 2, title: 'Lunch at Olive Garden', category: 'Food & Dining', amount: 45.67, date: 'Jan 28, 2024', icon: <RestaurantIcon />, subcategory: 'Olive Garden', reimbursable: true },
  { id: 3, title: 'Uber to Airport', category: 'Transportation', amount: 28.50, date: 'Jan 27, 2024', icon: <TransportationIcon />, subcategory: 'Uber', reimbursable: true },
  { id: 4, title: 'Office Supplies', category: 'Office Supplies', amount: 89.99, date: 'Jan 26, 2024', icon: <OfficeIcon />, subcategory: 'Staples' },
  { id: 5, title: 'Netflix Subscription', category: 'Entertainment', amount: 15.99, date: 'Jan 25, 2024', icon: <EntertainmentIcon />, subcategory: 'Netflix' },
];

const getCategoryIcon = (category: string) => {
  switch (category) {
    case 'Food & Dining':
      return <RestaurantIcon />;
    case 'Utilities':
      return <UtilitiesIcon />;
    case 'Healthcare':
      return <HealthcareIcon />;
    case 'Shopping':
      return <ShoppingIcon />;
    case 'Office Supplies':
      return <OfficeIcon />;
    case 'Accommodation':
      return <AccommodationIcon />;
    case 'Transportation':
      return <TransportationIcon />;
    case 'Entertainment':
      return <EntertainmentIcon />;
    default:
      return <ShoppingIcon />;
  }
};

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const theme = useTheme();
  const [budgetData, setBudgetData] = useState(mockBudgetData);
  const [categoryData, setCategoryData] = useState(mockCategoryData);
  const [weeklyData, setWeeklyData] = useState(mockWeeklyData);
  const [recentExpenses, setRecentExpenses] = useState(mockRecentExpenses);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    // Fetch data from AWS API Gateway and local storage
    const fetchDashboardData = async () => {
      setIsLoading(true);
      try {
        // Try to fetch from API first
        try {
          const token = (await Auth.currentSession()).getIdToken().getJwtToken();
          
          // Fetch expenses from API
          const expensesResponse = await API.get('ExpenseAPI', '/expenses', {
            headers: {
              Authorization: token,
            }
          });
          
          console.log('Expenses from API:', expensesResponse);
          
          // Process expenses for dashboard display
          if (expensesResponse && Array.isArray(expensesResponse)) {
            processExpensesData(expensesResponse);
          } else {
            // Fallback to local storage if API returns invalid data
            fetchFromLocalStorage();
          }
        } catch (apiError) {
          console.error('Error fetching from API:', apiError);
          // Fallback to local storage if API call fails
          fetchFromLocalStorage();
        }
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
        // Use mock data as last resort
        setBudgetData(mockBudgetData);
        setCategoryData(mockCategoryData);
        setWeeklyData(mockWeeklyData);
        setRecentExpenses(mockRecentExpenses);
      } finally {
        setIsLoading(false);
      }
    };

    // Function to fetch and process expenses from local storage
    const fetchFromLocalStorage = () => {
      try {
        const localExpenses = localStorage.getItem('expenses');
        if (localExpenses) {
          const expenses = JSON.parse(localExpenses);
          console.log('Expenses from local storage:', expenses);
          if (Array.isArray(expenses) && expenses.length > 0) {
            processExpensesData(expenses);
            return;
          }
        }
        // If no valid data in local storage, use mock data
        setBudgetData(mockBudgetData);
        setCategoryData(mockCategoryData);
        setWeeklyData(mockWeeklyData);
        setRecentExpenses(mockRecentExpenses);
      } catch (localError) {
        console.error('Error processing local storage data:', localError);
        // Use mock data as last resort
        setBudgetData(mockBudgetData);
        setCategoryData(mockCategoryData);
        setWeeklyData(mockWeeklyData);
        setRecentExpenses(mockRecentExpenses);
      }
    };

    // Process expenses data to update dashboard
    const processExpensesData = (expenses: any[]) => {
      if (!expenses || expenses.length === 0) {
        // Use mock data if no expenses
        setBudgetData(mockBudgetData);
        setCategoryData(mockCategoryData);
        setWeeklyData(mockWeeklyData);
        setRecentExpenses(mockRecentExpenses);
        return;
      }

      // Sort expenses by date (newest first)
      const sortedExpenses = [...expenses].sort((a, b) => {
        return new Date(b.date).getTime() - new Date(a.date).getTime();
      });

      // Get recent expenses (last 5)
      const recent = sortedExpenses.slice(0, 5).map(expense => ({
        id: expense.expenseId || expense.id || String(Date.now()),
        title: expense.title,
        category: expense.category,
        subcategory: '',  // Add subcategory if available in your data
        amount: expense.amount,
        date: new Date(expense.date).toLocaleDateString(),
        icon: getCategoryIcon(expense.category),
        reimbursable: expense.isReimbursable
      }));

      // Calculate total spent
      const totalSpent = expenses.reduce((sum, expense) => sum + Number(expense.amount), 0);
      
      // Update budget data
      const updatedBudget = {
        ...mockBudgetData,
        totalSpent: totalSpent,
        remaining: mockBudgetData.totalBudget - totalSpent,
        percentUsed: Math.min(Math.round((totalSpent / mockBudgetData.totalBudget) * 100), 100)
      };

      // Calculate category spending
      const categorySpending: Record<string, number> = {};
      expenses.forEach(expense => {
        const category = expense.category;
        if (category) {
          categorySpending[category] = (categorySpending[category] || 0) + Number(expense.amount);
        }
      });

      // Prepare category data for pie chart
      const categories = Object.keys(categorySpending);
      const amounts = categories.map(cat => categorySpending[cat]);
      const total = amounts.reduce((sum, amount) => sum + amount, 0);
      const percentages = amounts.map(amount => (amount / total) * 100);

      // Generate colors for categories
      const colors = categories.map((_, index) => {
        const predefinedColors = [
          'rgba(54, 162, 235, 0.8)',
          'rgba(255, 99, 132, 0.8)',
          'rgba(255, 206, 86, 0.8)',
          'rgba(75, 192, 192, 0.8)',
          'rgba(153, 102, 255, 0.8)',
          'rgba(255, 159, 64, 0.8)',
          'rgba(199, 199, 199, 0.8)'
        ];
        return predefinedColors[index % predefinedColors.length];
      });

      // Update category data
      setCategoryData({
        labels: categories,
        percentages: percentages,
        colors: colors
      });

      // Calculate weekly spending
      const now = new Date();
      const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      const weeklyLabels = [];
      const weeklyAmounts = [];

      // Create array of last 7 days
      for (let i = 6; i >= 0; i--) {
        const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
        const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
        weeklyLabels.push(dayName);
        
        // Sum expenses for this day
        const dayTotal = expenses.reduce((sum, expense) => {
          const expenseDate = new Date(expense.date);
          if (expenseDate.toDateString() === date.toDateString()) {
            return sum + Number(expense.amount);
          }
          return sum;
        }, 0);
        
        weeklyAmounts.push(dayTotal);
      }

      // Update weekly data
      setWeeklyData({
        labels: weeklyLabels,
        amounts: weeklyAmounts
      });

      // Update state with processed data
      setBudgetData(updatedBudget);
      setRecentExpenses(recent);
    };

    fetchDashboardData();
  }, []);

  const handleAddExpense = () => {
    navigate('/add-expense');
  };

  const pieChartData = {
    labels: categoryData.labels,
    datasets: [
      {
        data: categoryData.percentages,
        backgroundColor: categoryData.colors,
        borderWidth: 1,
      },
    ],
  };

  const barChartData = {
    labels: weeklyData.labels,
    datasets: [
      {
        label: 'Weekly Spending',
        data: weeklyData.amounts,
        backgroundColor: 'rgba(54, 162, 235, 0.8)',
      },
    ],
  };

  const barChartOptions = {
    responsive: true,
    plugins: {
      legend: {
        display: false,
      },
      title: {
        display: false,
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          callback: (value: any) => `$${value}`,
        },
      },
    },
  };

  return (
    <div>
      <Header />
      <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
        {/* Budget Overview Cards */}
        <Grid container spacing={3}>
          {/* Total Budget */}
          <Grid item xs={12} sm={6} md={3}>
            <Paper
              sx={{
                p: 3,
                display: 'flex',
                flexDirection: 'column',
                borderRadius: 3,
              }}
            >
              <Typography variant="subtitle1" color="textSecondary" gutterBottom>
                Total Budget
              </Typography>
              <Typography variant="h4" component="div" sx={{ fontWeight: 'bold' }}>
                ${budgetData.totalBudget.toLocaleString()}
              </Typography>
              <Typography variant="body2" color="textSecondary">
                Monthly budget set
              </Typography>
            </Paper>
          </Grid>

          {/* Total Spent */}
          <Grid item xs={12} sm={6} md={3}>
            <Paper
              sx={{
                p: 3,
                display: 'flex',
                flexDirection: 'column',
                borderRadius: 3,
              }}
            >
              <Typography variant="subtitle1" color="textSecondary" gutterBottom>
                Total Spent
              </Typography>
              <Typography variant="h4" component="div" sx={{ fontWeight: 'bold' }}>
                ${budgetData.totalSpent.toLocaleString()}
              </Typography>
              <Typography variant="body2" color="textSecondary">
                {budgetData.percentUsed}% of budget used
              </Typography>
            </Paper>
          </Grid>

          {/* Remaining */}
          <Grid item xs={12} sm={6} md={3}>
            <Paper
              sx={{
                p: 3,
                display: 'flex',
                flexDirection: 'column',
                borderRadius: 3,
              }}
            >
              <Typography variant="subtitle1" color="textSecondary" gutterBottom>
                Remaining
              </Typography>
              <Typography variant="h4" component="div" sx={{ fontWeight: 'bold', color: 'success.main' }}>
                ${budgetData.remaining.toLocaleString()}
              </Typography>
              <Typography variant="body2" color="textSecondary">
                Budget remaining
              </Typography>
            </Paper>
          </Grid>

          {/* Budget Progress */}
          <Grid item xs={12} sm={6} md={3}>
            <Paper
              sx={{
                p: 3,
                display: 'flex',
                flexDirection: 'column',
                borderRadius: 3,
              }}
            >
              <Typography variant="subtitle1" color="textSecondary" gutterBottom>
                Budget Progress
              </Typography>
              <Typography variant="h4" component="div" sx={{ fontWeight: 'bold', color: 'success.main' }}>
                {budgetData.percentUsed}%
              </Typography>
              <Box sx={{ width: '100%', mt: 1 }}>
                <LinearProgress 
                  variant="determinate" 
                  value={budgetData.percentUsed} 
                  sx={{ 
                    height: 10, 
                    borderRadius: 5,
                    backgroundColor: '#e0e0e0',
                    '& .MuiLinearProgress-bar': {
                      backgroundColor: budgetData.percentUsed > 90 ? 'error.main' : 'success.main',
                      borderRadius: 5,
                    }
                  }} 
                />
              </Box>
              <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
                On track
              </Typography>
            </Paper>
          </Grid>
        </Grid>

        {/* Charts */}
        <Grid container spacing={3} sx={{ mt: 1 }}>
          {/* Spending by Category */}
          <Grid item xs={12} md={6}>
            <Paper
              sx={{
                p: 3,
                display: 'flex',
                flexDirection: 'column',
                borderRadius: 3,
                height: 400,
              }}
            >
              <Typography variant="h6" gutterBottom>
                Spending by Category
              </Typography>
              <Box sx={{ height: 300, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                <Pie data={pieChartData} options={{ maintainAspectRatio: false }} />
              </Box>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', mt: 2 }}>
                {categoryData.labels.map((label, index) => (
                  <Box key={index} sx={{ display: 'flex', alignItems: 'center', mr: 2, mb: 1 }}>
                    <Box
                      sx={{
                        width: 12,
                        height: 12,
                        backgroundColor: categoryData.colors[index],
                        borderRadius: '50%',
                        mr: 0.5,
                      }}
                    />
                    <Typography variant="caption">{label}</Typography>
                  </Box>
                ))}
              </Box>
            </Paper>
          </Grid>

          {/* Weekly Spending Trend */}
          <Grid item xs={12} md={6}>
            <Paper
              sx={{
                p: 3,
                display: 'flex',
                flexDirection: 'column',
                borderRadius: 3,
                height: 400,
              }}
            >
              <Typography variant="h6" gutterBottom>
                Weekly Spending Trend
              </Typography>
              <Box sx={{ height: 300, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                <Bar data={barChartData} options={barChartOptions} />
              </Box>
            </Paper>
          </Grid>
        </Grid>

        {/* Recent Expenses */}
        <Paper sx={{ mt: 3, borderRadius: 3, overflow: 'hidden' }}>
          <Box sx={{ p: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="h6">Recent Expenses</Typography>
            <Button variant="text" color="primary" onClick={() => navigate('/expenses')}>
              View All
            </Button>
          </Box>
          <Divider />
          <List sx={{ width: '100%', bgcolor: 'background.paper' }}>
            {recentExpenses.map((expense, index) => (
              <React.Fragment key={expense.id}>
                <ListItem
                  alignItems="flex-start"
                  secondaryAction={
                    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                      <Typography variant="body1" sx={{ fontWeight: 'medium' }}>
                        ${expense.amount.toFixed(2)}
                      </Typography>
                      <IconButton edge="end" aria-label="more options" size="small">
                        <MoreVertIcon />
                      </IconButton>
                    </Box>
                  }
                >
                  <ListItemAvatar>
                    <Avatar sx={{ bgcolor: expense.category === 'Food & Dining' ? 'primary.light' : 
                                  expense.category === 'Transportation' ? 'grey.400' :
                                  expense.category === 'Office Supplies' ? 'secondary.light' :
                                  expense.category === 'Entertainment' ? 'success.light' : 'primary.light' }}>
                      {getCategoryIcon(expense.category)}
                    </Avatar>
                  </ListItemAvatar>
                  <ListItemText
                    primary={
                      <Box sx={{ display: 'flex', alignItems: 'center' }}>
                        <Typography variant="body1" sx={{ fontWeight: 'medium' }}>
                          {expense.title}
                        </Typography>
                        {expense.reimbursable && (
                          <Box 
                            component="span" 
                            sx={{ 
                              ml: 1, 
                              px: 1, 
                              py: 0.2, 
                              bgcolor: 'grey.100', 
                              borderRadius: 1, 
                              fontSize: '0.7rem',
                              color: 'text.secondary' 
                            }}
                          >
                            Reimbursable
                          </Box>
                        )}
                      </Box>
                    }
                    secondary={
                      <React.Fragment>
                        <Typography
                          sx={{ display: 'block' }}
                          component="span"
                          variant="body2"
                          color="text.primary"
                        >
                          {expense.category}
                        </Typography>
                        <Typography
                          sx={{ display: 'inline' }}
                          component="span"
                          variant="body2"
                          color="text.secondary"
                        >
                          {expense.subcategory} • {expense.date}
                        </Typography>
                      </React.Fragment>
                    }
                  />
                </ListItem>
                {index < recentExpenses.length - 1 && <Divider variant="inset" component="li" />}
              </React.Fragment>
            ))}
          </List>
        </Paper>

        {/* Add Expense FAB */}
        <Fab 
          color="primary" 
          aria-label="add expense" 
          sx={{ position: 'fixed', bottom: 16, right: 16 }}
          onClick={handleAddExpense}
        >
          <AddIcon />
        </Fab>
      </Container>
    </div>
  );
};

export default Dashboard;