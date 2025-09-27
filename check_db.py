import boto3
import os

# Set fake credentials for local DynamoDB
os.environ['AWS_ACCESS_KEY_ID'] = 'fakeMyKeyId'
os.environ['AWS_SECRET_ACCESS_KEY'] = 'fakeSecretAccessKey'

# Connect to local DynamoDB
dynamodb = boto3.resource('dynamodb', region_name='us-east-1', endpoint_url='http://localhost:8000')
table = dynamodb.Table('ExpenseTracker')

try:
    # Scan the table to see what's in it
    response = table.scan(Limit=10)
    print('Items in database:')
    for item in response['Items']:
        print(f'userId: {item.get("userId")}, receiptId: {item.get("receiptId")}')
        
    print(f'\nTotal items found: {len(response["Items"])}')
    
    # Try to get the specific item that the API is looking for
    print('\nTrying to get specific item:')
    specific_response = table.get_item(
        Key={
            'userId': '6ec33394-8996-ca6b-94c3-57acb41044b4',
            'receiptId': '1753989767378-bill9'
        }
    )
    print(f'Specific item response: {specific_response}')
    
except Exception as e:
    print(f'Error: {e}')