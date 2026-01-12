const path = require('path');
// This line is the most important fix for your error!
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const express = require('express');
const mysql = require('mysql2');
const bcrypt = require('bcryptjs');
const session = require('express-session');

const app = express();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
// Serve frontend from the sibling folder
app.use(express.static(path.join(__dirname, '../frontend')));

app.use(session({
    secret: process.env.SESSION_SECRET || 'dev_secret',
    resave: false,
    saveUninitialized: true
}));

// MySQL Connection
const db = mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME
});

db.connect(err => {
    if (err) {
        console.error('Database connection failed:', err.stack);
        return;
    }
    console.log('MySQL Connected as ID ' + db.threadId);
});

// --- API ENDPOINTS ---

// Login API
app.post('/api/login', (req, res) => {
    const { username, password } = req.body;

    const sql = 'SELECT * FROM users WHERE username = ?';
    db.query(sql, [username], async (err, results) => {
        if (err) {
            console.error(err);
            return res.status(500).send('Server error');
        }
        console.log('result', results)
        if (results.length === 0) {
            return res.status(401).send('Invalid credentials');
        }

        const user = results[0];

        const isMatch = await bcrypt.compare(password, user.password);
        console.log('isMatch', isMatch)
        if (!isMatch) {
            return res.status(401).send('Invalid credentials');
        }

        // Save session
        req.session.userId = user.id;

        res.status(200).json({ message: 'Login successful' });
    });
});

// Fetch Students
app.get('/api/students', (req, res) => {
    db.query('SELECT * FROM students', (err, results) => {
        if (err) return res.status(500).send(err);
        res.json(results);
    });
});

// Create Student
app.post('/api/students', (req, res) => {
    const { name, email, department, batch } = req.body;
    const sql = 'INSERT INTO students (name, email, department, batch) VALUES (?, ?, ?, ?)';
    db.query(sql, [name, email, department, batch], (err, result) => {
        if (err) return res.status(500).send(err);
        res.json({ id: result.insertId, ...req.body });
    });
});

// Delete Student
app.delete('/api/students/:id', (req, res) => {
    db.query('DELETE FROM students WHERE id = ?', [req.params.id], (err) => {
        if (err) return res.status(500).send(err);
        res.json({ message: 'Deleted' });
    });
});

// Update Student
app.put('/api/students/:id', (req, res) => {
    const { name, email, department, batch } = req.body;
    const sql = 'UPDATE students SET name=?, email=?, department=?, batch=? WHERE id=?';
    db.query(sql, [name, email, department, batch, req.params.id], (err) => {
        if (err) return res.status(500).send(err);
        res.json({ message: 'Updated' });
    });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));
