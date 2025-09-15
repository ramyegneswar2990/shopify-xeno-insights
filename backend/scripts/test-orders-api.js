const axios = require('axios');
 
// Replace with your actual JWT token from the frontend
const JWT_TOKEN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJjbWZrNWp4cXUwMDAyOXpsazFiOW92emF5IiwiZW1haWwiOiJyYW11QGdtYWlsLmNvbSIsInRlbmFudElkIjoiY21mazVqeHFrMDAwMDl6bGtidnJibTEwaSIsImlhdCI6MTc1NzkyNTg3MywiZXhwIjoxNzU4MDEyMjczLCJhdWQiOiJzaG9waWZ5LXhlbm8tdXNlcnMiLCJpc3MiOiJzaG9waWZ5LXhlbm8taW5zaWdodHMifQ.m2FL88oJ7Lh9YbKgol2O5Dl4qvvFbk2uX-uBy_rTZGA';

// Log the token for debugging
console.log('Using token:', JWT_TOKEN ? 'Token exists' : 'No token provided');

async function testOrdersApi() {
  try {
    const response = await axios.get('http://localhost:5000/api/orders', {
      headers: {
        'Authorization': `Bearer ${JWT_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    
    console.log('Orders API Response:');
    console.log(`Status: ${response.status}`);
    console.log('Data:', response.data);
  } catch (error) {
    console.error('Error testing orders API:');
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Data:', error.response.data);
    } else {
      console.error(error.message);
    }
  }
}

testOrdersApi();
