const { pool } = require('../config/database');

const getDataDesa = async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM data_desa ORDER BY id DESC LIMIT 1');
        if (rows.length === 0) {
            return res.status(404).json({ error: 'Data desa tidak ditemukan' });
        }
        res.json(rows[0]);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Gagal mengambil data desa' });
    }
};

const saveDataDesa = async (req, res) => {
    const { nama_desa, kecamatan, kabupaten, kode_pos, logo_desa, peta_lokasi, latitude, longitude } = req.body;

    try {
        const [existing] = await pool.query('SELECT id FROM data_desa LIMIT 1');
        
        if (existing.length > 0) {
            await pool.query(
                `UPDATE data_desa SET 
                    nama_desa = COALESCE(?, nama_desa),
                    kecamatan = COALESCE(?, kecamatan),
                    kabupaten = COALESCE(?, kabupaten),
                    kode_pos = COALESCE(?, kode_pos),
                    logo_desa = COALESCE(?, logo_desa),
                    peta_lokasi = COALESCE(?, peta_lokasi),
                    latitude = COALESCE(?, latitude),
                    longitude = COALESCE(?, longitude)
                WHERE id = ?`,
                [nama_desa, kecamatan, kabupaten, kode_pos, logo_desa, peta_lokasi, latitude, longitude, existing[0].id]
            );
            res.json({ message: 'Data berhasil diupdate' });
        } else {
            await pool.query(
                `INSERT INTO data_desa (nama_desa, kecamatan, kabupaten, kode_pos, logo_desa, peta_lokasi, latitude, longitude) 
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                [nama_desa, kecamatan, kabupaten, kode_pos, logo_desa || '', peta_lokasi || '', latitude || '-6.9175', longitude || '107.6191']
            );
            res.json({ message: 'Data berhasil disimpan' });
        }
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Gagal menyimpan data desa' });
    }
};

const uploadFile = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'Tidak ada file yang diupload' });
        }
        res.json({ file: req.file.filename });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Gagal upload file' });
    }
};

module.exports = { getDataDesa, saveDataDesa, uploadFile };