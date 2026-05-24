const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const db = require("../db");

// =========================
// CREATE uploads folder
// =========================
if (!fs.existsSync("./uploads")) {
  fs.mkdirSync("./uploads");
}

// =========================
// MULTER CONFIG
// =========================
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "./uploads");
  },
  filename: (req, file, cb) => {
    cb(null, "foto-" + Date.now() + path.extname(file.originalname));
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 }, // 2MB
  fileFilter: (req, file, cb) => {
    const allowed = ["image/jpeg", "image/png", "image/jpg"];
    if (!allowed.includes(file.mimetype)) {
      return cb(new Error("File harus gambar"));
    }
    cb(null, true);
  },
});

// =========================
// VALIDATION
// =========================
const validate = (d) => {
  if (!d.nama_lengkap) return "Nama wajib diisi";
  if (!d.nik) return "NIK wajib diisi";
  if (!d.jabatan) return "Jabatan wajib diisi";
  return null;
};

// =========================
// GET ALL
// =========================
router.get("/", (req, res) => {
  db.query("SELECT * FROM perangkat_desa ORDER BY id DESC", (err, result) => {
    if (err) return res.status(500).json({ success: false, message: err.message });

    res.json({ success: true, data: result });
  });
});

// =========================
// CREATE (1 REQUEST + FILE)
// =========================
router.post("/", upload.single("foto"), (req, res) => {
  try {
    const error = validate(req.body);
    if (error) {
      return res.status(400).json({ success: false, message: error });
    }

    const foto = req.file ? req.file.filename : null;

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
    } = req.body;

    const sql = `
      INSERT INTO perangkat_desa (
        nama_lengkap, nik, nipd, tempat_lahir, tanggal_lahir,
        jenis_kelamin, jabatan, pendidikan, no_telepon, email,
        alamat, no_sk, tanggal_sk, masa_jabatan_mulai,
        masa_jabatan_selesai, status, foto_url
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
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
        foto,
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
          message: "Perangkat berhasil ditambahkan",
          id: result.insertId,
          foto_url: foto,
        });
      }
    );
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// =========================
// UPDATE (OPTIONAL FOTO)
// =========================
router.put("/:id", upload.single("foto"), (req, res) => {
  const foto = req.file ? req.file.filename : req.body.foto_url;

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
      foto,
      req.params.id,
    ],
    (err) => {
      if (err)
        return res.status(500).json({ success: false, message: err.message });

      res.json({ success: true, message: "Updated" });
    }
  );
});

module.exports = router;