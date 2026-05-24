const mysql = require("mysql2");

// =========================
// MYSQL POOL (RECOMMENDED)
// =========================
const db = mysql.createPool({
  host: "localhost",
  user: "root",
  password: "",
  database: "sipedes",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

// =========================
// TEST CONNECTION
// =========================
db.getConnection((err, connection) => {
  if (err) {
    console.log("❌ Database gagal connect");
    console.log(err.message);
    return;
  }

  if (connection) connection.release();

  console.log("✅ Database connected (POOL ACTIVE)");
});

module.exports = db;