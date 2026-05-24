const express = require("express");

const router = express.Router();

const db = require("../db");


// ==========================
// GET DATA DESA
// ==========================
router.get("/data-desa", (req, res) => {

  const sql = `
    SELECT * FROM data_desa
    LIMIT 1
  `;

  db.query(sql, (err, results) => {

    if (err) {
      return res.status(500).json({
        success: false,
        message: "Gagal mengambil data desa",
      });
    }

    if (results.length === 0) {
      return res.json({});
    }

    res.json(results[0]);
  });
});


// ==========================
// TAMBAH DATA DESA
// ==========================
router.post("/data-desa", (req, res) => {

  const {
    nama_desa,
    kecamatan,
    kabupaten,
    provinsi,
    kode_pos,
    logo_desa,
    peta_lokasi,
    latitude,
    longitude,
    alamat_kantor,
    telepon,
    email,
    website,
    kepala_desa,
    luas_wilayah,
    jumlah_penduduk,
  } = req.body;

  const sql = `
    INSERT INTO data_desa (
      nama_desa,
      kecamatan,
      kabupaten,
      provinsi,
      kode_pos,
      logo_desa,
      peta_lokasi,
      latitude,
      longitude,
      alamat_kantor,
      telepon,
      email,
      website,
      kepala_desa,
      luas_wilayah,
      jumlah_penduduk
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

  db.query(
    sql,
    [
      nama_desa,
      kecamatan,
      kabupaten,
      provinsi,
      kode_pos,
      logo_desa,
      peta_lokasi,
      latitude,
      longitude,
      alamat_kantor,
      telepon,
      email,
      website,
      kepala_desa,
      luas_wilayah,
      jumlah_penduduk,
    ],
    (err, result) => {

      if (err) {
        console.log(err);

        return res.status(500).json({
          success: false,
          message: "Gagal menyimpan data",
        });
      }

      res.json({
        success: true,
        message: "Data desa berhasil ditambahkan",
      });
    }
  );
});


// ==========================
// UPDATE DATA DESA
// ==========================
router.put("/data-desa/:id", (req, res) => {

  const { id } = req.params;

  const {
    nama_desa,
    kecamatan,
    kabupaten,
    provinsi,
    kode_pos,
    logo_desa,
    peta_lokasi,
    latitude,
    longitude,
    alamat_kantor,
    telepon,
    email,
    website,
    kepala_desa,
    luas_wilayah,
    jumlah_penduduk,
  } = req.body;

  const sql = `
    UPDATE data_desa SET
      nama_desa=?,
      kecamatan=?,
      kabupaten=?,
      provinsi=?,
      kode_pos=?,
      logo_desa=?,
      peta_lokasi=?,
      latitude=?,
      longitude=?,
      alamat_kantor=?,
      telepon=?,
      email=?,
      website=?,
      kepala_desa=?,
      luas_wilayah=?,
      jumlah_penduduk=?
    WHERE id=?
  `;

  db.query(
    sql,
    [
      nama_desa,
      kecamatan,
      kabupaten,
      provinsi,
      kode_pos,
      logo_desa,
      peta_lokasi,
      latitude,
      longitude,
      alamat_kantor,
      telepon,
      email,
      website,
      kepala_desa,
      luas_wilayah,
      jumlah_penduduk,
      id,
    ],
    (err, result) => {

      if (err) {
        console.log(err);

        return res.status(500).json({
          success: false,
          message: "Gagal update data",
        });
      }

      res.json({
        success: true,
        message: "Data desa berhasil diupdate",
      });
    }
  );
});

module.exports = router;