import React from 'react';
import {
  Box,
  Typography,
  Paper,
  Grid,
  Divider,
  Chip,
  CircularProgress,
  Alert
} from '@mui/material';

interface ReceiptDetailsProps {
  receipt: {
    userId: string;
    receiptId: string;
    s3Uri?: string;
    rawText?: string;
    status?: string;
    timestamp?: string;
    [key: string]: any; // Allow for additional properties
  } | null;
  loading: boolean;
  error: string | null;
}

const ReceiptDetails: React.FC<ReceiptDetailsProps> = ({ receipt, loading, error }) => {
  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" p={3}>
        <CircularProgress />
        <Typography variant="body1" ml={2}>
          Loading receipt details...
        </Typography>
      </Box>
    );
  }

  if (error) {
    return (
      <Alert severity="error" sx={{ mt: 2, mb: 2 }}>
        {error}
      </Alert>
    );
  }

  if (!receipt) {
    return (
      <Alert severity="info" sx={{ mt: 2, mb: 2 }}>
        No receipt data available.
      </Alert>
    );
  }

  // Format timestamp if available
  const formattedDate = receipt.timestamp 
    ? new Date(receipt.timestamp).toLocaleString() 
    : 'Not available';

  return (
    <Paper elevation={2} sx={{ p: 3, mt: 2, mb: 2 }}>
      <Typography variant="h5" gutterBottom>
        Receipt Details
      </Typography>
      <Divider sx={{ mb: 2 }} />
      
      <Grid container spacing={2}>
        <Grid item xs={12} sm={6}>
          <Typography variant="subtitle2" color="text.secondary">
            Receipt ID
          </Typography>
          <Typography variant="body1" gutterBottom>
            {receipt.receiptId}
          </Typography>
        </Grid>
        
        <Grid item xs={12} sm={6}>
          <Typography variant="subtitle2" color="text.secondary">
            Status
          </Typography>
          <Chip 
            label={receipt.status || 'Unknown'} 
            color={receipt.status === 'processed' ? 'success' : 'default'}
            size="small"
          />
        </Grid>
        
        <Grid item xs={12} sm={6}>
          <Typography variant="subtitle2" color="text.secondary">
            Timestamp
          </Typography>
          <Typography variant="body1" gutterBottom>
            {formattedDate}
          </Typography>
        </Grid>
        
        <Grid item xs={12} sm={6}>
          <Typography variant="subtitle2" color="text.secondary">
            User ID
          </Typography>
          <Typography variant="body1" gutterBottom>
            {receipt.userId}
          </Typography>
        </Grid>
        
        {receipt.s3Uri && (
          <Grid item xs={12}>
            <Typography variant="subtitle2" color="text.secondary">
              Storage Location
            </Typography>
            <Typography variant="body1" gutterBottom>
              {receipt.s3Uri}
            </Typography>
          </Grid>
        )}
        
        {receipt.rawText && (
          <Grid item xs={12}>
            <Typography variant="subtitle2" color="text.secondary">
              Extracted Text
            </Typography>
            <Paper 
              variant="outlined" 
              sx={{ 
                p: 2, 
                mt: 1, 
                maxHeight: '300px', 
                overflow: 'auto',
                backgroundColor: '#f5f5f5'
              }}
            >
              <Typography variant="body2" component="pre" sx={{ whiteSpace: 'pre-wrap', fontFamily: 'monospace' }}>
                {receipt.rawText}
              </Typography>
            </Paper>
          </Grid>
        )}
        
        {/* Display structured data if available */}
        <Grid item xs={12}>
          <Typography variant="subtitle2" color="text.secondary" sx={{ mt: 2 }}>
            Structured Data
          </Typography>
          <Paper 
            variant="outlined" 
            sx={{ 
              p: 2, 
              mt: 1,
              backgroundColor: '#f8f9fa'
            }}
          >
            <Grid container spacing={2}>
              {receipt.title && (
                <Grid item xs={12} sm={6}>
                  <Typography variant="body2" color="text.secondary">Title:</Typography>
                  <Typography variant="body1">{receipt.title}</Typography>
                </Grid>
              )}
              
              {receipt.amount && (
                <Grid item xs={12} sm={6}>
                  <Typography variant="body2" color="text.secondary">Amount:</Typography>
                  <Typography variant="body1">
                    ${typeof receipt.amount === 'number' ? receipt.amount.toFixed(2) : receipt.amount}
                  </Typography>
                </Grid>
              )}
              
              {receipt.date && (
                <Grid item xs={12} sm={6}>
                  <Typography variant="body2" color="text.secondary">Date:</Typography>
                  <Typography variant="body1">{receipt.date}</Typography>
                </Grid>
              )}
              
              {receipt.vendor && (
                <Grid item xs={12} sm={6}>
                  <Typography variant="body2" color="text.secondary">Vendor:</Typography>
                  <Typography variant="body1">{receipt.vendor}</Typography>
                </Grid>
              )}
              
              {receipt.category && (
                <Grid item xs={12} sm={6}>
                  <Typography variant="body2" color="text.secondary">Category:</Typography>
                  <Typography variant="body1">{receipt.category}</Typography>
                </Grid>
              )}
              
              {!receipt.title && !receipt.amount && !receipt.date && !receipt.vendor && !receipt.category && (
                <Grid item xs={12}>
                  <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
                    No structured data available for this receipt.
                  </Typography>
                </Grid>
              )}
            </Grid>
          </Paper>
        </Grid>
      </Grid>
    </Paper>
  );
};

export default ReceiptDetails;