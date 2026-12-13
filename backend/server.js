
require('dotenv').config();

const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

// ============================================================
// CEK KONFIGURASI ENV
// ============================================================

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET belum diisi di file .env');
  process.exit(1);
}

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL belum diisi di file .env');
  process.exit(1);
}

// ============================================================
// PERSIAPAN FOLDER UPLOAD
// ============================================================

const publicUploadsDir = path.join(__dirname, 'public', 'uploads');
const rootUploadsDir = path.join(__dirname, 'uploads');

// Folder upload lokal hanya dibuat saat menjalankan backend di komputer.
if (!process.env.VERCEL) {
  fs.mkdirSync(path.join(publicUploadsDir, 'avatars'), {
    recursive: true
  });

  fs.mkdirSync(path.join(rootUploadsDir, 'avatars'), {
    recursive: true
  });
}

// ============================================================
// INISIALISASI EXPRESS
// ============================================================

const app = express();

app.disable('x-powered-by');

app.use(
  helmet({
    crossOriginResourcePolicy: {
      policy: 'cross-origin'
    }
  })
);

// ============================================================
// CORS
// ============================================================

const origins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: origins.length ? origins : true,
    credentials: true
  })
);

// ============================================================
// MIDDLEWARE
// ============================================================

app.use(express.json({ limit: '10mb' }));

app.use(
  express.urlencoded({
    extended: true,
    limit: '10mb'
  })
);

// ============================================================
// STATIC FILE UPLOAD
// ============================================================

app.use('/uploads', express.static(publicUploadsDir));
app.use('/uploads', express.static(rootUploadsDir));

// ============================================================
// HEALTH CHECK
// ============================================================

app.get('/api/v1/health', (req, res) => {
  res.json({
    data: {
      status: 'ok',
      message: 'MeTIKcine API berjalan.',
      database: 'PostgreSQL Supabase'
    }
  });
});

// ============================================================
// MEMUAT ROUTE API
// ============================================================

const apiDir = path.join(__dirname, 'routes', 'api');

if (!fs.existsSync(apiDir)) {
  console.error('Folder routes/api tidak ditemukan:', apiDir);
  process.exit(1);
}

const routeFiles = fs.readdirSync(apiDir)
  .filter((file) => {
    return file.endsWith('.js') && file !== 'admin.js';
  })
  .sort();

console.log('\n================================');
console.log('MEMUAT ROUTE API METIKCINE');
console.log('================================');

for (const file of routeFiles) {
  try {
    const routePath = path.join(apiDir, file);
    const route = require(routePath);

    if (typeof route !== 'function') {
      throw new Error(
        `${file} tidak mengekspor Express Router yang valid.`
      );
    }

    app.use('/api/v1', route);

    console.log(`Berhasil memuat: ${file}`);
  } catch (error) {
    console.error(`Gagal memuat route: ${file}`);
    console.error(error);

    process.exit(1);
  }
}

// ============================================================
// ROUTE ADMIN
// ============================================================

try {
  const adminPath = path.join(apiDir, 'admin.js');

  if (fs.existsSync(adminPath)) {
    const adminRoute = require(adminPath);

    if (typeof adminRoute !== 'function') {
      throw new Error(
        'admin.js tidak mengekspor Express Router yang valid.'
      );
    }

    app.use('/api/v1/admin', adminRoute);

    console.log('Berhasil memuat: admin.js');
  } else {
    console.log('admin.js tidak ditemukan, dilewati.');
  }
} catch (error) {
  console.error('Gagal memuat route admin.js');
  console.error(error);

  process.exit(1);
}

console.log('================================\n');

// ============================================================
// ENDPOINT TIDAK DITEMUKAN
// ============================================================

app.use((req, res) => {
  console.warn('ENDPOINT NOT FOUND:', req.method, req.originalUrl);

  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: 'Endpoint tidak ditemukan.'
    }
  });
});

// ============================================================
// ERROR HANDLER
// ============================================================

app.use((err, req, res, next) => {
  // Logging detail untuk debugging
  console.error('\n========== DETAIL SERVER ERROR ==========');
  console.error('TIME:', new Date().toISOString());
  console.error('METHOD:', req.method);
  console.error('URL:', req.originalUrl);
  console.error('MESSAGE:', err.message);
  console.error('NAME:', err.name);
  console.error('CODE:', err.code);
  console.error('STATUS:', err.status);
  console.error('DETAIL:', err.detail);
  console.error('HINT:', err.hint);
  console.error('TABLE:', err.table);
  console.error('COLUMN:', err.column);
  console.error('CONSTRAINT:', err.constraint);
  console.error('STACK:', err.stack);
  console.error('==========================================\n');

  // JSON tidak valid
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: {
        code: 'INVALID_JSON',
        message: 'Format JSON tidak valid.'
      }
    });
  }

  // Payload terlalu besar
  if (err.type === 'entity.too.large') {
    return res.status(413).json({
      error: {
        code: 'PAYLOAD_TOO_LARGE',
        message: 'Data yang dikirim terlalu besar.'
      }
    });
  }

  // Error upload Multer
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({
      error: {
        code: 'UPLOAD_ERROR',
        message: 'Ukuran gambar terlalu besar.'
      }
    });
  }

  // Error aplikasi dari helper fail()
  if (err.user) {
    return res.status(err.status || 400).json({
      error: {
        code: err.code || 'BAD_REQUEST',
        message: err.message,
        ...(err.details && {
          details: err.details
        })
      }
    });
  }

  // Error server lainnya
  return res.status(500).json({
    error: {
      code: 'SERVER_ERROR',
      message: 'Terjadi kesalahan pada server.'
    }
  });
});

// ============================================================
// MENJALANKAN SERVER
// ============================================================

const PORT = process.env.PORT || 3000;

const server = app.listen(PORT, () => {
  console.log('================================');
  console.log('       METIKCINE BACKEND');
  console.log('================================');
  console.log(`API      : http://localhost:${PORT}/api/v1`);
  console.log(`Health   : http://localhost:${PORT}/api/v1/health`);
  console.log('Database : Supabase PostgreSQL');
  console.log('Status   : SERVER BERJALAN');
  console.log('================================');
});

// ============================================================
// PENANGANAN SERVER
// ============================================================

process.on('unhandledRejection', (reason) => {
  console.error('\nUNHANDLED REJECTION:', reason);
});

process.on('uncaughtException', (error) => {
  console.error('\nUNCAUGHT EXCEPTION:', error);

  server.close(() => {
    process.exit(1);
  });
});

module.exports = app;
