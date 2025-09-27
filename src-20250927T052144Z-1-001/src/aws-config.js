// AWS Configuration for the Expense Tracker application

import { Amplify } from 'aws-amplify';

// Replace these values with your actual AWS resource IDs after deployment
const awsConfig = {
  // AWS Region
  region: 'us-east-1', // Change to your preferred region
  
  // Cognito User Pool configuration
  Auth: {
    // Amazon Cognito User Pool ID
    userPoolId: 'us-east-1_w53ko7YzI', // Replace with your User Pool ID
    // Amazon Cognito Web Client ID
    userPoolWebClientId: '235970fer15edqef0lp9rr6cdu', // Replace with your App Client ID
    // Optional: OAUTH configuration
    oauth: {
      domain: 'your-domain.auth.us-east-1.amazoncognito.com', // Replace with your Cognito domain
      scope: ['email', 'profile', 'openid'],
      redirectSignIn: 'http://localhost:3000/', // Replace with your app's URL
      redirectSignOut: 'http://localhost:3000/', // Replace with your app's URL
      responseType: 'code'
    }
  },
  
  // Storage configuration for S3
  Storage: {
    AWSS3: {
      bucket: 'cloudverse123456', // Replace with your S3 bucket name
      region: 'us-east-1', // Change to your preferred region
    }
  },
  
  // API Gateway configuration
  API: {
    endpoints: [
      {
        name: 'expensehoneytracker-API',
        endpoint: 'https://oeq2ptwqn5.execute-api.us-east-1.amazonaws.com/default/expensehoneytracker', // Replace with your API Gateway URL
        region: 'us-east-1' // Change to your preferred region
      }
    ]
  }
};

// Configure Amplify with the settings
Amplify.configure(awsConfig);

export default awsConfig;