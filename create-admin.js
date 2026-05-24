const bcrypt = require("bcrypt");
const mysql = require("mysql2");

const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "",
  database: "sipedas"  // Perhatikan: database Anda bernama "spipeds"
});

async function createAdmin() {
  try {
    // Hapus data lama jika ada
    await db.promise().query("DELETE FROM users WHERE username = 'admin'");
    
    // Buat hash password untuk "admin123"
    const hashedPassword = await bcrypt.hash("admin123", 10);
    
    console.log("Password hash:", hashedPassword);
    console.log("📝 Username: admin");
    console.log("📝 Password: admin123");
    
    // Insert admin
    await db.promise().query(
      `INSERT INTO users (username, email, password, role, nama_lengkap, is_active) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      ["admin", "admin@sipedes.com", hashedPassword, "admin", "Administrator", 1]
    );
    
    console.log("✅ Admin created successfully!");
    
  } catch (err) {
    console.error("Error:", err);
  } finally {
    db.end();
  }
}

createAdmin();