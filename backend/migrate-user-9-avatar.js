
const path = require('path');
const fs = require('fs');

// Load database configuration first.
const db = require('./db');
const {
  uploadToStorage,
  removeStorageFile,
} = require('./lib/upload');

const USER_ID = 9;
const OLD_AVATAR = '/uploads/avatars/user-9-1797078593262.png';

const avatarPath = path.join(
  __dirname,
  'public',
  'uploads',
  'avatars',
  'user-9-1797078593262.png'
);

async function migrate() {
  let uploaded = null;
  let databaseUpdated = false;

  try {
    if (!fs.existsSync(avatarPath)) {
      throw new Error('File avatar lokal tidak ditemukan.');
    }

    // Pastikan avatar akun belum berubah.
    const [users] = await db.query(
      'SELECT id, avatar FROM db_mtc_users WHERE id = ?',
      [USER_ID]
    );

    if (!users.length) {
      throw new Error('Akun dengan ID 9 tidak ditemukan.');
    }

    if (users[0].avatar !== OLD_AVATAR) {
      throw new Error(
        'Avatar database sudah berubah. Migrasi dibatalkan.'
      );
    }

    const file = {
      buffer: fs.readFileSync(avatarPath),
      originalname: path.basename(avatarPath),
      mimetype: 'image/png',
    };

    console.log('Mengunggah avatar ke Supabase Storage...');

    uploaded = await uploadToStorage(file, 'avatars');

    if (!uploaded || !uploaded.url) {
      throw new Error('Upload gagal: URL Supabase tidak ditemukan.');
    }

    console.log('Upload berhasil.');

    const [result] = await db.query(
      `UPDATE db_mtc_users
       SET avatar = ?
       WHERE id = ? AND avatar = ?`,
      [uploaded.url, USER_ID, OLD_AVATAR]
    );

    if (result.affectedRows !== 1) {
      throw new Error('Database tidak berhasil diperbarui.');
    }

    databaseUpdated = true;

    console.log('\nMIGRASI BERHASIL');
    console.log('User ID:', USER_ID);
    console.log('Avatar baru:', uploaded.url);
    console.log('\nFile lokal tetap dipertahankan.');
  } catch (error) {
    console.error('\nMIGRASI GAGAL:', error.message);

    if (uploaded?.path && !databaseUpdated) {
      try {
        await removeStorageFile(uploaded.path);
        console.log('File hasil upload dibersihkan.');
      } catch (cleanupError) {
        console.error(
          'Peringatan: file hasil upload belum berhasil dibersihkan:',
          cleanupError.message
        );
      }
    }

    process.exitCode = 1;
  } finally {
    await db.end();
  }
}

migrate();
