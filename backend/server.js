require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const { Pool } = require('pg');
const rateLimit = require('express-rate-limit');
const nodemailer = require('nodemailer');

const app = express();
const port = process.env.PORT || 3000;

// Rate Limiting
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // Limit each IP to 10 requests per `window` (here, per 15 minutes)
  message: { error: 'Too many requests from this IP, please try again after 15 minutes.' }
});

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use('/api/', apiLimiter); // Apply rate limiter to all API routes

// Nodemailer Transporter Configuration
const transporter = nodemailer.createTransport({
  service: 'gmail', // or another service like sendgrid
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// AWS RDS Database configuration (PostgreSQL)
// IMPORTANT: Use environment variables, do not hardcode credentials
const pool = new Pool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: process.env.DB_PORT || 5432,
  ssl: {
    rejectUnauthorized: false // Often required for secure RDS connections
  }
});

// Initialize database schema
const initDb = async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS contacts (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(100) NOT NULL,
        message TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('Database schema verified/created successfully.');
  } catch (err) {
    console.error('Error verifying database schema (Check your RDS credentials):', err.message);
  }
};

// Check DB connection on startup
pool.connect()
  .then(client => {
    client.query('SELECT NOW()')
      .then(res => {
        console.log(`✅ SUCCESS: Connected to AWS RDS PostgreSQL Database!`);
        console.log(`📊 DB Host: ${process.env.DB_HOST}`);
        console.log(`⏰ Server Time: ${res.rows[0].now}`);
        client.release();
        initDb();
      })
      .catch(err => {
        console.error('❌ ERROR executing test query on RDS DB:', err.message);
        client.release();
      });
  })
  .catch(err => {
    console.error('❌ FAILED to connect to AWS RDS PostgreSQL Database.');
    console.error('⚠️ Please check your IP in the AWS Security Group inbound rules!');
    console.error('Details:', err.message);
  });


// API Route: Handle Contact Form Submission
app.post('/api/contact', async (req, res) => {
  const { name, email, message } = req.body;

  // Validation
  if (!name || !email || !message) {
    return res.status(400).json({ error: 'All fields (name, email, message) are required.' });
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({ error: 'Invalid email format.' });
  }

  try {
    // Insert into AWS RDS contacts table
    const query = 'INSERT INTO contacts (name, email, message) VALUES ($1, $2, $3) RETURNING id';
    const values = [name, email, message];
    
    const result = await pool.query(query, values);
    
    // Send Email Notification
    if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
      try {
        await transporter.sendMail({
          from: process.env.EMAIL_USER,
          to: process.env.EMAIL_USER, // Send to yourself
          subject: `New Portfolio Contact from ${name}`,
          text: `You received a new message from your portfolio website.\n\nName: ${name}\nEmail: ${email}\n\nMessage:\n${message}`,
        });
        console.log(`Email notification sent for contact ID: ${result.rows[0].id}`);
      } catch (emailErr) {
        console.error('Failed to send email notification:', emailErr);
      }
    }

    res.status(201).json({ 
      success: true,
      message: 'Message stored in database successfully!',
      contactId: result.rows[0].id
    });
    
  } catch (error) {
    console.error('Database Insertion Error:', error);
    res.status(500).json({ error: 'Failed to send message due to a server/database error.' });
  }
});

// Start Server
app.listen(port, () => {
  console.log(`Express Backend running on http://localhost:${port}`);
});
