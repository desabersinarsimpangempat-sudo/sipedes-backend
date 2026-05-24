const bcrypt = require("bcrypt");
const mysql = require("mysql2");

const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "",
  database: "sipedes"  // Ganti dengan nama database Anda (spiedes/spies/sipedes)
});

async function setupDatabase() {
  try {
    console.log("🚀 Memulai setup database...\n");
    
    // =========================
    // 1. SETUP TABEL USERS
    // =========================
    console.log("📋 1. Setup tabel users...");
    
    // Cek apakah tabel users ada
    const [tables] = await db.promise().query("SHOW TABLES LIKE 'users'");
    
    if (tables.length === 0) {
      // Buat tabel users
      await db.promise().query(`
        CREATE TABLE IF NOT EXISTS users (
          id INT PRIMARY KEY AUTO_INCREMENT,
          username VARCHAR(50) NOT NULL UNIQUE,
          email VARCHAR(100) NOT NULL UNIQUE,
          password VARCHAR(255) NOT NULL,
          role ENUM('admin', 'user') DEFAULT 'user',
          nama_lengkap VARCHAR(100),
          foto_url VARCHAR(255),
          is_active BOOLEAN DEFAULT TRUE,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        )
      `);
      console.log("   ✅ Tabel users berhasil dibuat");
    } else {
      console.log("   ✅ Tabel users sudah ada");
    }
    
    // =========================
    // 2. BUAT ADMIN
    // =========================
    console.log("\n📋 2. Membuat user admin...");
    
    // Hapus admin lama
    await db.promise().query("DELETE FROM users WHERE username = 'admin'");
    
    // Buat hash password untuk admin123
    const adminPasswordHash = await bcrypt.hash("admin123", 10);
    
    // Insert admin baru
    await db.promise().query(
      `INSERT INTO users (username, email, password, role, nama_lengkap, is_active) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      ["admin", "admin@sipedes.com", adminPasswordHash, "admin", "Administrator", 1]
    );
    
    console.log("   ✅ Admin berhasil dibuat");
    console.log("   📝 Username: admin");
    console.log("   📝 Password: admin123");
    
    // =========================
    // 3. SETUP KOLOM PASSWORD DI PERANGKAT_DESA
    // =========================
    console.log("\n📋 3. Setup kolom password di tabel perangkat_desa...");
    
    // Cek kolom password
    const [columns] = await db.promise().query("SHOW COLUMNS FROM perangkat_desa LIKE 'password'");
    
    if (columns.length === 0) {
      await db.promise().query("ALTER TABLE perangkat_desa ADD COLUMN password VARCHAR(255) NULL");
      await db.promise().query("ALTER TABLE perangkat_desa ADD COLUMN can_login BOOLEAN DEFAULT TRUE");
      console.log("   ✅ Kolom password dan can_login berhasil ditambahkan");
    } else {
      console.log("   ✅ Kolom password sudah ada");
    }
    
    // =========================
    // 4. SET PASSWORD PERANGKAT DESA
    // =========================
    console.log("\n📋 4. Mengatur password untuk perangkat desa...");
    
    const [perangkat] = await db.promise().query(
      "SELECT id, nipd, nama_lengkap FROM perangkat_desa WHERE status = 'Aktif'"
    );
    
    if (perangkat.length === 0) {
      console.log("   ⚠️ Tidak ada data perangkat desa. Silakan tambahkan data perangkat desa terlebih dahulu.");
    } else {
      for (const p of perangkat) {
        const defaultPassword = p.nipd;
        const hashedPassword = await bcrypt.hash(defaultPassword, 10);
        
        await db.promise().query(
          "UPDATE perangkat_desa SET password = ?, can_login = ? WHERE id = ?",
          [hashedPassword, 1, p.id]
        );
        
        console.log(`   ✅ ${p.nama_lengkap}`);
        console.log(`      NIPD: ${p.nipd}`);
        console.log(`      Password: ${p.nipd}\n`);
      }
    }
    
    // =========================
    // 5. RINGKASAN
    // =========================
    console.log("\n" + "=".repeat(50));
    console.log("🎉 SETUP DATABASE SELESAI!");
    console.log("=".repeat(50));
    console.log("\n📋 KREDENSIAL LOGIN:\n");
    console.log("👑 ADMIN:");
    console.log("   Username: admin");
    console.log("   Password: admin123\n");
    
    if (perangkat.length > 0) {
      console.log("👥 PERANGKAT DESA:");
      console.log("   Login menggunakan NIPD dan Password (default = NIPD)\n");
    }
    
    console.log("=".repeat(50));
    
  } catch (error) {
    console.error("❌ Error:", error.message);
  } finally {
    db.end();
  }
}

setupDatabase();