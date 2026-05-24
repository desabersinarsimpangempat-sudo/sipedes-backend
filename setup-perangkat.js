const bcrypt = require("bcrypt");
const mysql = require("mysql2");

const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "",
  database: "sipedes"
});

async function setupPerangkat() {
  try {
    // Cek apakah ada kolom password
    const [columns] = await db.promise().query("SHOW COLUMNS FROM perangkat_desa LIKE 'password'");
    
    if (columns.length === 0) {
      console.log("⚠️ Kolom password belum ada, menambahkan...");
      await db.promise().query("ALTER TABLE perangkat_desa ADD COLUMN password VARCHAR(255) NULL");
      await db.promise().query("ALTER TABLE perangkat_desa ADD COLUMN can_login BOOLEAN DEFAULT TRUE");
    }
    
    // Ambil semua perangkat desa
    const [rows] = await db.promise().query(
      "SELECT id, nipd, nama_lengkap FROM perangkat_desa WHERE status = 'Aktif'"
    );
    
    console.log(`📋 Menemukan ${rows.length} perangkat desa\n`);
    
    if (rows.length === 0) {
      console.log("⚠️ Tidak ada data perangkat desa.");
      db.end();
      return;
    }
    
    for (const row of rows) {
      const defaultPassword = row.nipd;
      const hashedPassword = await bcrypt.hash(defaultPassword, 10);
      
      await db.promise().query(
        "UPDATE perangkat_desa SET password = ?, can_login = ? WHERE id = ?",
        [hashedPassword, 1, row.id]
      );
      
      console.log(`✅ ${row.nama_lengkap}`);
      console.log(`   NIPD: ${row.nipd}`);
      console.log(`   Password: ${defaultPassword}\n`);
    }
    
    console.log("🎉 Selesai!");
    
  } catch (err) {
    console.error("Error:", err);
  } finally {
    db.end();
  }
}

setupPerangkat();