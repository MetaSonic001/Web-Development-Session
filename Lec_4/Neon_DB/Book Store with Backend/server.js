// Import required modules
const express = require('express');
const { Pool } = require('pg');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const path = require('path');

// Initialize Express app
const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Database connection
const pool = new Pool({
    connectionString: 'postgresql://neondb_owner:npg_P5TbAwBxyG9Q@ep-odd-tooth-a54ylvr3-pooler.us-east-2.aws.neon.tech/neondb?sslmode=require'
});

// Test database connection
pool.connect((err, client, done) => {
    if (err) {
        console.error('Error connecting to database:', err);
    } else {
        console.log('Connected to database successfully');
        // Create tables if they don't exist
        initDatabase();
        done();
    }
});

// Initialize database tables
async function initDatabase() {
    try {
        // Create users table
        await pool.query(`
            CREATE TABLE IF NOT EXISTS users (
                id SERIAL PRIMARY KEY,
                name VARCHAR(100) NOT NULL,
                email VARCHAR(100) UNIQUE NOT NULL,
                password VARCHAR(255) NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
        
        // Create books table
        await pool.query(`
            CREATE TABLE IF NOT EXISTS books (
                id SERIAL PRIMARY KEY,
                title VARCHAR(255) NOT NULL,
                author VARCHAR(100) NOT NULL,
                price DECIMAL(10, 2) NOT NULL,
                cover VARCHAR(255) NOT NULL,
                category VARCHAR(50) NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
        
        // Create orders table
        await pool.query(`
            CREATE TABLE IF NOT EXISTS orders (
                id SERIAL PRIMARY KEY,
                user_id INTEGER REFERENCES users(id),
                total_amount DECIMAL(10, 2) NOT NULL,
                status VARCHAR(20) DEFAULT 'pending',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
        
        // Create order_items table
        await pool.query(`
            CREATE TABLE IF NOT EXISTS order_items (
                id SERIAL PRIMARY KEY,
                order_id INTEGER REFERENCES orders(id),
                book_id INTEGER REFERENCES books(id),
                quantity INTEGER NOT NULL,
                price DECIMAL(10, 2) NOT NULL
            )
        `);
        
        // Insert sample books if none exist
        const booksCount = await pool.query('SELECT COUNT(*) FROM books');
        if (booksCount.rows[0].count === '0') {
            await insertSampleBooks();
        }
    } catch (error) {
        console.error('Error initializing database:', error);
    }
}

// Insert sample books
async function insertSampleBooks() {
    const sampleBooks = [
        {
            title: 'The Great Gatsby',
            author: 'F. Scott Fitzgerald',
            price: 12.99,
            cover: 'https://source.unsplash.com/random/300x400/?book,classic',
            category: 'fiction'
        },
        {
            title: 'To Kill a Mockingbird',
            author: 'Harper Lee',
            price: 14.95,
            cover: 'https://source.unsplash.com/random/300x400/?book,novel',
            category: 'fiction'
        },
        {
            title: 'A Brief History of Time',
            author: 'Stephen Hawking',
            price: 18.50,
            cover: 'https://source.unsplash.com/random/300x400/?book,science',
            category: 'science'
        },
        {
            title: 'Becoming',
            author: 'Michelle Obama',
            price: 24.99,
            cover: 'https://source.unsplash.com/random/300x400/?book,biography',
            category: 'biography'
        },
        {
            title: 'Thinking, Fast and Slow',
            author: 'Daniel Kahneman',
            price: 16.75,
            cover: 'https://source.unsplash.com/random/300x400/?book,psychology',
            category: 'non-fiction'
        },
        {
            title: '1984',
            author: 'George Orwell',
            price: 11.99,
            cover: 'https://source.unsplash.com/random/300x400/?book,dystopian',
            category: 'fiction'
        },
        {
            title: 'The Selfish Gene',
            author: 'Richard Dawkins',
            price: 15.25,
            cover: 'https://source.unsplash.com/random/300x400/?book,biology',
            category: 'science'
        },
        {
            title: 'Educated',
            author: 'Tara Westover',
            price: 13.99,
            cover: 'https://source.unsplash.com/random/300x400/?book,memoir',
            category: 'biography'
        }
    ];
    
    for (const book of sampleBooks) {
        await pool.query(
            'INSERT INTO books (title, author, price, cover, category) VALUES ($1, $2, $3, $4, $5)',
            [book.title, book.author, book.price, book.cover, book.category]
        );
    }
    
    console.log('Sample books inserted successfully');
}

// JWT secret
const JWT_SECRET = 'your_jwt_secret_key'; // In production, use environment variables

// Helper function to generate JWT token
function generateToken(user) {
    return jwt.sign(
        { id: user.id, email: user.email },
        JWT_SECRET,
        { expiresIn: '24h' }
    );
}

// Middleware to authenticate token
function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    
    if (!token) {
        return res.status(401).json({ message: 'Authentication token required' });
    }
    
    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({ message: 'Invalid or expired token' });
        }
        
        req.user = user;
        next();
    });
}

// API Endpoints

// Get all books
app.get('/api/books', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM books ORDER BY id');
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching books:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Get single book
app.get('/api/books/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query('SELECT * FROM books WHERE id = $1', [id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Book not found' });
        }
        
        res.json(result.rows[0]);
    } catch (error) {
        console.error('Error fetching book:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// User registration
app.post('/api/signup', async (req, res) => {
    try {
        const { name, email, password } = req.body;
        
        // Validate input
        if (!name || !email || !password) {
            return res.status(400).json({ message: 'All fields are required' });
        }
        
        // Check if email already exists
        const existingUser = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
        if (existingUser.rows.length > 0) {
            return res.status(400).json({ message: 'Email already in use' });
        }
        
        // Hash password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);
        
        // Insert user into database
        const result = await pool.query(
            'INSERT INTO users (name, email, password) VALUES ($1, $2, $3) RETURNING id, name, email',
            [name, email, hashedPassword]
        );
        
        const user = result.rows[0];
        
        // Generate token
        const token = generateToken(user);
        
        res.status(201).json({
            id: user.id,
            name: user.name,
            email: user.email,
            token
        });
    } catch (error) {
        console.error('Error during signup:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// User login
app.post('/api/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        
        // Validate input
        if (!email || !password) {
            return res.status(400).json({ message: 'All fields are required' });
        }
        
        // Check if user exists
        const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
        if (result.rows.length === 0) {
            return res.status(400).json({ message: 'Invalid email or password' });
        }
        
        const user = result.rows[0];
        
        // Compare passwords
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: 'Invalid email or password' });
        }
        
        // Generate token
        const token = generateToken(user);
        
        res.json({
            id: user.id,
            name: user.name,
            email: user.email,
            token
        });
    } catch (error) {
        console.error('Error during login:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Create order
app.post('/api/orders', authenticateToken, async (req, res) => {
    try {
        const { items, total } = req.body;
        const userId = req.user.id;
        
        // Begin transaction
        const client = await pool.connect();
        try {
            await client.query('BEGIN');
            
            // Create order
            const orderResult = await client.query(
                'INSERT INTO orders (user_id, total_amount) VALUES ($1, $2) RETURNING id',
                [userId, total]
            );
            
            const orderId = orderResult.rows[0].id;
            
            // Insert order items
            for (const item of items) {
                await client.query(
                    'INSERT INTO order_items (order_id, book_id, quantity, price) VALUES ($1, $2, $3, $4)',
                    [orderId, item.id, item.quantity, item.price]
                );
            }
            
            await client.query('COMMIT');
            
            res.status(201).json({
                id: orderId,
                message: 'Order created successfully'
            });
        } catch (error) {
            await client.query('ROLLBACK');
            throw error;
        } finally {
            client.release();
        }
    } catch (error) {
        console.error('Error creating order:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Get user orders
app.get('/api/orders', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        
        const result = await pool.query(
            'SELECT * FROM orders WHERE user_id = $1 ORDER BY created_at DESC',
            [userId]
        );
        
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching orders:', error);
        res.status(500).json({ message: 'Server error' });
    }
});
