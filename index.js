const express = require("express");
const cors = require("cors");
const mysql = require("mysql2");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const bcrypt = require("bcrypt");

const app = express();
const PORT = process.env.PORT || 3000;

// =====================================================
// MIDDLEWARE
// =====================================================
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// =====================================================
// UPLOAD FOLDER
// =====================================================
const uploadDir = "./uploads";

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir);
  console.log("📁 uploads folder created");
}

app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// =====================================================
// MYSQL POOL
// =====================================================
const db = mysql.createPool({
  host: "localhost",
  user: "root",
  password: "",
  database: "sipedes",
  connectionLimit: 10,
});

// =====================================================
// MULTER
// =====================================================
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) =>
    cb(null, "file-" + Date.now() + path.extname(file.originalname)),
});

const upload = multer({ storage });

// =====================================================
// TEST API
// =====================================================
app.get("/", (req, res) => {
  res.send("🚀 SIPEDES API ACTIVE");
});

app.get("/api/test", (req, res) => {
  res.json({
    success: true,
    message: "SIPEDES RUNNING",
  });
});

// =====================================================
// LOGIN (FIXED RESPONSE)
// =====================================================
app.post("/api/login", (req, res) => {
  const { username, password } = req.body;

  const sql = "SELECT * FROM users WHERE username = ? LIMIT 1";

  db.query(sql, [username], async (err, results) => {
    if (err) {
      console.log(err);
      return res.status(500).json({
        success: false,
        message: err.message,
      });
    }

    if (results.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Username tidak ditemukan",
      });
    }

    const user = results[0];
    const match = await bcrypt.compare(password, user.password);

    if (!match) {
      return res.status(401).json({
        success: false,
        message: "Password salah",
      });
    }

    res.json({
      success: true,
      token: "dummy-token",
      user: {
        id: user.id,
        name: user.name,
        username: user.username,
        role: user.role,
      },
    });
  });
});

// =====================================================
// DATA DESA (FIXED SAFE INSERT/UPDATE)
// =====================================================
app.get("/api/data-desa", (req, res) => {
  db.query(
    "SELECT * FROM data_desa ORDER BY id DESC LIMIT 1",
    (err, result) => {
      if (err) {
        console.log(err);
        return res.status(500).json({
          success: false,
          message: err.message,
        });
      }

      res.json({
        success: true,
        data: result[0] || null,
      });
    }
  );
});

// CREATE
app.post("/api/data-desa", (req, res) => {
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
      nama_desa, kecamatan, kabupaten, provinsi, kode_pos,
      logo_desa, peta_lokasi, latitude, longitude,
      alamat_kantor, telepon, email, website,
      kepala_desa, luas_wilayah, jumlah_penduduk
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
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
          message: err.message,
        });
      }

      res.json({
        success: true,
        id: result.insertId,
      });
    }
  );
});

// UPDATE
app.put("/api/data-desa/:id", (req, res) => {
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
      nama_desa=?, kecamatan=?, kabupaten=?, provinsi=?,
      kode_pos=?, logo_desa=?, peta_lokasi=?, latitude=?,
      longitude=?, alamat_kantor=?, telepon=?, email=?,
      website=?, kepala_desa=?, luas_wilayah=?, jumlah_penduduk=?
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
      req.params.id,
    ],
    (err) => {
      if (err) {
        console.log(err);
        return res.status(500).json({
          success: false,
          message: err.message,
        });
      }

      res.json({
        success: true,
        message: "Updated",
      });
    }
  );
});

// =====================================================
// PERANGKAT DESA (FIXED)
// =====================================================
app.get("/api/perangkat-desa", (req, res) => {
  db.query(
    "SELECT * FROM perangkat_desa ORDER BY id DESC",
    (err, result) => {
      if (err) {
        return res.status(500).json({
          success: false,
          message: err.message,
        });
      }

      res.json({
        success: true,
        data: result || [],
      });
    }
  );
});

// CREATE
app.post("/api/perangkat-desa", (req, res) => {
  const {
    nama_lengkap,
    nik,
    nipd,
    tempat_lahir,
    tanggal_lahir,
    jenis_kelamin,
    jabatan,
    pendidikan,
    no_telepon,
    email,
    alamat,
    no_sk,
    tanggal_sk,
    masa_jabatan_mulai,
    masa_jabatan_selesai,
    status,
    foto_url,
  } = req.body;

  const sql = `
    INSERT INTO perangkat_desa (
      nama_lengkap, nik, nipd, tempat_lahir, tanggal_lahir,
      jenis_kelamin, jabatan, pendidikan, no_telepon, email,
      alamat, no_sk, tanggal_sk, masa_jabatan_mulai,
      masa_jabatan_selesai, status, foto_url
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

  db.query(
    sql,
    [
      nama_lengkap,
      nik,
      nipd,
      tempat_lahir,
      tanggal_lahir,
      jenis_kelamin,
      jabatan,
      pendidikan,
      no_telepon,
      email,
      alamat,
      no_sk,
      tanggal_sk,
      masa_jabatan_mulai,
      masa_jabatan_selesai,
      status,
      foto_url,
    ],
    (err, result) => {
      if (err) {
        return res.status(500).json({
          success: false,
          message: err.message,
        });
      }

      res.json({
        success: true,
        id: result.insertId,
      });
    }
  );
});

// UPDATE
app.put("/api/perangkat-desa/:id", (req, res) => {
  const {
    nama_lengkap,
    nik,
    nipd,
    tempat_lahir,
    tanggal_lahir,
    jenis_kelamin,
    jabatan,
    pendidikan,
    no_telepon,
    email,
    alamat,
    no_sk,
    tanggal_sk,
    masa_jabatan_mulai,
    masa_jabatan_selesai,
    status,
    foto_url,
  } = req.body;

  const sql = `
    UPDATE perangkat_desa SET
      nama_lengkap=?, nik=?, nipd=?, tempat_lahir=?,
      tanggal_lahir=?, jenis_kelamin=?, jabatan=?,
      pendidikan=?, no_telepon=?, email=?, alamat=?,
      no_sk=?, tanggal_sk=?, masa_jabatan_mulai=?,
      masa_jabatan_selesai=?, status=?, foto_url=?
    WHERE id=?
  `;

  db.query(
    sql,
    [
      nama_lengkap,
      nik,
      nipd,
      tempat_lahir,
      tanggal_lahir,
      jenis_kelamin,
      jabatan,
      pendidikan,
      no_telepon,
      email,
      alamat,
      no_sk,
      tanggal_sk,
      masa_jabatan_mulai,
      masa_jabatan_selesai,
      status,
      foto_url,
      req.params.id,
    ],
    (err) => {
      if (err) {
        return res.status(500).json({
          success: false,
          message: err.message,
        });
      }

      res.json({
        success: true,
        message: "Updated",
      });
    }
  );
});

// DELETE
app.delete("/api/perangkat-desa/:id", (req, res) => {
  db.query(
    "DELETE FROM perangkat_desa WHERE id=?",
    [req.params.id],
    (err) => {
      if (err) {
        return res.status(500).json({
          success: false,
          message: err.message,
        });
      }

      res.json({
        success: true,
        message: "Deleted",
      });
    }
  );
});

// =====================================================
// UPLOAD
// =====================================================
app.post("/upload", upload.single("file"), (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: "No file",
    });
  }

  res.json({
    success: true,
    file: req.file.filename,
    url: `http://localhost:${PORT}/uploads/${req.file.filename}`,
  });
});

// =====================================================
// START SERVER
// =====================================================
app.listen(PORT, () => {
  console.log("\n🚀 SIPEDES SERVER RUNNING");
  console.log(`📍 http://localhost:${PORT}`);
});