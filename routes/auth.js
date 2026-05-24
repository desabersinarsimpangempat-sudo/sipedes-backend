const express = require("express");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");

const router = express.Router();

const db = require("../db");

// =====================================
// LOGIN
// =====================================
router.post("/login", (req, res) => {

  const { username, password } = req.body;

  console.log("BODY:", req.body);

  const sql = `
    SELECT * FROM users
    WHERE username = ?
    LIMIT 1
  `;

  db.query(sql, [username], async (err, results) => {

    if (err) {

      console.log("DATABASE ERROR:", err);

      return res.status(500).json({
        success: false,
        message: "Server error",
      });
    }

    console.log("RESULT:", results);

    if (results.length === 0) {

      console.log("USERNAME TIDAK DITEMUKAN");

      return res.status(401).json({
        success: false,
        message: "Username tidak ditemukan",
      });
    }

    const user = results[0];

    console.log("INPUT PASSWORD:", password);
    console.log("HASH DATABASE:", user.password);

    // CEK PASSWORD
    const valid = await bcrypt.compare(
      password,
      user.password
    );

    console.log("VALID:", valid);

    if (!valid) {

      console.log("PASSWORD SALAH");

      return res.status(401).json({
        success: false,
        message: "Password salah",
      });
    }

    // JWT TOKEN
    const token = jwt.sign(
      {
        id: user.id,
        role: user.role,
      },
      "SECRET_KEY",
      {
        expiresIn: "1d",
      }
    );

    console.log("LOGIN BERHASIL");

    // RESPONSE
    res.json({
      success: true,
      token,
      user: {
        id: user.id,
        name: user.name,
        username: user.username,
        role: user.role,
      },
    });
  });
});

module.exports = router;