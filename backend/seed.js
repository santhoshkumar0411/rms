const bcrypt = require('bcryptjs');
const mysql = require('mysql2/promise');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

async function seed() {
    const db = await mysql.createConnection({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASS,
        database: process.env.DB_NAME
    });

    const hashedPassword = await bcrypt.hash('password123', 10);
    
    await db.execute('DELETE FROM users WHERE username = "admin"');
    await db.execute('INSERT INTO users (username, password) VALUES (?, ?)', ['admin', hashedPassword]);
    
    console.log("✅ Admin user created with password: password123");
    process.exit();
}

seed();
