const express = require('express');
const router = express.Router();
const desaController = require('../controllers/desaController');
const { handleUpload } = require('../middleware/upload');
const path = require('path');

const db = require('../config/db');

// ================= DATA DESA =================
router.get('/data-desa', desaController.getDataDesa);
router.post('/data-desa', desaController.saveDataDesa);

// ================= UPLOAD =================
router.post('/upload', handleUpload, desaController.uploadFile);
router.use('/uploads', express.static(path.join(__dirname, '../../uploads')));

// ================= PERANGKAT DESA =================

// GET semua perangkat desa
router.get('/perangkat-desa', (req, res) => {

    const query = 'SELECT * FROM perangkat_desa ORDER BY created_date DESC';

    db.query(query, (err, results) => {

        if (err) {
            console.error(err);
            return res.status(500).json({
                error: err.message
            });
        }

        res.json(results);
    });
});

module.exports = router;