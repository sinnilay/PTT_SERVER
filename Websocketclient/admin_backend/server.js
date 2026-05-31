const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');
const jwt = require('jsonwebtoken');

const app = express();
const port = 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Database connection pool
// Note: You may need to update the password to match your local MySQL configuration
const pool = mysql.createPool({
    host: 'localhost',
    user: 'root', // Adjust to your DB user
    password: 'nilay@8318', // Adjust to your DB password
    database: 'pttusers',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

const JWT_SECRET = 'your-super-secret-jwt-key';

// Login API
app.post('/api/login', async (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({ error: 'Username and password are required' });
    }

    try {
        // We use backticks because 'admin user' has a space
        const [rows] = await pool.execute('SELECT * FROM `admin user` WHERE username = ?', [username]);
        
        if (rows.length === 0) {
            return res.status(401).json({ error: 'Invalid username or password' });
        }

        const user = rows[0];

        // Basic plain text password comparison. 
        // For production, use bcrypt.compare(password, user.password)
        if (user.password !== password) {
            return res.status(401).json({ error: 'Invalid username or password' });
        }

        // Generate JWT token
        const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: '8h' });

        res.json({
            message: 'Login successful',
            token,
            user: { username: user.username }
        });

    } catch (error) {
        console.error('Database error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Start Server
app.listen(port, () => {
    console.log(`Admin backend listening at http://localhost:${port}`);
});
