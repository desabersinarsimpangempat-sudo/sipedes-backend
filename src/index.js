const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const desaRoutes = require('./routes/desaRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

app.use('/api', desaRoutes);

app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
    console.log(`📁 Upload folder: ${path.join(__dirname, '../uploads')}`);
});