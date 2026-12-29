from fastapi import FastAPI, HTTPException, Request
import boto3
import os
import json
import decimal
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

# Helper class to convert Decimal to float for JSON serialization
class DecimalEncoder(json.JSONEncoder):
    def default(self, o):
        if isinstance(o, decimal.Decimal):
            return float(o) if o % 1 else int(o)
        return super(DecimalEncoder, self).default(o)

app = FastAPI()

# Add CORS middleware to allow cross-origin requests from the frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, replace with specific origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Use the standard AWS credential provider chain (IAM role, profile, or environment).
# Do not store AWS access keys in source code.
dynamodb = boto3.resource(
    'dynamodb',
    region_name=os.environ.get('AWS_REGION', 'us-east-1')
)

# Get the table name from environment variables
table_name = os.environ.get('DYNAMODB_TABLE_NAME', 'ExpenseTracker')
table = dynamodb.Table(table_name)

@app.get("/get-receipt")
async def get_receipt(userId: str, receiptId: str):
    """
    Endpoint to retrieve receipt data from DynamoDB based on userId and receiptId
    
    Args:
        userId: The user ID associated with the receipt
        receiptId: The unique identifier for the receipt
        
    Returns:
        The receipt item from DynamoDB or an appropriate error response
    """
    try:
        try:
            # Fetch only the requested item; avoid a full-table scan.
            response = table.get_item(
                Key={
                    'userId': userId,
                    'receiptId': receiptId
                }
            )
            
            # Check if the item was found
            if 'Item' not in response:
                return {"status": "not_found", "message": "Receipt not found"}
            
            # Convert DynamoDB Decimal types to float for JSON serialization
            item = response['Item']
            # Process Decimal types for JSON serialization
            item_json = json.loads(json.dumps(item, cls=DecimalEncoder))
            
            # Ensure rawText is properly formatted for frontend
            if 'rawText' in item_json:
                # Handle different possible formats of rawText
                if isinstance(item_json['rawText'], list):
                    # Join the array of text lines into a single string with line breaks
                    item_json['rawText'] = '\n'.join(item_json['rawText'])
                elif isinstance(item_json['rawText'], dict):
                    # If it's a dictionary, convert to a formatted string
                    item_json['rawText'] = json.dumps(item_json['rawText'], indent=2)
                # For string type, keep as is
                
                # Extract key information from rawText for frontend display
                try:
                    # Try to parse structured data from rawText if it contains JSON
                    if '{' in item_json['rawText'] and '}' in item_json['rawText']:
                        # Extract JSON part from the text if it exists
                        import re
                        json_match = re.search(r'\{.*\}', item_json['rawText'], re.DOTALL)
                        if json_match:
                            json_str = json_match.group(0)
                            parsed_data = json.loads(json_str)
                            # Update item with structured data
                            for key, value in parsed_data.items():
                                if key not in item_json or not item_json[key]:
                                    item_json[key] = value
                except Exception as parse_error:
                    # Continue with original rawText if parsing fails
                
            return item_json
            
        except Exception as e:
            if 'ResourceNotFoundException' in str(e):
                raise HTTPException(status_code=404, detail="Receipt not found")
            raise
                
    except HTTPException:
        raise
    except Exception:
        # Keep internal AWS/database details out of the API response.
        raise HTTPException(status_code=500, detail="Unable to retrieve receipt")

@app.get("/")
async def root():
    """
    Root endpoint for health checks
    """
    return {"message": "Receipt API is running"}

@app.get("/health")
async def health_check():
    """
    Health check endpoint that verifies DynamoDB connection
    """
    try:
        # Check if we can connect to DynamoDB
        table_name = os.environ.get('DYNAMODB_TABLE_NAME', 'ExpenseTracker')
        tables = list(dynamodb.tables.all())
        table_names = [t.name for t in tables]
        
        return {
            "status": "healthy",
            "aws_region": os.environ.get('AWS_REGION', 'us-east-1'),
            "dynamodb_connection": "success",
            "table_exists": table_name in table_names,
            "available_tables": table_names
        }
    except Exception:
        return {
            "status": "unhealthy",
            "message": "Database health check failed"
        }

# Run the application with uvicorn when executed directly
if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app:app", host="0.0.0.0", port=8000, reload=True)