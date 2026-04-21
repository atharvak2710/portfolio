require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: process.env.DB_PORT || 5432,
  ssl: {
    rejectUnauthorized: false
  }
});

pool.connect()
  .then(() => {
    console.log('Test Connection to AWS RDS PostgreSQL Database successful!');
    process.exit(0);
  })
  .catch(err => {
    console.error('Test Connection error with RDS DB:', err.message);
    process.exit(1);
  });
