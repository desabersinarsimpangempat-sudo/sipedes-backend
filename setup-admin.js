const bcrypt = require("bcrypt");
const mysql = require("mysql2");

const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "",
  database: "sipedes"
});

async function setupAdmin() {
  try {
    // Buat hash password untuk "admin123"
    const hashedPassword = await bcrypt.hash("admin123", 10);
    
    console.log("✅ Hash password:", hashedPassword);
    
    // Hapus data lama
    await db.promise().query("DELETE FROM users WHERE username = 'admin'");
    
    // Insert admin dengan password
    await db.promise().query(
      `INSERT INTO users (username, email, password, role, nama_lengkap, is_active) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      ["admin", "admin@sipedes.com", hashedPassword, "admin", "Administrator", 1]
    );
    
    console.log("\n✅ Admin berhasil dibuat!");
    console.log("📝 Username: admin");
    console.log("📝 Password: admin123");
    
    // Verifikasi
    const [rows] = await db.promise().query(
      "SELECT id, username, email, role FROM users WHERE username = 'admin'"
    );
    console.log("\n📋 Data admin:", rows[0]);
    
  } catch (err) {
    console.error("Error:", err);
  } finally {
    db.end();
  }
}

setupAdmin();