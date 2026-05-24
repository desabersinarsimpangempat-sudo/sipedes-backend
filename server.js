const express = require("express");
const cors = require("cors");
const mysql = require("mysql2");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const bcrypt = require("bcrypt");

const app = express();
const PORT = process.env.PORT || 3000;

// =========================
// MIDDLEWARE
// =========================
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Middleware untuk token
app.use((req, res, next) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    req.token = authHeader.split(' ')[1];
  }
  next();
});

// =========================
// UPLOAD FOLDER FIX
// =========================
const uploadDir = path.join(__dirname, "uploads");

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
  console.log("📁 uploads folder created");
}

// STATIC FILE FIX
app.use("/uploads", express.static(uploadDir));

// =========================
// MYSQL CONNECTION
// =========================
const db = mysql.createPool({
  host: "localhost",
  user: "root",
  password: "",
  database: "sipedes", // <-- GANTI DENGAN NAMA DATABASE ANDA
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Test database connection
db.getConnection((err, connection) => {
  if (err) {
    console.error("❌ Database connection failed:", err.message);
  } else {
    console.log("✅ Database connected successfully");
    connection.release();
  }
});

// =========================
// MULTER CONFIG
// =========================
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, "foto-" + uniqueSuffix + path.extname(file.originalname));
  },
});

const fileFilter = (req, file, cb) => {
  const allowed = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
  if (allowed.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("Format file harus JPG/PNG/WEBP"), false);
  }
};

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: { fileSize: 2 * 1024 * 1024 } // 2MB
});

// =========================
// TEST ROUTE
// =========================
app.get("/", (req, res) => {
  res.json({ message: "🚀 SIPEDES API is running" });
});

app.get("/api/test", (req, res) => {
  res.json({ message: "API is working", timestamp: new Date() });
});

app.get("/api/status", (req, res) => {
  res.json({ 
    success: true, 
    status: "online",
    timestamp: new Date(),
    uptime: process.uptime()
  });
});

// =========================
// UPLOAD FOTO PERANGKAT
// =========================
app.post("/api/upload/foto-perangkat", upload.single("foto"), (req, res) => {
  console.log("Upload request received");
  console.log("File:", req.file);
  
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: "File tidak ditemukan",
    });
  }

  res.json({
    success: true,
    fileName: req.file.filename,
    fileUrl: `/uploads/${req.file.filename}`,
  });
});

// =========================
// UPLOAD DATA DESA
// =========================
app.post("/api/upload/data-desa", upload.single("file"), (req, res) => {
  console.log("Upload data desa request received");
  console.log("File:", req.file);
  
  if (!req.file) {
    return res.status(400).json({ success: false, message: "File tidak ditemukan" });
  }
  
  res.json({
    success: true,
    fileName: req.file.filename,
    fileUrl: `/uploads/${req.file.filename}`,
  });
});

// =========================
// AUTHENTICATION & LOGIN
// =========================

// LOGIN ADMIN
app.post("/api/login", async (req, res) => {
  const { username, password } = req.body;
  
  if (!username || !password) {
    return res.status(400).json({ 
      success: false, 
      message: "Username dan password wajib diisi" 
    });
  }
  
  const query = "SELECT * FROM users WHERE username = ? OR email = ?";
  
  db.query(query, [username, username], async (err, results) => {
    if (err) {
      console.error("Database error:", err);
      return res.status(500).json({ success: false, message: err.message });
    }
    
    if (results.length === 0) {
      return res.status(401).json({ success: false, message: "Username atau password salah" });
    }
    
    const user = results[0];
    
    if (!user.is_active) {
      return res.status(401).json({ success: false, message: "Akun tidak aktif" });
    }
    
    const isValid = await bcrypt.compare(password, user.password);
    
    if (!isValid) {
      return res.status(401).json({ success: false, message: "Username atau password salah" });
    }
    
    delete user.password;
    
    res.json({
      success: true,
      message: "Login berhasil",
      user: { ...user, role: "admin" },
      token: Buffer.from(`admin:${user.id}:${Date.now()}`).toString('base64')
    });
  });
});

// LOGIN PERANGKAT DESA
app.post("/api/perangkat-login", async (req, res) => {
  const { nipd, password } = req.body;
  
  if (!nipd || !password) {
    return res.status(400).json({ 
      success: false, 
      message: "NIPD dan password wajib diisi" 
    });
  }
  
  const query = `
    SELECT id, nama_lengkap, nipd, jabatan, status, foto_url, password, can_login
    FROM perangkat_desa 
    WHERE nipd = ?
  `;
  
  db.query(query, [nipd], async (err, results) => {
    if (err) {
      console.error("Database error:", err);
      return res.status(500).json({ success: false, message: err.message });
    }
    
    if (results.length === 0) {
      return res.status(401).json({ success: false, message: "NIPD tidak ditemukan" });
    }
    
    const perangkat = results[0];
    
    if (perangkat.status !== 'Aktif') {
      return res.status(401).json({ success: false, message: "Perangkat tidak aktif, hubungi admin" });
    }
    
    if (!perangkat.can_login) {
      return res.status(401).json({ success: false, message: "Akun belum diaktifkan, hubungi admin" });
    }
    
    const isValid = await bcrypt.compare(password, perangkat.password);
    
    if (!isValid) {
      return res.status(401).json({ success: false, message: "Password salah" });
    }
    
    delete perangkat.password;
    
    res.json({
      success: true,
      message: "Login berhasil",
      user: {
        id: perangkat.id,
        nama_lengkap: perangkat.nama_lengkap,
        nipd: perangkat.nipd,
        jabatan: perangkat.jabatan,
        foto_url: perangkat.foto_url,
        role: "perangkat"
      },
      token: Buffer.from(`perangkat:${perangkat.id}:${Date.now()}`).toString('base64')
    });
  });
});

// LOGOUT
app.post("/api/logout", (req, res) => {
  res.json({ success: true, message: "Logout berhasil" });
});

// GET current user
app.get("/api/me", (req, res) => {
  const token = req.token || req.headers.authorization?.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ success: false, message: "Token tidak ditemukan" });
  }
  
  try {
    const decoded = Buffer.from(token, 'base64').toString();
    const parts = decoded.split(':');
    
    if (parts.length < 2) {
      return res.status(401).json({ success: false, message: "Token tidak valid" });
    }
    
    const [type, id] = parts;
    
    if (type === 'admin') {
      const query = "SELECT id, username, email, role, nama_lengkap, foto_url, is_active FROM users WHERE id = ? AND is_active = 1";
      
      db.query(query, [id], (err, results) => {
        if (err) {
          console.error("Database error:", err);
          return res.status(500).json({ success: false, message: err.message });
        }
        if (results.length === 0) {
          return res.status(401).json({ success: false, message: "User tidak ditemukan atau tidak aktif" });
        }
        res.json({ success: true, user: { ...results[0], role: "admin" } });
      });
    } else if (type === 'perangkat') {
      const query = "SELECT id, nama_lengkap, nipd, jabatan, status, foto_url FROM perangkat_desa WHERE id = ? AND status = 'Aktif'";
      
      db.query(query, [id], (err, results) => {
        if (err) {
          console.error("Database error:", err);
          return res.status(500).json({ success: false, message: err.message });
        }
        if (results.length === 0) {
          return res.status(401).json({ success: false, message: "Perangkat tidak ditemukan atau tidak aktif" });
        }
        res.json({ success: true, user: { ...results[0], role: "perangkat" } });
      });
    } else {
      res.status(401).json({ success: false, message: "Token tidak valid" });
    }
  } catch (err) {
    console.error("Token decode error:", err);
    res.status(401).json({ success: false, message: "Token tidak valid" });
  }
});

// Ganti password perangkat desa
app.post("/api/perangkat-ganti-password", async (req, res) => {
  const { perangkat_id, old_password, new_password } = req.body;
  
  if (!perangkat_id || !old_password || !new_password) {
    return res.status(400).json({ success: false, message: "Semua field wajib diisi" });
  }
  
  if (new_password.length < 4) {
    return res.status(400).json({ success: false, message: "Password minimal 4 karakter" });
  }
  
  const query = "SELECT password FROM perangkat_desa WHERE id = ?";
  
  db.query(query, [perangkat_id], async (err, results) => {
    if (err) {
      return res.status(500).json({ success: false, message: err.message });
    }
    
    if (results.length === 0) {
      return res.status(404).json({ success: false, message: "Perangkat tidak ditemukan" });
    }
    
    const isValid = await bcrypt.compare(old_password, results[0].password);
    
    if (!isValid) {
      return res.status(401).json({ success: false, message: "Password lama salah" });
    }
    
    const hashedPassword = await bcrypt.hash(new_password, 10);
    const updateQuery = "UPDATE perangkat_desa SET password = ? WHERE id = ?";
    
    db.query(updateQuery, [hashedPassword, perangkat_id], (err, result) => {
      if (err) {
        return res.status(500).json({ success: false, message: err.message });
      }
      res.json({ success: true, message: "Password berhasil diganti" });
    });
  });
});

// Reset password perangkat desa (by admin)
app.post("/api/perangkat-reset-password", async (req, res) => {
  const { perangkat_id } = req.body;
  
  const query = "SELECT nipd FROM perangkat_desa WHERE id = ?";
  
  db.query(query, [perangkat_id], async (err, results) => {
    if (err) {
      return res.status(500).json({ success: false, message: err.message });
    }
    
    if (results.length === 0) {
      return res.status(404).json({ success: false, message: "Perangkat tidak ditemukan" });
    }
    
    const defaultPassword = results[0].nipd;
    const hashedPassword = await bcrypt.hash(defaultPassword, 10);
    const updateQuery = "UPDATE perangkat_desa SET password = ? WHERE id = ?";
    
    db.query(updateQuery, [hashedPassword, perangkat_id], (err, result) => {
      if (err) {
        return res.status(500).json({ success: false, message: err.message });
      }
      res.json({ success: true, message: "Password berhasil direset ke NIPD", new_password: defaultPassword });
    });
  });
});

// =========================
// CRUD PERANGKAT DESA
// =========================

// GET all perangkat desa
app.get("/api/perangkat-desa", (req, res) => {
  const query = "SELECT id, nama_lengkap, nik, nipd, tempat_lahir, tanggal_lahir, jenis_kelamin, jabatan, pendidikan, no_telepon, alamat, no_sk, tanggal_sk, masa_jabatan_mulai, masa_jabatan_selesai, status, foto_url, created_at, updated_at FROM perangkat_desa ORDER BY created_at DESC";
  
  db.query(query, (err, results) => {
    if (err) {
      console.error("Database error:", err);
      return res.status(500).json({ success: false, message: err.message });
    }
    res.json({ success: true, data: results });
  });
});

// GET perangkat desa by ID
app.get("/api/perangkat-desa/:id", (req, res) => {
  const { id } = req.params;
  const query = "SELECT id, nama_lengkap, nik, nipd, tempat_lahir, tanggal_lahir, jenis_kelamin, jabatan, pendidikan, no_telepon, alamat, no_sk, tanggal_sk, masa_jabatan_mulai, masa_jabatan_selesai, status, foto_url FROM perangkat_desa WHERE id = ?";
  
  db.query(query, [id], (err, results) => {
    if (err) {
      console.error("Database error:", err);
      return res.status(500).json({ success: false, message: err.message });
    }
    
    if (results.length === 0) {
      return res.status(404).json({ success: false, message: "Data tidak ditemukan" });
    }
    
    res.json({ success: true, data: results[0] });
  });
});

// CREATE perangkat desa
app.post("/api/perangkat-desa", async (req, res) => {
  const {
    nama_lengkap, nik, nipd, tempat_lahir, tanggal_lahir, jenis_kelamin,
    jabatan, pendidikan, no_telepon, alamat, no_sk, tanggal_sk,
    masa_jabatan_mulai, masa_jabatan_selesai, status, foto_url
  } = req.body;
  
  const defaultPassword = await bcrypt.hash(nipd, 10);
  
  const query = `
    INSERT INTO perangkat_desa (
      nama_lengkap, nik, nipd, tempat_lahir, tanggal_lahir, jenis_kelamin,
      jabatan, pendidikan, no_telepon, alamat, no_sk, tanggal_sk,
      masa_jabatan_mulai, masa_jabatan_selesai, status, foto_url, password, can_login
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;
  
  db.query(query, [
    nama_lengkap, nik, nipd, tempat_lahir, tanggal_lahir, jenis_kelamin,
    jabatan, pendidikan, no_telepon, alamat, no_sk, tanggal_sk,
    masa_jabatan_mulai, masa_jabatan_selesai, status, foto_url, defaultPassword, true
  ], (err, result) => {
    if (err) {
      console.error("Database error:", err);
      return res.status(500).json({ success: false, message: err.message });
    }
    
    res.json({ 
      success: true, 
      message: "Data berhasil ditambahkan",
      id: result.insertId 
    });
  });
});

// UPDATE perangkat desa
app.put("/api/perangkat-desa/:id", (req, res) => {
  const { id } = req.params;
  const {
    nama_lengkap, nik, nipd, tempat_lahir, tanggal_lahir, jenis_kelamin,
    jabatan, pendidikan, no_telepon, alamat, no_sk, tanggal_sk,
    masa_jabatan_mulai, masa_jabatan_selesai, status, foto_url
  } = req.body;
  
  const query = `
    UPDATE perangkat_desa SET
      nama_lengkap = ?, nik = ?, nipd = ?, tempat_lahir = ?, tanggal_lahir = ?,
      jenis_kelamin = ?, jabatan = ?, pendidikan = ?, no_telepon = ?, alamat = ?,
      no_sk = ?, tanggal_sk = ?, masa_jabatan_mulai = ?, masa_jabatan_selesai = ?,
      status = ?, foto_url = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `;
  
  db.query(query, [
    nama_lengkap, nik, nipd, tempat_lahir, tanggal_lahir, jenis_kelamin,
    jabatan, pendidikan, no_telepon, alamat, no_sk, tanggal_sk,
    masa_jabatan_mulai, masa_jabatan_selesai, status, foto_url, id
  ], (err, result) => {
    if (err) {
      console.error("Database error:", err);
      return res.status(500).json({ success: false, message: err.message });
    }
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: "Data tidak ditemukan" });
    }
    
    res.json({ success: true, message: "Data berhasil diupdate" });
  });
});

// DELETE perangkat desa
app.delete("/api/perangkat-desa/:id", (req, res) => {
  const { id } = req.params;
  const query = "DELETE FROM perangkat_desa WHERE id = ?";
  
  db.query(query, [id], (err, result) => {
    if (err) {
      console.error("Database error:", err);
      return res.status(500).json({ success: false, message: err.message });
    }
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: "Data tidak ditemukan" });
    }
    
    res.json({ success: true, message: "Data berhasil dihapus" });
  });
});

// =========================
// DATA DESA (PROFIL DESA)
// =========================

// GET data desa
app.get("/api/data-desa", (req, res) => {
  const query = "SELECT * FROM data_desa LIMIT 1";
  
  db.query(query, (err, results) => {
    if (err) {
      console.error("Database error:", err);
      return res.status(500).json({ success: false, message: err.message });
    }
    
    if (results.length === 0) {
      return res.json({});
    }
    
    res.json(results[0]);
  });
});

// CREATE data desa
app.post("/api/data-desa", (req, res) => {
  const {
    nama_desa, kecamatan, kabupaten, provinsi, kode_pos,
    logo_desa, peta_lokasi, latitude, longitude, alamat_kantor,
    telepon, email, website, kepala_desa, luas_wilayah,
    jumlah_penduduk, visi, misi, sejarah
  } = req.body;
  
  const query = `
    INSERT INTO data_desa (
      nama_desa, kecamatan, kabupaten, provinsi, kode_pos,
      logo_desa, peta_lokasi, latitude, longitude, alamat_kantor,
      telepon, email, website, kepala_desa, luas_wilayah,
      jumlah_penduduk, visi, misi, sejarah
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;
  
  db.query(query, [
    nama_desa, kecamatan, kabupaten, provinsi, kode_pos,
    logo_desa, peta_lokasi, latitude, longitude, alamat_kantor,
    telepon, email, website, kepala_desa, luas_wilayah,
    jumlah_penduduk, visi, misi, sejarah
  ], (err, result) => {
    if (err) {
      console.error("Database error:", err);
      return res.status(500).json({ success: false, message: err.message });
    }
    
    res.json({ success: true, message: "Data desa berhasil ditambahkan", id: result.insertId });
  });
});

// UPDATE data desa
app.put("/api/data-desa/:id", (req, res) => {
  const { id } = req.params;
  const {
    nama_desa, kecamatan, kabupaten, provinsi, kode_pos,
    logo_desa, peta_lokasi, latitude, longitude, alamat_kantor,
    telepon, email, website, kepala_desa, luas_wilayah,
    jumlah_penduduk, visi, misi, sejarah
  } = req.body;
  
  const query = `
    UPDATE data_desa SET
      nama_desa = ?, kecamatan = ?, kabupaten = ?, provinsi = ?, kode_pos = ?,
      logo_desa = ?, peta_lokasi = ?, latitude = ?, longitude = ?, alamat_kantor = ?,
      telepon = ?, email = ?, website = ?, kepala_desa = ?, luas_wilayah = ?,
      jumlah_penduduk = ?, visi = ?, misi = ?, sejarah = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `;
  
  db.query(query, [
    nama_desa, kecamatan, kabupaten, provinsi, kode_pos,
    logo_desa, peta_lokasi, latitude, longitude, alamat_kantor,
    telepon, email, website, kepala_desa, luas_wilayah,
    jumlah_penduduk, visi, misi, sejarah, id
  ], (err, result) => {
    if (err) {
      console.error("Database error:", err);
      return res.status(500).json({ success: false, message: err.message });
    }
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: "Data desa tidak ditemukan" });
    }
    
    res.json({ success: true, message: "Data desa berhasil diupdate" });
  });
});

// =========================
// ABSENSI PERANGKAT DESA
// =========================

// CREATE absensi
app.post("/api/absensi", (req, res) => {
  const { perangkat_id, tanggal, status, waktu, latitude, longitude, keterangan } = req.body;
  
  if (!perangkat_id || !tanggal || !status) {
    return res.status(400).json({ 
      success: false, 
      message: "perangkat_id, tanggal, dan status wajib diisi" 
    });
  }
  
  const checkQuery = "SELECT id FROM absensi WHERE perangkat_id = ? AND tanggal = ?";
  
  db.query(checkQuery, [perangkat_id, tanggal], (err, results) => {
    if (err) {
      console.error("Database error:", err);
      return res.status(500).json({ success: false, message: err.message });
    }
    
    if (results.length > 0) {
      const updateQuery = `
        UPDATE absensi SET 
          status = ?, 
          waktu = ?, 
          latitude = ?, 
          longitude = ?, 
          keterangan = ?,
          updated_at = CURRENT_TIMESTAMP
        WHERE perangkat_id = ? AND tanggal = ?
      `;
      
      db.query(updateQuery, [status, waktu, latitude, longitude, keterangan, perangkat_id, tanggal], (err, result) => {
        if (err) {
          console.error("Database error:", err);
          return res.status(500).json({ success: false, message: err.message });
        }
        
        res.json({ success: true, message: "Absensi berhasil diupdate", isUpdate: true });
      });
    } else {
      const insertQuery = `
        INSERT INTO absensi (perangkat_id, tanggal, status, waktu, latitude, longitude, keterangan)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `;
      
      db.query(insertQuery, [perangkat_id, tanggal, status, waktu, latitude, longitude, keterangan], (err, result) => {
        if (err) {
          console.error("Database error:", err);
          return res.status(500).json({ success: false, message: err.message });
        }
        
        res.json({ success: true, message: "Absensi berhasil dicatat", id: result.insertId });
      });
    }
  });
});

// GET absensi
app.get("/api/absensi", (req, res) => {
  const { tanggal, bulan, tahun, perangkat_id } = req.query;
  
  let query = `
    SELECT a.*, p.nama_lengkap, p.nipd, p.jabatan, p.foto_url
    FROM absensi a
    JOIN perangkat_desa p ON a.perangkat_id = p.id
  `;
  
  const params = [];
  const conditions = [];
  
  if (tanggal) {
    conditions.push("a.tanggal = ?");
    params.push(tanggal);
  }
  
  if (bulan && tahun) {
    conditions.push("MONTH(a.tanggal) = ? AND YEAR(a.tanggal) = ?");
    params.push(bulan, tahun);
  }
  
  if (perangkat_id) {
    conditions.push("a.perangkat_id = ?");
    params.push(perangkat_id);
  }
  
  if (conditions.length > 0) {
    query += " WHERE " + conditions.join(" AND ");
  }
  
  query += " ORDER BY a.tanggal DESC, p.nama_lengkap ASC";
  
  db.query(query, params, (err, results) => {
    if (err) {
      console.error("Database error:", err);
      return res.status(500).json({ success: false, message: err.message });
    }
    
    res.json({ success: true, data: results });
  });
});

// GET rekap absensi per bulan
app.get("/api/rekap-absensi", (req, res) => {
  const { bulan, tahun } = req.query;
  
  if (!bulan || !tahun) {
    return res.status(400).json({ 
      success: false, 
      message: "Parameter bulan dan tahun wajib diisi" 
    });
  }
  
  const query = `
    SELECT 
      p.id,
      p.nama_lengkap,
      p.nipd,
      p.jabatan,
      p.foto_url,
      COUNT(CASE WHEN a.status = 'hadir' THEN 1 END) as hadir,
      COUNT(CASE WHEN a.status = 'izin' THEN 1 END) as izin,
      COUNT(CASE WHEN a.status = 'sakit' THEN 1 END) as sakit,
      COUNT(CASE WHEN a.status = 'alpha' THEN 1 END) as alpha,
      COUNT(CASE WHEN a.status = 'cuti' THEN 1 END) as cuti,
      COUNT(a.id) as total_absen
    FROM perangkat_desa p
    LEFT JOIN absensi a ON p.id = a.perangkat_id 
      AND MONTH(a.tanggal) = ? 
      AND YEAR(a.tanggal) = ?
    WHERE p.status = 'Aktif'
    GROUP BY p.id
    ORDER BY p.nama_lengkap ASC
  `;
  
  db.query(query, [bulan, tahun], (err, results) => {
    if (err) {
      console.error("Database error:", err);
      return res.status(500).json({ success: false, message: err.message });
    }
    
    const statistik = {
      total_perangkat: results.length,
      total_hadir: results.reduce((sum, r) => sum + (parseInt(r.hadir) || 0), 0),
      total_izin: results.reduce((sum, r) => sum + (parseInt(r.izin) || 0), 0),
      total_sakit: results.reduce((sum, r) => sum + (parseInt(r.sakit) || 0), 0),
      total_alpha: results.reduce((sum, r) => sum + (parseInt(r.alpha) || 0), 0),
      total_cuti: results.reduce((sum, r) => sum + (parseInt(r.cuti) || 0), 0),
    };
    
    res.json({ 
      success: true, 
      data: results,
      statistik: statistik,
      bulan: bulan,
      tahun: tahun
    });
  });
});

// DELETE absensi
app.delete("/api/absensi/:id", (req, res) => {
  const { id } = req.params;
  const query = "DELETE FROM absensi WHERE id = ?";
  
  db.query(query, [id], (err, result) => {
    if (err) {
      console.error("Database error:", err);
      return res.status(500).json({ success: false, message: err.message });
    }
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: "Data absensi tidak ditemukan" });
    }
    
    res.json({ success: true, message: "Data absensi berhasil dihapus" });
  });
});

// =========================
// START SERVER
// =========================
app.listen(PORT, () => {
  console.log(`\n🚀 Server berjalan di http://localhost:${PORT}`);
  console.log(`📁 Upload endpoint: http://localhost:${PORT}/api/upload/foto-perangkat`);
  console.log(`📁 Upload Data Desa: http://localhost:${PORT}/api/upload/data-desa`);
  console.log(`📁 API Perangkat: http://localhost:${PORT}/api/perangkat-desa`);
  console.log(`📁 API Data Desa: http://localhost:${PORT}/api/data-desa`);
  console.log(`📁 API Absensi: http://localhost:${PORT}/api/absensi`);
  console.log(`📁 API Rekap: http://localhost:${PORT}/api/rekap-absensi`);
  console.log(`📁 API Login Admin: http://localhost:${PORT}/api/login`);
  console.log(`📁 API Login Perangkat: http://localhost:${PORT}/api/perangkat-login`);
  console.log(`\n✅ Siap menerima request!\n`);
});