const axios = require('axios');

const token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJNYXBDbGFpbXMiOnsiYXVkIjoiaHR0cDovLzIwLjI0NC41Ni4xNDQvZXZhbHVhdGlvbi1zZXJ2aWNlIiwiZW1haWwiOiJzaGFybWFpc2hhbjc0NDgxQGdtYWlsLmNvbSIsImV4cCI6MTc3Nzg3NDg3NiwiaWF0IjoxNzc3ODczOTc2LCJpc3MiOiJBZmZvcmQgTWVkaWNhbCBUZWNobm9sb2dpZXMgUHJpdmF0ZSBMaW1pdGVkIiwianRpIjoiYWYyYjhiMzctNjM3Ny00NWVhLTgzMGMtMDI4ZDg0MTQ4ZDIyIiwibG9jYWxlIjoiZW4tSU4iLCJuYW1lIjoiaXNoYW4gc2hhcm1hIiwic3ViIjoiYzgwZjI2MDYtYmQ0YS00ZWJmLThhNWYtMjA0MGI3ODY4ZDkxIn0sImVtYWlsIjoic2hhcm1haXNoYW43NDQ4MUBnbWFpbC5jb20iLCJuYW1lIjoiaXNoYW4gc2hhcm1hIiwicm9sbE5vIjoiMjYyOTUiLCJhY2Nlc3NDb2RlIjoidWtzZFdUIiwiY2xpZW50SUQiOiJjODBmMjYwNi1iZDRhLTRlYmYtOGE1Zi0yMDQwYjc4NjhkOTEiLCJjbGllbnRTZWNyZXQiOiJXcUJqSndHYVJDdmVzbWtUIn0.wn2nl8nLhlm2IBpdVcQf9jx1lA6ZKdy19yXv1t31Y54';

async function testApis() {
  const config = {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };

  try {
    const depotsRes = await axios.get('http://20.207.122.201/evaluation-service/depots', config);
    console.log(JSON.stringify(depotsRes.data, null, 2));
  } catch (error) {
    console.log(error.message);
  }

  try {
    const vehiclesRes = await axios.get('http://20.207.122.201/evaluation-service/vehicles', config);
    console.log(JSON.stringify(vehiclesRes.data, null, 2));
  } catch (error) {
    console.log(error.message);
  }
}

testApis();
