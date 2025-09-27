// AWS Lambda function for processing receipts with Textract
const AWS = require('aws-sdk');

// Initialize AWS services
const s3 = new AWS.S3();
const textract = new AWS.Textract();
const dynamodb = new AWS.DynamoDB.DocumentClient();

/**
 * Lambda function handler triggered by S3 upload events
 * Processes receipt images using AWS Textract and stores extracted data
 */
exports.handler = async (event) => {
  console.log('Processing event:', JSON.stringify(event, null, 2));
  
  try {
    // Get the S3 bucket and key from the event
    const bucket = event.Records[0].s3.bucket.name;
    const key = decodeURIComponent(event.Records[0].s3.object.key.replace(/\+/g, ' '));
    
    console.log(`Processing receipt from ${bucket}/${key}`);
    
    // Extract user ID from the key (assuming format: receipts/USER_ID/filename)
    const keyParts = key.split('/');
    if (keyParts.length < 3) {
      throw new Error('Invalid file path format. Expected: receipts/USER_ID/filename');
    }
    
    const userId = keyParts[1];
    const receiptId = `receipt-${Date.now()}`;
    
    // Get the image from S3
    const s3Object = await s3.getObject({
      Bucket: bucket,
      Key: key
    }).promise();
    
    // Determine file type and process accordingly
    const fileExtension = key.split('.').pop().toLowerCase();
    let textractResult;
    
    if (['jpg', 'jpeg', 'png'].includes(fileExtension)) {
      // Process image with Textract
      textractResult = await processImageWithTextract(s3Object.Body);
    } else if (fileExtension === 'pdf') {
      // Process PDF with Textract
      textractResult = await processPdfWithTextract(bucket, key);
    } else {
      throw new Error(`Unsupported file type: ${fileExtension}`);
    }
    
    // Extract structured data from Textract results
    const extractedData = extractDataFromTextractResult(textractResult);
    
    // Add metadata
    extractedData.userId = userId;
    extractedData.receiptId = receiptId;
    extractedData.s3Key = key;
    extractedData.processedAt = new Date().toISOString();
    
    // Store the extracted data in DynamoDB
    await storeDataInDynamoDB(extractedData);
    
    // Return the processed data
    return {
      statusCode: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Credentials': true
      },
      body: JSON.stringify({
        message: 'Receipt processed successfully',
        data: extractedData
      })
    };
  } catch (error) {
    console.error('Error processing receipt:', error);
    
    return {
      statusCode: 500,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Credentials': true
      },
      body: JSON.stringify({
        message: 'Error processing receipt',
        error: error.message
      })
    };
  }
};

/**
 * Process an image with AWS Textract
 * @param {Buffer} imageBytes - The image bytes
 * @returns {Object} - Textract analysis results
 */
async function processImageWithTextract(imageBytes) {
  // Use Textract to analyze the document
  const params = {
    Document: {
      Bytes: imageBytes
    },
    FeatureTypes: ['FORMS', 'TABLES']
  };
  
  const result = await textract.analyzeDocument(params).promise();
  return result;
}

/**
 * Process a PDF with AWS Textract
 * @param {string} bucket - S3 bucket name
 * @param {string} key - S3 object key
 * @returns {Object} - Textract analysis results
 */
async function processPdfWithTextract(bucket, key) {
  // For PDFs, we need to use the S3 object location instead of bytes
  const params = {
    Document: {
      S3Object: {
        Bucket: bucket,
        Name: key
      }
    },
    FeatureTypes: ['FORMS', 'TABLES']
  };
  
  const result = await textract.analyzeDocument(params).promise();
  return result;
}

/**
 * Extract structured data from Textract results
 * @param {Object} textractResult - The result from Textract analysis
 * @returns {Object} - Extracted structured data
 */
function extractDataFromTextractResult(textractResult) {
  // Initialize extracted data object
  const extractedData = {
    title: '',
    amount: '',
    date: '',
    vendor: '',
    category: '',
    items: [],
    rawText: []
  };
  
  // Extract key-value pairs from form fields
  const keyValueMap = {};
  
  // Process all blocks from Textract result
  if (textractResult && textractResult.Blocks) {
    // First, collect all raw text
    textractResult.Blocks.forEach(block => {
      if (block.BlockType === 'LINE') {
        extractedData.rawText.push(block.Text);
      }
    });
    
    // Process key-value pairs
    textractResult.Blocks.forEach(block => {
      if (block.BlockType === 'KEY_VALUE_SET' && block.EntityTypes && block.EntityTypes.includes('KEY')) {
        // This is a key in a key-value pair
        const key = getTextFromBlock(block, textractResult.Blocks);
        const valueBlock = getValueBlock(block, textractResult.Blocks);
        if (valueBlock) {
          const value = getTextFromBlock(valueBlock, textractResult.Blocks);
          keyValueMap[key.toLowerCase()] = value;
        }
      }
    });
    
    // Try to identify common receipt fields
    extractedData.title = findReceiptTitle(extractedData.rawText);
    extractedData.amount = findTotalAmount(keyValueMap, extractedData.rawText);
    extractedData.date = findDate(keyValueMap, extractedData.rawText);
    extractedData.vendor = findVendor(keyValueMap, extractedData.rawText);
    extractedData.category = determineCategory(extractedData.vendor, extractedData.rawText);
    extractedData.items = extractLineItems(textractResult.Blocks);
  }
  
  return extractedData;
}

/**
 * Get text from a Textract block using its relationships
 * @param {Object} block - Textract block
 * @param {Array} allBlocks - All blocks from Textract result
 * @returns {string} - Extracted text
 */
function getTextFromBlock(block, allBlocks) {
  let text = '';
  
  if (block.Relationships) {
    block.Relationships.forEach(relationship => {
      if (relationship.Type === 'CHILD' || relationship.Type === 'VALUE') {
        relationship.Ids.forEach(id => {
          const childBlock = allBlocks.find(b => b.Id === id);
          if (childBlock && childBlock.Text) {
            text += childBlock.Text + ' ';
          }
        });
      }
    });
  }
  
  return text.trim();
}

/**
 * Get the value block for a key block
 * @param {Object} keyBlock - Textract key block
 * @param {Array} allBlocks - All blocks from Textract result
 * @returns {Object} - Value block
 */
function getValueBlock(keyBlock, allBlocks) {
  if (!keyBlock.Relationships) {
    return null;
  }
  
  // Find the VALUE relationship
  const valueRelationship = keyBlock.Relationships.find(rel => rel.Type === 'VALUE');
  if (!valueRelationship || !valueRelationship.Ids || valueRelationship.Ids.length === 0) {
    return null;
  }
  
  // Get the first value block
  const valueBlockId = valueRelationship.Ids[0];
  return allBlocks.find(b => b.Id === valueBlockId);
}

/**
 * Find the receipt title from raw text
 * @param {Array} rawText - Array of text lines from the receipt
 * @returns {string} - Extracted title
 */
function findReceiptTitle(rawText) {
  // Simple heuristic: use the first non-empty line as the title
  // In a real implementation, you would use more sophisticated logic
  for (const line of rawText) {
    if (line && line.trim().length > 0) {
      return line.trim();
    }
  }
  return '';
}

/**
 * Find the total amount from key-value pairs or raw text
 * @param {Object} keyValueMap - Map of key-value pairs
 * @param {Array} rawText - Array of text lines
 * @returns {string} - Extracted amount
 */
function findTotalAmount(keyValueMap, rawText) {
  // Check common keys for total amount
  const totalKeys = ['total', 'amount', 'total amount', 'grand total', 'balance due', 'amount due'];
  
  // First check key-value pairs
  for (const key of totalKeys) {
    if (keyValueMap[key]) {
      // Clean up the amount (remove currency symbols, etc.)
      const amount = keyValueMap[key].replace(/[^0-9.]/g, '');
      if (amount) return amount;
    }
  }
  
  // If not found in key-value pairs, try to find in raw text
  const totalRegex = /(?:total|amount|due)[:\s]*[$€£]?\s*(\d+\.\d{2})/i;
  
  for (const line of rawText) {
    const match = line.match(totalRegex);
    if (match && match[1]) {
      return match[1];
    }
  }
  
  return '';
}

/**
 * Find the date from key-value pairs or raw text
 * @param {Object} keyValueMap - Map of key-value pairs
 * @param {Array} rawText - Array of text lines
 * @returns {string} - Extracted date
 */
function findDate(keyValueMap, rawText) {
  // Check common keys for date
  const dateKeys = ['date', 'invoice date', 'receipt date', 'transaction date'];
  
  // First check key-value pairs
  for (const key of dateKeys) {
    if (keyValueMap[key]) {
      return keyValueMap[key];
    }
  }
  
  // If not found in key-value pairs, try to find in raw text
  // This regex looks for common date formats
  const dateRegex = /(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})|(\d{2,4}[\/\-]\d{1,2}[\/\-]\d{1,2})/;
  
  for (const line of rawText) {
    const match = line.match(dateRegex);
    if (match && (match[1] || match[2])) {
      return match[1] || match[2];
    }
  }
  
  // If no date found, return current date
  return new Date().toISOString().split('T')[0];
}

/**
 * Find the vendor name from key-value pairs or raw text
 * @param {Object} keyValueMap - Map of key-value pairs
 * @param {Array} rawText - Array of text lines
 * @returns {string} - Extracted vendor name
 */
function findVendor(keyValueMap, rawText) {
  // Check common keys for vendor
  const vendorKeys = ['vendor', 'merchant', 'store', 'business', 'company'];
  
  // First check key-value pairs
  for (const key of vendorKeys) {
    if (keyValueMap[key]) {
      return keyValueMap[key];
    }
  }
  
  // If not found in key-value pairs, use the first line as vendor
  // In a real implementation, you would use more sophisticated logic
  if (rawText.length > 0) {
    return rawText[0];
  }
  
  return '';
}

/**
 * Determine the expense category based on vendor and receipt content
 * @param {string} vendor - Vendor name
 * @param {Array} rawText - Array of text lines
 * @returns {string} - Determined category
 */
function determineCategory(vendor, rawText) {
  // This is a simplified implementation
  // In a real application, you would use more sophisticated categorization logic
  const vendorLower = vendor.toLowerCase();
  const fullText = rawText.join(' ').toLowerCase();
  
  // Check for food-related keywords
  if (
    vendorLower.includes('restaurant') ||
    vendorLower.includes('cafe') ||
    vendorLower.includes('diner') ||
    fullText.includes('food') ||
    fullText.includes('meal') ||
    fullText.includes('lunch') ||
    fullText.includes('dinner')
  ) {
    return 'Food & Dining';
  }
  
  // Check for transportation-related keywords
  if (
    vendorLower.includes('taxi') ||
    vendorLower.includes('uber') ||
    vendorLower.includes('lyft') ||
    vendorLower.includes('transport') ||
    fullText.includes('fare') ||
    fullText.includes('ride') ||
    fullText.includes('travel')
  ) {
    return 'Transportation';
  }
  
  // Check for accommodation-related keywords
  if (
    vendorLower.includes('hotel') ||
    vendorLower.includes('inn') ||
    vendorLower.includes('motel') ||
    vendorLower.includes('airbnb') ||
    fullText.includes('accommodation') ||
    fullText.includes('lodging') ||
    fullText.includes('stay')
  ) {
    return 'Accommodation';
  }
  
  // Check for office supplies
  if (
    vendorLower.includes('office') ||
    vendorLower.includes('staples') ||
    fullText.includes('supplies') ||
    fullText.includes('paper') ||
    fullText.includes('ink') ||
    fullText.includes('toner')
  ) {
    return 'Office Supplies';
  }
  
  // Default category
  return 'Other';
}

/**
 * Extract line items from Textract blocks
 * @param {Array} blocks - Textract blocks
 * @returns {Array} - Extracted line items
 */
function extractLineItems(blocks) {
  const items = [];
  
  // This is a simplified implementation
  // In a real application, you would use more sophisticated logic to identify and extract line items
  // Look for tables in the document
  const tableBlocks = blocks.filter(block => block.BlockType === 'TABLE');
  
  for (const tableBlock of tableBlocks) {
    if (!tableBlock.Relationships) continue;
    
    // Get all cells in this table
    const cellIds = tableBlock.Relationships
      .filter(rel => rel.Type === 'CHILD')
      .flatMap(rel => rel.Ids);
    
    const cells = cellIds.map(id => blocks.find(b => b.Id === id))
      .filter(cell => cell && cell.BlockType === 'CELL');
    
    // Group cells by row
    const rows = {};
    for (const cell of cells) {
      const rowIndex = cell.RowIndex;
      if (!rows[rowIndex]) {
        rows[rowIndex] = [];
      }
      rows[rowIndex].push(cell);
    }
    
    // Sort rows by index
    const sortedRowIndices = Object.keys(rows).map(Number).sort((a, b) => a - b);
    
    // Skip header row (index 1)
    for (let i = 2; i < sortedRowIndices.length; i++) {
      const rowIndex = sortedRowIndices[i];
      const row = rows[rowIndex].sort((a, b) => a.ColumnIndex - b.ColumnIndex);
      
      // Extract text from each cell
      const rowData = row.map(cell => getTextFromBlock(cell, blocks));
      
      // Create item object (assuming columns are: description, quantity, price)
      if (rowData.length >= 2) {
        items.push({
          description: rowData[0] || '',
          price: rowData[rowData.length - 1] || ''
        });
      }
    }
  }
  
  return items;
}

/**
 * Store the extracted data in DynamoDB
 * @param {Object} data - Extracted data to store
 * @returns {Promise} - DynamoDB put operation promise
 */
async function storeDataInDynamoDB(data) {
  const params = {
    TableName: 'ExpenseTracker-Receipts',
    Item: {
      userId: data.userId,
      receiptId: data.receiptId,
      title: data.title,
      amount: data.amount,
      date: data.date,
      vendor: data.vendor,
      category: data.category,
      items: data.items,
      s3Key: data.s3Key,
      processedAt: data.processedAt,
      rawText: data.rawText
    }
  };
  
  return dynamodb.put(params).promise();
}