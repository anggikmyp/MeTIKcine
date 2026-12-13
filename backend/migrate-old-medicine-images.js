
const fs = require('fs');
const path = require('path');

// db.js memuat konfigurasi backend/.env
const db = require('./db');
const { uploadToStorage } = require('./lib/upload');

const oldImages = [
  {
    id: 9,
    name: 'Panadol',
    filename: '9a5107442a3bcb67.png',
  },
  {
    id: 10,
    name: 'Bodrex',
    filename: 'a1cf2e371ca9fb48.png',
  },
  {
    id: 12,
    name: 'Paracetamol',
    filename: 'a9cb44b8fad9851d.png',
  },
];

async function migrate() {
  console.log('================================');
  console.log('MIGRASI FOTO OBAT LAMA');
  console.log('================================');

  try {
    for (const item of oldImages) {
      console.log(`\nMemproses ${item.name} (ID ${item.id})`);

      const filePath = path.join(
        __dirname,
        'public',
        'uploads',
        item.filename
      );

      if (!fs.existsSync(filePath)) {
        console.log('GAGAL: File lokal tidak ditemukan.');
        continue;
      }

      // Pastikan data obat masih tersedia.
      const [rows] = await db.query(
        `SELECT id, name, image_url, description
         FROM db_mtc_medicine
         WHERE id = ?`,
        [item.id]
      );

      const medicine = rows[0];

      if (!medicine) {
        console.log('GAGAL: Data obat tidak ditemukan.');
        continue;
      }

      if (medicine.image_url) {
        console.log('DILEWATI: Obat sudah memiliki image_url.');
        continue;
      }

      const buffer = fs.readFileSync(filePath);

      const uploaded = await uploadToStorage(
        {
          buffer,
          mimetype: 'image/png',
        },
        'medicines'
      );

      // Simpan URL foto dan bersihkan deskripsi donatur.
      const [result] = await db.query(
        `UPDATE db_mtc_medicine
         SET image_url = ?,
             description = CASE
               WHEN description ILIKE 'Donatur:%'
               THEN NULL
               ELSE description
             END,
             updated_at = NOW()
         WHERE id = ?
           AND image_url IS NULL`,
        [uploaded.url, item.id]
      );

      if (result.affectedRows > 0) {
        console.log('BERHASIL!');
        console.log('Nama:', item.name);
        console.log('URL:', uploaded.url);
      } else {
        console.log(
          'PERINGATAN: Database tidak berubah. Periksa data obat.'
        );
      }
    }

    console.log('\n================================');
    console.log('MIGRASI SELESAI');
    console.log('================================');
  } catch (error) {
    console.error('\nMIGRASI GAGAL:', error.message);
    process.exitCode = 1;
  } finally {
    await db.end();
  }
}

migrate();
