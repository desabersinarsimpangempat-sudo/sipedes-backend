const express = require('express');
const router = express.Router();

// TEST ROUTE
router.get('/tes', (req, res) => {
    res.send('Route aktif');
});

// TEST perangkat desa
router.get('/perangkat-desa', (req, res) => {
    res.json([
        {
            id: 1,
            nama_lengkap: 'Aulia'
        }
    ]);
});

module.exports = router;