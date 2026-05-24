const express = require("express");
const bcrypt = require("bcryptjs");

const router = express.Router();

const db = require("../db"); // sesuaikan dengan file koneksi database kamu

router.post("/change-password", async (req, res) => {
  try {
    const { userId, oldPassword, newPassword } = req.body;

    if (!userId || !oldPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Semua field wajib diisi",
      });
    }

    // CEK USER
    db.query(
      "SELECT * FROM users WHERE id = ?",
      [userId],
      async (err, results) => {

        if (err) {
          return res.status(500).json({
            success: false,
            message: "Database error",
          });
        }

        if (results.length === 0) {
          return res.status(404).json({
            success: false,
            message: "User tidak ditemukan",
          });
        }

        const user = results[0];

        // CEK PASSWORD LAMA
        const isMatch = await bcrypt.compare(
          oldPassword,
          user.password
        );

        if (!isMatch) {
          return res.status(400).json({
            success: false,
            message: "Password lama salah",
          });
        }

        // HASH PASSWORD BARU
        const hashedPassword = await bcrypt.hash(
          newPassword,
          10
        );

        // UPDATE PASSWORD
        db.query(
          "UPDATE users SET password = ? WHERE id = ?",
          [hashedPassword, userId],
          (updateErr) => {

            if (updateErr) {
              return res.status(500).json({
                success: false,
                message: "Gagal update password",
              });
            }

            res.json({
              success: true,
              message: "Password berhasil diubah",
            });
          }
        );
      }
    );

  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
});

module.exports = router;