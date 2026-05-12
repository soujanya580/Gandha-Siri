const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));

// Database Setup
const db = new sqlite3.Database('./gandha_siri.db', (err) => {
    if (err) {
        console.error('Error opening database:', err.message);
    } else {
        console.log('Connected to SQLite database.');
    }
});

// Create Tables
db.serialize(() => {
    // Trees Table
    db.run(`CREATE TABLE IF NOT EXISTS trees (
        id TEXT PRIMARY KEY,
        girth TEXT,
        height TEXT,
        age TEXT,
        latitude TEXT,
        longitude TEXT,
        landmark TEXT,
        photo TEXT,
        status TEXT DEFAULT 'safe',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // Alerts Table
    db.run(`CREATE TABLE IF NOT EXISTS alerts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        type TEXT,
        message TEXT,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
        affected_trees TEXT
    )`);
});

// API Routes

// Get all trees
app.get('/api/trees', (req, res) => {
    db.all("SELECT * FROM trees ORDER BY created_at DESC", (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(rows);
    });
});

// Save tree
app.post('/api/trees', (req, res) => {
    console.log('🌳 POST /api/trees received:', req.body);
    
    const { id, girth, height, age, latitude, longitude, landmark, status } = req.body;
    
    db.run(`INSERT INTO trees (id, girth, height, age, latitude, longitude, landmark, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, girth, height, age, latitude, longitude, landmark, status || 'safe'],
        function(err) {
            if (err) {
                console.error('❌ Database error:', err.message);
                res.status(500).json({ error: err.message });
                return;
            }
            console.log('✅ Tree saved successfully:', { treeId: id, changes: this.changes });
            res.json({ message: 'Tree saved successfully', treeId: id });
        }
    );
});

// Update tree status
app.put('/api/trees/:id/status', (req, res) => {
    const { status } = req.body;
    const treeId = req.params.id;
    
    db.run("UPDATE trees SET status = ? WHERE id = ?", [status, treeId], function(err) {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json({ message: 'Tree status updated' });
    });
});

// Get all alerts
app.get('/api/alerts', (req, res) => {
    db.all("SELECT * FROM alerts ORDER BY timestamp DESC", (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(rows);
    });
});

// Save alert
app.post('/api/alerts', (req, res) => {
    const { type, message, affected_trees } = req.body;
    
    db.run(`INSERT INTO alerts (type, message, affected_trees)
            VALUES (?, ?, ?)`,
        [type, message, affected_trees],
        function(err) {
            if (err) {
                res.status(500).json({ error: err.message });
                return;
            }
            res.json({ message: 'Alert saved successfully', alertId: this.lastID });
        }
    );
});

// Get statistics
app.get('/api/stats', (req, res) => {
    const stats = {};
    
    db.get("SELECT COUNT(*) as total FROM trees", (err, row) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        stats.trees = row.total;
        
        db.get("SELECT COUNT(*) as total FROM trees WHERE status = 'safe'", (err, row) => {
            if (err) {
                res.status(500).json({ error: err.message });
                return;
            }
            stats.safe = row.total;
            
            db.get("SELECT COUNT(*) as total FROM alerts", (err, row) => {
                if (err) {
                    res.status(500).json({ error: err.message });
                    return;
                }
                stats.alerts = row.total;
                
                res.json(stats);
            });
        });
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`🌳 Gandha-Siri Server running on http://localhost:${PORT}`);
    console.log(`📊 Database: SQLite (gandha_siri.db)`);
});
