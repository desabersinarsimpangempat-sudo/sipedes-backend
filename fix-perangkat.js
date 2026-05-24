const bcrypt = require("bcrypt");
const mysql = require("mysql2");

const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "",
  database: "sipedes"
});

async function fixPerangkat() {
  try {
    console.log("🚀 Memperbaiki password perangkat desa...\n");
    
    // Tambahkan kolom jika belum ada
    await db.promise().query(`
      ALTER TABLE perangkat_desa 
      ADD COLUMN IF NOT EXISTS password VARCHAR(255) NULL,
      ADD COLUMN IF NOT EXISTS can_login BOOLEAN DEFAULT TRUE
    `);
    
    // Ambil semua perangkat desa
    const [rows] = await db.promise().query(
      "SELECT id, nipd, nama_lengkap, jabatan, status FROM perangkat_desa"
    );
    
    console.log(`📋 Menemukan ${rows.length} perangkat desa\n`);
    
    if (rows.length === 0) {
      console.log("⚠️ Tidak ada data perangkat desa.");
      console.log("   Silakan tambahkan data perangkat desa terlebih dahulu.");
      db.end();
      return;
    }
    
    for (const row of rows) {
      // Password default = NIPD
      const defaultPassword = row.nipd;
      const hashedPassword = await bcrypt.hash(defaultPassword, 10);
      
      await db.promise().query(
        "UPDATE perangkat_desa SET password = ?, can_login = ? WHERE id = ?",
        [hashedPassword, 1, row.id]
      );
      
      console.log(`✅ ${row.nama_lengkap}`);
      console.log(`   NIPD: ${row.nipd}`);
      console.log(`   Jabatan: ${row.jabatan}`);
      console.log(`   Status: ${row.status}`);
      console.log(`   Password: ${defaultPassword}\n`);
    }
    
    console.log("=".repeat(50));
    console.log("🎉 Setup perangkat desa selesai!");
    console.log("=".repeat(50));
    
  } catch (err) {
    console.error("❌ Error:", err.message);
  } finally {
    db.end();
  }
}

fixPerangkat();