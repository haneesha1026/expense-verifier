import { Auth } from 'aws-amplify';
import React, { useState, useRef, useEffect } from 'react';
import receiptService from '../services/receiptService';
import {
  Container,
  Box,
  Typography,
  TextField,
  Button,
  Paper,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  FormControlLabel,
  Switch,
  Grid,
  IconButton,
  Tab,
  Tabs,
  Alert,
  CircularProgress,
  InputAdornment,
  Snackbar,
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import { Storage, API } from 'aws-amplify';
import { Close, CloudUpload, CameraAlt, Check } from '@mui/icons-material';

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
      id={`expense-tabpanel-${index}`}
      aria-labelledby={`expense-tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ p: 3 }}>{children}</Box>}
    </div>
  );
}

function a11yProps(index: number) {
  return {
    id: `expense-tab-${index}`,
    'aria-controls': `expense-tabpanel-${index}`,
  };
}

const categories = [
  'Food & Dining',
  'Utilities',
  'Healthcare',
  'Shopping',
  'Office Supplies',
  'Accommodation',
  'Transportation',
  'Entertainment',
  'Other',
];

const AddExpense: React.FC = () => {
  const navigate = useNavigate();
  const [tabValue, setTabValue] = useState(0);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [vendor, setVendor] = useState('');
  const [description, setDescription] = useState('');
  const [isReimbursable, setIsReimbursable] = useState(false);
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [receiptPreview, setReceiptPreview] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isProcessingReceipt, setIsProcessingReceipt] = useState(false);
  const [extractedData, setExtractedData] = useState<{title?: string; amount?: string | number; date?: string; vendor?: string; category?: string; rawText?: string}>({});
  const [apiConnected, setApiConnected] = useState(true);
  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Check API connection on component mount
  useEffect(() => {
    const checkApiConnection = async () => {
      try {
        const healthStatus = await receiptService.checkHealth();
        setApiConnected(healthStatus.status === 'healthy');
        console.log('API health status:', healthStatus);
      } catch (error) {
        console.error('API connection error:', error);
        setApiConnected(false);
      }
    };
    
    checkApiConnection();
  }, []);
  
  const showSnackbar = (message: string) => {
    setSnackbarMessage(message);
    setSnackbarOpen(true);
  };
  
  const handleSnackbarClose = () => {
    setSnackbarOpen(false);
  };

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      const file = event.target.files[0];
      setReceiptFile(file);
      
      // Create a preview
      const reader = new FileReader();
      reader.onload = (e) => {
        setReceiptPreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    
    if (event.dataTransfer.files && event.dataTransfer.files[0]) {
      const file = event.dataTransfer.files[0];
      setReceiptFile(file);
      
      // Create a preview
      const reader = new FileReader();
      reader.onload = (e) => {
        setReceiptPreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
  };

  const handleRemoveReceipt = () => {
    setReceiptFile(null);
    setReceiptPreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleTakePhoto = () => {
    if (fileInputRef.current) {
      fileInputRef.current.accept = 'image/*';
      fileInputRef.current.capture = 'environment';
      fileInputRef.current.click();
    }
  };

  const handleChooseFile = () => {
    if (fileInputRef.current) {
      fileInputRef.current.accept = 'image/*,application/pdf';
      fileInputRef.current.removeAttribute('capture');
      fileInputRef.current.click();
    }
  };

  const validateForm = () => {
    if (!title) {
      setError('Expense title is required');
      return false;
    }

    if (!amount || isNaN(Number(amount)) || Number(amount) <= 0) {
      setError('Please enter a valid amount');
      return false;
    }

    if (!category) {
      setError('Please select a category');
      return false;
    }

    if (!date) {
      setError('Please select a date');
      return false;
    }

    return true;
  };

  const processReceipt = async () => {
    try {
      setIsProcessingReceipt(true);
      setError('');
      setSuccess('');
      setExtractedData({});

      if (!receiptFile) {
        setError('Please select a receipt file first');
        showSnackbar('Please select a receipt file first');
        return;
      }

      // Check API connection first
      let apiConnected = false;
      try {
        const healthCheck = await receiptService.checkHealth();
        console.log('API health check:', healthCheck);
        if (healthCheck && healthCheck.status === 'ok') {
          apiConnected = true;
          console.log('API connection successful');
          showSnackbar('Connected to receipt processing service');
        } else {
          console.warn('API health check failed:', healthCheck);
          showSnackbar('Receipt processing service unavailable, using local processing');
        }
      } catch (healthError) {
        console.error('API health check error:', healthError);
        showSnackbar('Unable to connect to receipt processing service');
      }

      // Generate a timestamp for the file name
      const timestamp = Date.now();
      let userId = '';
      
      try {
        const credentials = await Auth.currentCredentials();
        const identityId = credentials.identityId; // e.g. us-east-1:abc123
        userId = identityId.split(':')[1];  // abc123
        console.log('User ID for receipt:', userId);
      } catch (authError: any) {
        console.error('Error getting user credentials:', authError);
        setError(`Authentication error: ${authError.message}. Please sign in again.`);
        showSnackbar('Authentication error. Please sign in again.');
        setIsProcessingReceipt(false);
        return;
      }
      
      // Upload to S3
      const fileName = `receipts/${userId}/${timestamp}-${receiptFile.name}`;
      let receiptUrl = null;
      
      try {
        await Storage.put(fileName, receiptFile, {
          contentType: receiptFile.type,
          metadata: {
            userId: userId,
            expenseId: timestamp.toString(),
            uploadedAt: timestamp.toString(),
          },
          progressCallback(progress) {
            console.log(`Uploaded: ${progress.loaded}/${progress.total}`);
          },
        });
        
        // Get the URL of the uploaded file
        receiptUrl = await Storage.get(fileName);
        console.log('File uploaded successfully to:', receiptUrl);
        setSuccess('Receipt uploaded to S3 successfully!');
        showSnackbar('Receipt uploaded successfully');
      } catch (uploadError: any) {
        console.error('Error uploading receipt to S3:', uploadError);
        setError(`Failed to upload receipt: ${uploadError.message}`);
        showSnackbar('Failed to upload receipt to storage');
        setIsProcessingReceipt(false);
        return;
      }
      
      // Make an API call to get the processed data from the receipt processing API
      let apiSuccess = false;
      let extractedData = null;
      
      if (apiConnected) {
        try {
          // Construct the receipt ID from the timestamp and full filename (including extension)
          const receiptId = `${timestamp}-${receiptFile.name}`;
          
          console.log('Requesting receipt processing with ID:', receiptId);
          showSnackbar('Processing receipt with AWS Textract...');

          // Use the receipt service to get the receipt data
          const responseData = await receiptService.getReceipt(userId, receiptId);
          
          console.log('Receipt data from API:', responseData);
          
          // The response is already parsed as JSON
          extractedData = responseData;
          
          console.log('Raw response data structure:', JSON.stringify(extractedData, null, 2));
          
          // If we have valid data, use it to populate the form
          if (extractedData && extractedData.status !== 'not_found' && 
              (extractedData.rawText || extractedData.title || extractedData.amount || extractedData.date || extractedData.vendor || extractedData.category)) {
            apiSuccess = true;
            console.log('Valid data found in API response');
            showSnackbar('Receipt processed successfully');
          } else if (extractedData && extractedData.rawText) {
            // We have raw text but no structured data, try to extract it manually
            apiSuccess = true;
            console.log('Raw text found but no structured data, attempting manual extraction');
            
            // Try to extract amount from raw text
            const amountMatch = extractedData.rawText.match(/(?:total|amount|due)[:\s]*[$€£]?\s*(\d+[.,]\d{2})/i);
            if (amountMatch && amountMatch[1]) {
              extractedData.amount = amountMatch[1].replace(',', '.');
            }
            
            // Try to extract date from raw text
            const dateRegex = /(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})|(\d{2,4}[\/\-]\d{1,2}[\/\-]\d{1,2})/;
            const dateMatch = extractedData.rawText.match(dateRegex);
            if (dateMatch && (dateMatch[1] || dateMatch[2])) {
              extractedData.date = dateMatch[1] || dateMatch[2];
            }
            
            // Try to extract vendor from raw text (first line)
            const lines = extractedData.rawText.split('\n');
            if (lines.length > 0 && lines[0].trim()) {
              extractedData.vendor = lines[0].trim();
              extractedData.title = `Expense from ${extractedData.vendor}`;
            }
            
            showSnackbar('Receipt processed with basic extraction');
          } else {
            console.log('No valid data found in API response or receipt not found');
            showSnackbar('Receipt uploaded but no data could be extracted');
            if (extractedData && extractedData.status === 'not_found') {
              console.log('Receipt not found in database');
            }
          }
        } catch (apiError) {
          console.error('Error fetching receipt data from API:', apiError);
          showSnackbar('Error processing receipt, using fallback method');
          // Log detailed error information for debugging
          if (apiError instanceof Error) {
            console.error('API Error details:', {
              message: apiError.message,
              name: apiError.name,
              stack: apiError.stack
            });
          }
          apiSuccess = false;
        }
      }
      
      // Process the data or use fallback
      if (apiSuccess && extractedData) {
        // Update form with extracted data
        if (extractedData.title) setTitle(extractedData.title);
        if (extractedData.amount) {
          // Handle both string and number amount formats
          const amountValue = typeof extractedData.amount === 'number' 
            ? extractedData.amount.toString() 
            : extractedData.amount;
          setAmount(amountValue);
        }
        if (extractedData.date) {
          // Ensure date is in YYYY-MM-DD format
          const dateValue = new Date(extractedData.date);
          if (!isNaN(dateValue.getTime())) {
            setDate(dateValue.toISOString().split('T')[0]);
          } else {
            setDate(extractedData.date);
          }
        }
        if (extractedData.vendor) setVendor(extractedData.vendor);
        if (extractedData.category && categories.includes(extractedData.category)) {
          setCategory(extractedData.category);
        }
        
        // Process and store extracted data for display
        const processedData = {
          title: extractedData.title || '',
          amount: extractedData.amount || '',
          date: extractedData.date || '',
          vendor: extractedData.vendor || '',
          category: extractedData.category || '',
          rawText: extractedData.rawText || ''
        };
        
        // Store extracted data for display
        setExtractedData(processedData);
        
        // Create a more detailed success message based on what was extracted
        let extractionDetails = [];
        if (processedData.title) extractionDetails.push('title');
        if (processedData.amount) extractionDetails.push('amount');
        if (processedData.date) extractionDetails.push('date');
        if (processedData.vendor) extractionDetails.push('vendor');
        if (processedData.category) extractionDetails.push('category');
        
        const extractionMessage = extractionDetails.length > 0 
          ? `Successfully extracted: ${extractionDetails.join(', ')}.` 
          : 'Raw text extracted but no specific fields could be identified.';
        
        setSuccess(`Receipt processed successfully! ${extractionMessage} Please review the information below.`);
        console.log('Successfully populated form with extracted data from API');
      } else {
        // If API call fails or returns no valid data, use basic extraction as fallback
        console.warn('Using fallback data for receipt processing');
        
        // Basic extraction from filename and current date
        const mockExtractedData = {
          title: receiptFile.name.split('.')[0].replace(/-|_/g, ' '),
          amount: '',
          date: new Date().toISOString().split('T')[0],
          vendor: '',
          category: '',
          rawText: `Receipt uploaded successfully to S3.\n\nReceipt URL: ${receiptUrl}\n\nReceipt ID: ${timestamp}-${receiptFile.name}\n\nPlease manually enter the expense details based on your receipt.`
        };
        
        // Update form with basic data
        setTitle(mockExtractedData.title);
        setDate(mockExtractedData.date);
        
        // Store extracted data
        setExtractedData(mockExtractedData);
        
        if (apiConnected) {
          setSuccess('Your receipt was uploaded successfully! However, we could not extract data from it. Please manually enter the expense details.');
          showSnackbar('Receipt uploaded but no data could be extracted');
        } else {
          setSuccess('Your receipt was uploaded successfully! Please manually enter the expense details.');
          showSnackbar('Receipt uploaded successfully');
        }
        console.log('Using fallback data due to', apiConnected ? 'extraction failure' : 'API unavailable');
      }
      
      // Switch to manual entry tab to show the extracted data
      setTabValue(0);
    } catch (error: any) {
      console.error('Error processing receipt:', error);
      // Provide more detailed error message based on the error type
      if (error.code === 'NetworkError') {
        setError(`Network error: Unable to connect to the API. Please check your internet connection.`);
        showSnackbar('Network error. Please check your connection');
      } else if (error.code === 'AccessDeniedException') {
        setError(`Access denied: You don't have permission to access this resource.`);
        showSnackbar('Access denied error');
      } else if (error.code === 'ValidationException') {
        setError(`Validation error: ${error.message}`);
        showSnackbar('Validation error with receipt');
      } else {
        setError(`Failed to process receipt: ${error.message || 'Unknown error'}`);
        showSnackbar('Error processing receipt');
      }
      
      // Log detailed error information for debugging
      console.error('Error details:', {
        code: error.code,
        message: error.message,
        name: error.name,
        stack: error.stack
      });
    } finally {
      // Ensure we always reset the processing state
      setIsProcessingReceipt(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!validateForm()) {
      return;
    }

    setIsLoading(true);

    try {
      let receiptUrl = null;
      let userId = '';
      let timestamp = Date.now();
      
      // Get user credentials
      try {
        const credentials = await Auth.currentCredentials();
        const identityId = credentials.identityId;
        userId = identityId.split(':')[1];
        console.log('User ID for expense:', userId);
      } catch (authError: any) {
        console.error('Error getting user credentials:', authError);
        setError(`Authentication error: ${authError.message}. Please sign in again.`);
        setIsLoading(false);
        return;
      }

      // Upload receipt if available
      if (receiptFile) {
        try {
          const fileName = `receipts/${userId}/${timestamp}-${receiptFile.name}`;
          
          // Upload to S3 bucket 'cloudverse123456'
          await Storage.put(fileName, receiptFile, {
            contentType: receiptFile.type,
            metadata: {
              userId: userId,
              expenseId: timestamp.toString(),
              category: category,
              amount: amount,
              date: date
            },
            progressCallback(progress) {
              console.log(`Uploaded: ${progress.loaded}/${progress.total}`);
            },
          });

          // Get the URL of the uploaded file
          receiptUrl = await Storage.get(fileName);
          console.log('Receipt uploaded successfully:', receiptUrl);
          showSnackbar('Receipt uploaded successfully');
        } catch (uploadError: any) {
          console.error('Error uploading receipt:', uploadError);
          setError(`Failed to upload receipt: ${uploadError.message}`);
          // Continue with expense creation even if receipt upload fails
          showSnackbar('Receipt upload failed, but expense will still be created');
        }
      }

      // Create expense record in DynamoDB via API Gateway and Lambda
      const expenseData = {
        userId: userId,
        expenseId: timestamp.toString(),
        title,
        amount: Number(amount),
        category,
        date,
        vendor,
        description,
        isReimbursable,
        receiptUrl,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      console.log('Expense data to be saved:', expenseData);
      
      try {
        // Get the Cognito ID token for authorization
        const token = (await Auth.currentSession()).getIdToken().getJwtToken();
        
        // Call the API with the token in the Authorization header
        const response = await API.post('ExpenseAPI', '/expenses', { 
          headers: {
            Authorization: token,
            'Content-Type': 'application/json'
          },
          body: expenseData 
        });
        
        console.log('API response:', response);
        setSuccess('Expense added successfully!');
        showSnackbar('Expense added successfully!');
        
        // Reset form
        setTimeout(() => {
          navigate('/');
        }, 1500);
      } catch (apiError: any) {
        console.error('Error calling API:', apiError);
        
        // Save to local storage as fallback if API call fails
        try {
          const localExpenses = localStorage.getItem('expenses') || '[]';
          const expenses = JSON.parse(localExpenses);
          expenses.push(expenseData);
          localStorage.setItem('expenses', JSON.stringify(expenses));
          console.log('Expense saved to local storage as fallback');
          setSuccess('Expense saved locally. It will sync when connection is restored.');
          showSnackbar('Expense saved locally due to API connection issue');
          
          // Reset form
          setTimeout(() => {
            navigate('/');
          }, 1500);
        } catch (localError) {
          console.error('Error saving to local storage:', localError);
          setError('Failed to save expense. Please try again.');
        }
      }
    } catch (error: any) {
      console.error('Error adding expense:', error);
      setError(error.message || 'Failed to add expense');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div>
      <Header />
      <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
        <Paper elevation={3} sx={{ borderRadius: 3, overflow: 'hidden' }}>
          <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
            <Tabs
              value={tabValue}
              onChange={handleTabChange}
              aria-label="expense input tabs"
              centered
            >
              <Tab label="Manual Entry" {...a11yProps(0)} />
              <Tab label="Upload Receipt" {...a11yProps(1)} />
            </Tabs>
          </Box>

          {error && (
            <Box sx={{ p: 2 }}>
              <Alert severity="error">{error}</Alert>
            </Box>
          )}

          {success && (
            <Box sx={{ p: 2 }}>
              <Alert severity="success">{success}</Alert>
            </Box>
          )}

          <TabPanel value={tabValue} index={0}>
            {Object.keys(extractedData).length > 0 && (
              <Box sx={{ mb: 3, p: 3, bgcolor: 'rgba(0, 150, 136, 0.08)', borderRadius: 2, border: '1px solid rgba(0, 150, 136, 0.2)' }}>
                <Typography variant="h6" sx={{ mb: 2, color: 'primary.main', fontWeight: 'bold', display: 'flex', alignItems: 'center' }}>
                  <span style={{ marginRight: '8px' }}>📋</span> Data Extracted from Receipt:
                </Typography>
                <Grid container spacing={2}>
                  {extractedData.title && (
                    <Grid item xs={12} sm={6}>
                      <Typography variant="body2" sx={{ fontWeight: 'medium' }}>Title: </Typography>
                      <Typography variant="body2">{extractedData.title}</Typography>
                    </Grid>
                  )}
                  {extractedData.amount && (
                    <Grid item xs={12} sm={6}>
                      <Typography variant="body2" sx={{ fontWeight: 'medium' }}>Amount: </Typography>
                      <Typography variant="body2">
                        ${extractedData.amount ? (typeof extractedData.amount === 'number' ? Number(extractedData.amount).toFixed(2) : extractedData.amount) : ''}
                      </Typography>
                    </Grid>
                  )}
                  {extractedData.date && (
                    <Grid item xs={12} sm={6}>
                      <Typography variant="body2" sx={{ fontWeight: 'medium' }}>Date: </Typography>
                      <Typography variant="body2">{extractedData.date}</Typography>
                    </Grid>
                  )}
                  {extractedData.vendor && (
                    <Grid item xs={12} sm={6}>
                      <Typography variant="body2" sx={{ fontWeight: 'medium' }}>Vendor: </Typography>
                      <Typography variant="body2">{extractedData.vendor}</Typography>
                    </Grid>
                  )}
                  {extractedData.category && (
                    <Grid item xs={12} sm={6}>
                      <Typography variant="body2" sx={{ fontWeight: 'medium' }}>Category: </Typography>
                      <Typography variant="body2">{extractedData.category}</Typography>
                    </Grid>
                  )}
                  {extractedData.rawText && (
                    <Grid item xs={12}>
                      <Typography variant="subtitle2" sx={{ fontWeight: 'bold', color: 'text.primary', mb: 1, display: 'flex', alignItems: 'center' }}>
                        <span style={{ marginRight: '8px' }}>📝</span> Raw Text from Receipt:
                      </Typography>
                      <Box 
                        sx={{ 
                          p: 2, 
                          mt: 1, 
                          maxHeight: '200px', 
                          overflow: 'auto',
                          backgroundColor: '#f5f5f5',
                          borderRadius: 2,
                          fontSize: '0.85rem',
                          fontFamily: 'monospace',
                          border: '1px solid #e0e0e0',
                          boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                          lineHeight: 1.5
                        }}
                      >
                        <Typography variant="body2" component="pre" sx={{ whiteSpace: 'pre-wrap', m: 0, color: '#333' }}>
                          {extractedData.rawText}
                        </Typography>
                      </Box>
                      <Typography variant="caption" sx={{ display: 'block', mt: 1, color: 'text.secondary', fontStyle: 'italic' }}>
                        This raw text was extracted from your receipt. You can use it to verify the extracted information or fill in missing details.
                      </Typography>
                    </Grid>
                  )}
                </Grid>
                <Box sx={{ mt: 3, p: 2, bgcolor: '#fff', borderRadius: 2, border: '1px dashed rgba(0, 150, 136, 0.5)' }}>
                  <Typography variant="body2" sx={{ fontWeight: 'medium', color: 'text.primary', display: 'flex', alignItems: 'center' }}>
                    <span style={{ marginRight: '8px', fontSize: '1.2rem' }}>💡</span> 
                    <span>
                      <strong>Instructions:</strong> Please review the extracted data above and use it to fill in or verify the form fields below. 
                      If the data is incorrect or incomplete, you can manually edit the fields as needed.
                    </span>
                  </Typography>
                </Box>
              </Box>
            )}
            <Box component="form" onSubmit={handleSubmit} noValidate>
              <Grid container spacing={3}>
                <Grid item xs={12}>
                  <TextField
                    required
                    fullWidth
                    id="expense-title"
                    label="Expense Title"
                    placeholder="e.g. Lunch at restaurant"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    disabled={isLoading}
                  />
                </Grid>

                <Grid item xs={12} sm={6}>
                  <TextField
                    required
                    fullWidth
                    id="expense-amount"
                    label="Amount"
                    type="number"
                    InputProps={{
                      startAdornment: <InputAdornment position="start">$</InputAdornment>,
                    }}
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    disabled={isLoading}
                  />
                </Grid>

                <Grid item xs={12} sm={6}>
                  <TextField
                    required
                    fullWidth
                    id="expense-date"
                    label="Date"
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    disabled={isLoading}
                    InputLabelProps={{ shrink: true }}
                  />
                </Grid>

                <Grid item xs={12}>
                  <FormControl fullWidth required>
                    <InputLabel id="category-label">Category</InputLabel>
                    <Select
                      labelId="category-label"
                      id="category"
                      value={category}
                      label="Category"
                      onChange={(e) => setCategory(e.target.value)}
                      disabled={isLoading}
                    >
                      {categories.map((cat) => (
                        <MenuItem key={cat} value={cat}>
                          {cat}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>

                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    id="expense-vendor"
                    label="Vendor/Merchant"
                    placeholder="e.g. Amazon, Starbucks"
                    value={vendor}
                    onChange={(e) => setVendor(e.target.value)}
                    disabled={isLoading}
                  />
                </Grid>

                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    id="expense-description"
                    label="Description"
                    placeholder="Additional notes about this expense"
                    multiline
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    disabled={isLoading}
                  />
                </Grid>

                <Grid item xs={12}>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={isReimbursable}
                        onChange={(e) => setIsReimbursable(e.target.checked)}
                        disabled={isLoading}
                      />
                    }
                    label="This is a reimbursable expense"
                  />
                </Grid>

                <Grid item xs={12} sx={{ display: 'flex', justifyContent: 'space-between', mt: 2 }}>
                  <Button
                    variant="outlined"
                    onClick={() => navigate('/')}
                    disabled={isLoading}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="contained"
                    disabled={isLoading}
                  >
                    {isLoading ? <CircularProgress size={24} /> : 'Add Expense'}
                  </Button>
                </Grid>
              </Grid>
            </Box>
          </TabPanel>

          <TabPanel value={tabValue} index={1}>
            <Box sx={{ textAlign: 'center', mb: 3 }}>
              <Typography variant="h6" gutterBottom>
                Upload Receipt
              </Typography>
              <Typography variant="body2" color="text.secondary" paragraph>
                Drag and drop or click to upload your receipt
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
                Your receipt will be processed using AWS Textract to automatically extract expense information.
                The image will be stored in the S3 bucket 'cloudverse123456'.
              </Typography>
            </Box>

            {!receiptPreview ? (
              <Box
                sx={{
                  border: '2px dashed #ccc',
                  borderRadius: 2,
                  p: 5,
                  textAlign: 'center',
                  cursor: 'pointer',
                  '&:hover': {
                    backgroundColor: 'rgba(0, 0, 0, 0.02)',
                  },
                }}
                onDrop={handleDrop}
                onDragOver={handleDragOver}
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  style={{ display: 'none' }}
                  onChange={handleFileChange}
                  accept="image/*,application/pdf"
                />
                <CloudUpload sx={{ fontSize: 60, color: 'primary.main', mb: 2 }} />
                <Typography variant="body1" gutterBottom>
                  Upload Receipt
                </Typography>
                <Box sx={{ mt: 2, display: 'flex', justifyContent: 'center', gap: 2 }}>
                  <Button
                    variant="outlined"
                    startIcon={<CloudUpload />}
                    onClick={handleChooseFile}
                  >
                    Choose File
                  </Button>
                  <Button
                    variant="outlined"
                    startIcon={<CameraAlt />}
                    onClick={handleTakePhoto}
                  >
                    Take Photo
                  </Button>
                </Box>
              </Box>
            ) : (
              <Box sx={{ position: 'relative', mb: 3 }}>
                <Box
                  component="img"
                  src={receiptPreview}
                  alt="Receipt preview"
                  sx={{
                    width: '100%',
                    maxHeight: '400px',
                    objectFit: 'contain',
                    borderRadius: 2,
                  }}
                />
                <IconButton
                  sx={{
                    position: 'absolute',
                    top: 8,
                    right: 8,
                    bgcolor: 'rgba(255, 255, 255, 0.8)',
                    '&:hover': {
                      bgcolor: 'rgba(255, 255, 255, 0.9)',
                    },
                  }}
                  onClick={handleRemoveReceipt}
                >
                  <Close />
                </IconButton>
              </Box>
            )}

            <Box sx={{ mt: 4 }}>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                After uploading, we'll automatically extract information from your receipt using AWS Textract.
              </Typography>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 2 }}>
                <Button
                  variant="outlined"
                  onClick={() => navigate('/')}
                  disabled={isLoading}
                >
                  Cancel
                </Button>
                <Button
                  variant="contained"
                  onClick={processReceipt}
                  disabled={isLoading || !receiptFile || isProcessingReceipt}
                >
                  {isLoading || isProcessingReceipt ? 
                    <>
                      <CircularProgress size={24} sx={{ mr: 1 }} />
                      {isProcessingReceipt ? 'Processing Receipt...' : 'Uploading...'}
                    </> : 
                    'Process Receipt'
                  }
                </Button>
              </Box>
            </Box>
          </TabPanel>
        </Paper>
      </Container>
      
      {/* Snackbar for notifications */}
      <Snackbar
        open={snackbarOpen}
        autoHideDuration={6000}
        onClose={handleSnackbarClose}
        message={snackbarMessage}
        action={
          <IconButton
            size="small"
            aria-label="close"
            color="inherit"
            onClick={handleSnackbarClose}
          >
            <Close fontSize="small" />
          </IconButton>
        }
      />
    </div>
  );
};

export default AddExpense;