// AWS Lambda function for retrieving processed receipt data
const AWS = require('aws-sdk');
const dynamodb = new AWS.DynamoDB.DocumentClient();

/**
 * Lambda function handler for retrieving processed receipt data
 * This function is triggered by API Gateway when the frontend requests receipt data
 */
exports.handler = async (event) => {
  console.log('Processing event:', JSON.stringify(event, null, 2));
  
  try {
    // Get user ID from Cognito authorizer context
    const userId = event.requestContext.authorizer.claims.sub;
    
    // Get receipt ID from path parameters
    const receiptId = event.pathParameters?.receiptId;
    
    if (!receiptId) {
      // If no receipt ID is provided, return all receipts for the user
      return await getAllReceiptsForUser(userId);
    } else {
      // If receipt ID is provided, return that specific receipt
      return await getReceiptById(userId, receiptId);
    }
  } catch (error) {
    console.error('Error retrieving receipt data:', error);
    
    return {
      statusCode: 500,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Credentials': true
      },
      body: JSON.stringify({
        message: 'Error retrieving receipt data',
        error: error.message
      })
    };
  }
};

/**
 * Get all receipts for a specific user
 * @param {string} userId - The user ID
 * @returns {Object} - API Gateway response with receipts data
 */
async function getAllReceiptsForUser(userId) {
  const params = {
    TableName: 'ExpenseTracker-Receipts',
    KeyConditionExpression: 'userId = :userId',
    ExpressionAttributeValues: {
      ':userId': userId
    }
  };
  
  const result = await dynamodb.query(params).promise();
  
  return {
    statusCode: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Credentials': true
    },
    body: JSON.stringify({
      message: 'Receipts retrieved successfully',
      receipts: result.Items
    })
  };
}

/**
 * Get a specific receipt by ID
 * @param {string} userId - The user ID
 * @param {string} receiptId - The receipt ID
 * @returns {Object} - API Gateway response with receipt data
 */
async function getReceiptById(userId, receiptId) {
  const params = {
    TableName: 'ExpenseTracker-Receipts',
    Key: {
      userId: userId,
      receiptId: receiptId
    }
  };
  
  const result = await dynamodb.get(params).promise();
  
  if (!result.Item) {
    return {
      statusCode: 404,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Credentials': true
      },
      body: JSON.stringify({
        message: 'Receipt not found'
      })
    };
  }
  
  return {
    statusCode: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Credentials': true
    },
    body: JSON.stringify({
      message: 'Receipt retrieved successfully',
      receipt: result.Item
    })
  };
}