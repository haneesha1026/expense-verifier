const awsconfig = {
  Auth: {
    region: 'us-east-1',
    userPoolId: 'us-east-1_w53ko7YzI',
    userPoolWebClientId: '235970fer15edqef0lp9rr6cdu',
    identityPoolId: 'us-east-1:6d8dc632-e297-468a-a968-c6280cf74525', // <-- NEW!
    mandatorySignIn: true
  }, // ✅ <-- this comma was missing

  Storage: {
    AWSS3: {
      bucket: 'cloudverse123456',
      region: 'us-east-1',
      level: 'private'
    }
  },

  API: {
    endpoints: [
      {
        name: "ExpenseAPI",
        endpoint: "https://eevkuylt8e.execute-api.us-east-1.amazonaws.com/dev",
        region: "us-east-1"
      }
    ]
  }
};

export default awsconfig;
