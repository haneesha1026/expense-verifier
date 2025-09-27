import axios from 'axios';

// Define the base URL for the FastAPI backend
const API_BASE_URL = 'http://localhost:8000';

// Define the Receipt interface
interface Receipt {
  userId: string;
  receiptId: string;
  s3Uri?: string;
  rawText?: string;
  status?: string;
  timestamp?: string;
  [key: string]: any; // Allow for additional properties
}

// Service for interacting with the receipt processing API
const receiptService = {
  /**
   * Get receipt data by userId and receiptId
   * @param userId The user ID associated with the receipt
   * @param receiptId The unique identifier for the receipt
   * @returns Promise with the receipt data
   */
  getReceipt: async (userId: string, receiptId: string): Promise<Receipt> => {
    try {
      const response = await axios.get(`${API_BASE_URL}/get-receipt`, {
        params: { userId, receiptId }
      });
      return response.data;
    } catch (error) {
      console.error('Error fetching receipt:', error);
      throw error;
    }
  },

  /**
   * Check the health of the API
   * @returns Promise with the health status
   */
  checkHealth: async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/health`);
      return response.data;
    } catch (error) {
      console.error('Error checking API health:', error);
      throw error;
    }
  }
};

export default receiptService;