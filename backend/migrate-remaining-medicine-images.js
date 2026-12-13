
const fs = require('fs');
const path = require('path');

const db = require('./db');
const { uploadToStorage } = require('./lib/upload');

const images = [
  {
    id: 5,
    name: 'Obat ID 5',
    filename: '372d4232f4dd445b.png',
  },
  {
    id: 8,
    name: 'Obat ID 8',
    filename: '9904152886bae942.png',
  },
];

async function migrate() {
  try {
    for (const item of images) {
      console.log(`\nMemproses ${item.name}`);

      const filePath = path.join(
        __dirname,
        'public',
        'uploads',
        item.filename
      );

      if (!fs.existsSync(filePath)) {
        console.log('File tidak ditemukan, dilewati.');
        continue;
      }

      const [rows] = await db.query(
        `SELECT id, name, image_url
         FROM db_mtc_medicine
         WHERE id = ?`,
        [item.id]
      );

      const medicine = rows[0];

      if (!medicine) {
        console.log('Data obat tidak ditemukan.');
        continue;
      }

      if (
        medicine.image_url &&
        !medicine.image_url.startsWith('/uploads/')
      ) {
        console.log('Foto sudah menggunakan URL Storage. Dilewati.');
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

      const [result] = await db.query(
        `UPDATE db_mtc_medicine
         SET image_url = ?,
             updated_at = NOW()
         WHERE id = ?
           AND (
             image_url IS NULL
             OR image_url LIKE '/uploads/%'
           )`,
        [uploaded.url, item.id]
      );

      if (result.affectedRows > 0) {
        console.log('BERHASIL:', medicine.name);
        console.log('URL:', uploaded.url);
      } else {
        console.log('Database tidak berubah. Periksa kembali.');
      }
    }

    console.log('\nMigrasi dua foto selesai.');
  } catch (error) {
    console.error('MIGRASI GAGAL:', error.message);
    process.exitCode = 1;
  } finally {
    await db.end();
  }
}

migrate();
