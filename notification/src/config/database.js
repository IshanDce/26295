





const { Pool } = require('pg');
require('dotenv').config();



const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'campus_notifications',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  max: parseInt(process.env.DB_POOL_MAX) || 20,        
  min: parseInt(process.env.DB_POOL_MIN) || 5,         
  idleTimeoutMillis: 30000,                             
  connectionTimeoutMillis: 5000,                        
});


pool.on('error', (err) => {
  console.error('Unexpected error on idle client', err);
  process.exit(-1);
});

pool.on('connect', () => {
  console.log(' Database connection established');
});






const query = async (text, params = []) => {
  const start = Date.now();
  try {
    const result = await pool.query(text, params);
    const duration = Date.now() - start;
    
    
    if (duration > 1000) {
      console.warn(`  Slow query detected (${duration}ms): ${text.substring(0, 100)}...`);
    }
    
    return result;
  } catch (error) {
    console.error(' Database query error:', {
      query: text.substring(0, 200),
      params: params.length > 0 ? 'present' : 'none',
      error: error.message,
    });
    throw error;
  }
};





const testConnection = async () => {
  try {
    const result = await query('SELECT NOW()');
    console.log(' Database connection successful');
    return true;
  } catch (error) {
    console.error(' Database connection failed:', error.message);
    return false;
  }
};





const closeConnection = async () => {
  try {
    await pool.end();
    console.log(' Database connection closed');
  } catch (error) {
    console.error(' Error closing database connection:', error.message);
  }
};

module.exports = {
  pool,
  query,
  testConnection,
  closeConnection,
};
