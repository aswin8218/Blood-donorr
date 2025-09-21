const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');

const app = express();
const port = 3000;

// Middleware
app.use(cors());
app.use(express.json());

// MySQL Database Connection Configuration
// IMPORTANT: Update these details to match your MySQL setup.
const dbConfig = {
    host: 'localhost',
    user: 'root',      // Your MySQL username, often 'root'
    password: '1234',      // Your MySQL password, often empty for local setup
    database: 'blood_donor_db'
};

let connection;

// Function to establish database connection
async function connectToDatabase() {
    try {
        connection = await mysql.createConnection(dbConfig);
        console.log('Successfully connected to the MySQL database.');
    } catch (error) {
        console.error('Error connecting to MySQL database:', error);
        // Exit the process with an error code if connection fails
        process.exit(1);
    }
}

// API Routes
const router = express.Router();

/**
 * GET /api/donors
 * Fetches all donors or searches for donors based on query parameters.
 * Query params: ?bloodGroup=...&city=...
 */
router.get('/donors', async (req, res) => {
    const { bloodGroup, city } = req.query;
    try {
        let sql = 'SELECT * FROM blood_donors';
        const params = [];
        
        if (bloodGroup || city) {
            sql += ' WHERE ';
            const conditions = [];
            if (bloodGroup) {
                conditions.push('blood_group = ?');
                params.push(bloodGroup);
            }
            if (city) {
                conditions.push('city LIKE ?');
                params.push(`%${city}%`);
            }
            sql += conditions.join(' AND ');
        }
        
        const [rows] = await connection.query(sql, params);
        res.json(rows);
    } catch (error) {
        console.error('Error fetching donors:', error);
        res.status(500).json({ message: 'Failed to fetch donors' });
    }
});

/**
 * POST /api/donors
 * Registers a new donor in the database.
 */
router.post('/donors', async (req, res) => {
    const { firstName, lastName, email, phoneNumber, bloodGroup, dateOfBirth, city } = req.body;

    // Basic validation
    if (!firstName || !phoneNumber || !bloodGroup || !dateOfBirth || !city) {
        return res.status(400).json({ message: 'Missing required fields' });
    }

    try {
        const sql = `
            INSERT INTO blood_donors (first_name, last_name, email, phone_number, blood_group, date_of_birth, city)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `;
        const values = [firstName, lastName, email, phoneNumber, bloodGroup, dateOfBirth, city];
        
        const [result] = await connection.query(sql, values);
        
        res.status(201).json({ 
            message: 'Donor registered successfully', 
            donorId: result.insertId 
        });
    } catch (error) {
        console.error('Error registering donor:', error);
        res.status(500).json({ message: 'Failed to register donor' });
    }
});

/**
 * DELETE /api/donors/:id
 * Deletes a specific donor by their ID.
 */
router.delete('/donors/:id', async (req, res) => {
    const { id } = req.params;
    try {
        const sql = 'DELETE FROM blood_donors WHERE donor_id = ?';
        const [result] = await connection.query(sql, [id]);

        if (result.affectedRows === 0) {
            // This happens if the donor ID doesn't exist
            return res.status(404).json({ message: 'Donor not found' });
        }

        res.json({ message: 'Donor deleted successfully' });
    } catch (error) {
        console.error(`Error deleting donor with ID ${id}:`, error);
        res.status(500).json({ message: 'Failed to delete donor' });
    }
});

// Use the router for all routes starting with /api
app.use('/api', router);

// Start the server and connect to the database
app.listen(port, async () => {
    await connectToDatabase();
    console.log(`Server running at http://localhost:${port}`);
});

