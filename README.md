# Receipt Data API

This is a FastAPI application that provides an endpoint to fetch receipt data directly from DynamoDB. It replaces the previous Lambda function implementation.

## Setup

1. Install the required dependencies:

```bash
pip install -r requirements.txt
```

2. Create a `.env` file based on the `.env.example` template and add your AWS credentials:

```bash
cp .env.example .env
```

Then edit the `.env` file with your actual AWS credentials.

## Running the API

Start the FastAPI application:

```bash
uvicorn app:app --reload --host 0.0.0.0 --port 8000
```

Or simply run:

```bash
python app.py
```

## API Endpoints

### GET /get-receipt

Retrieves receipt data from DynamoDB based on userId and receiptId.

**Query Parameters:**
- `userId`: The user ID associated with the receipt
- `receiptId`: The unique identifier for the receipt

**Example Request:**
```
GET /get-receipt?userId=user123&receiptId=receipt456
```

**Example Response:**
```json
{
  "userId": "user123",
  "receiptId": "receipt456",
  "title": "Grocery Store Receipt",
  "amount": "42.99",
  "date": "2023-05-15",
  "vendor": "Whole Foods",
  "category": "Food & Dining",
  "items": [...],
  "s3Key": "receipts/user123/1621034567-receipt.jpg",
  "processedAt": "2023-05-15T10:30:45Z"
}
```

### GET /

Health check endpoint.

**Example Response:**
```json
{
  "message": "Receipt API is running"
}
```

## Production Deployment

For production deployment, consider the following:

1. Use AWS IAM roles instead of hardcoded credentials
2. Restrict CORS to specific origins
3. Deploy behind API Gateway with proper authentication
4. Use a container service like ECS or a serverless platform like AWS App Runner
