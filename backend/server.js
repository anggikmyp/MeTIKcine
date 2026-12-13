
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
  console.error('JWT_SECRET belum diisi.');
  process.exit(1);
}

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL belum diisi.');
  process.exit(1);
}

// ============================================================
// PERSIAPAN FOLDER UPLOAD LOKAL
// ============================================================

const publicUploadsDir = path.join(__dirname, 'public', 'uploads');
const rootUploadsDir = path.join(__dirname, 'uploads');

// Folder lokal hanya digunakan saat development.
// Upload baru menggunakan Supabase Storage.
if (!process.env.VERCEL) {
  fs.mkdirSync(path.join(publicUploadsDir, 'avatars'), {
    recursive: true,
  });

  fs.mkdirSync(path.join(rootUploadsDir, 'avatars'), {
    recursive: true,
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
      policy: 'cross-origin',
    },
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
    credentials: true,
  })
);

// ============================================================
// MIDDLEWARE
// ============================================================

app.use(express.json({ limit: '10mb' }));

app.use(
  express.urlencoded({
    extended: true,
    limit: '10mb',
  })
);

// ============================================================
// STATIC FILE UPLOAD
// Untuk file lokal lama saat development.
// Upload baru menggunakan Supabase Storage.
// ============================================================

if (!process.env.VERCEL) {
  app.use('/uploads', express.static(publicUploadsDir));
  app.use('/uploads', express.static(rootUploadsDir));
}

// ============================================================
// HEALTH CHECK
// GET /api/v1/health
// ============================================================

app.get('/api/v1/health', (req, res) => {
  res.json({
    data: {
      status: 'ok',
      message: 'MeTIKcine API berjalan.',
      database: 'PostgreSQL Supabase',
    },
  });
});

// ============================================================
// MEMUAT ROUTE API
// Menggunakan require statis agar mudah dideteksi Vercel.
// ============================================================

const apiDir = path.join(__dirname, 'routes', 'api');

if (!fs.existsSync(apiDir)) {
  console.error('Folder routes/api tidak ditemukan:', apiDir);
  process.exit(1);
}

console.log('\n================================');
console.log('MEMUAT ROUTE API METIKCINE');
console.log('================================');

const routeModules = [
  {
    file: 'admin-transactions.js',
    load: () => require('./routes/api/admin-transactions.js'),
  },
  {
    file: 'auth.js',
    load: () => require('./routes/api/auth.js'),
  },
  {
    file: 'donations.js',
    load: () => require('./routes/api/donations.js'),
  },
  {
    file: 'mahasiswaRoutes.js',
    load: () => require('./routes/api/mahasiswaRoutes.js'),
  },
  {
    file: 'medicines.js',
    load: () => require('./routes/api/medicines.js'),
  },
  {
    file: 'notifications.js',
    load: () => require('./routes/api/notifications.js'),
  },
  {
    file: 'transactions.js',
    load: () => require('./routes/api/transactions.js'),
  },
];

// Memuat semua route API.
for (const item of routeModules) {
  try {
    const route = item.load();

    if (typeof route !== 'function') {
      throw new Error(
        `${item.file} tidak mengekspor Express Router yang valid.`
      );
    }

    app.use('/api/v1', route);

    console.log(`Berhasil memuat: ${item.file}`);
  } catch (error) {
    console.error(`Gagal memuat route: ${item.file}`);
    console.error(error);

    process.exit(1);
  }
}

// ============================================================
// ROUTE ADMIN
// ============================================================

try {
  const adminRoute = require('./routes/api/admin.js');

  if (typeof adminRoute !== 'function') {
    throw new Error(
      'admin.js tidak mengekspor Express Router yang valid.'
    );
  }

  app.use('/api/v1/admin', adminRoute);

  console.log('Berhasil memuat: admin.js');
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
      message: 'Endpoint tidak ditemukan.',
    },
  });
});

// ============================================================
// ERROR HANDLER
// ============================================================

app.use((err, req, res, next) => {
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

  // JSON tidak valid.
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: {
        code: 'INVALID_JSON',
        message: 'Format JSON tidak valid.',
      },
    });
  }

  // Payload terlalu besar.
  if (err.type === 'entity.too.large') {
    return res.status(413).json({
      error: {
        code: 'PAYLOAD_TOO_LARGE',
        message: 'Data yang dikirim terlalu besar.',
      },
    });
  }

  // Error upload Multer.
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({
      error: {
        code: 'UPLOAD_ERROR',
        message: 'Ukuran gambar terlalu besar.',
      },
    });
  }

  // Error aplikasi dari helper fail().
  if (err.user) {
    return res.status(err.status || 400).json({
      error: {
        code: err.code || 'BAD_REQUEST',
        message: err.message,
        ...(err.details && {
          details: err.details,
        }),
      },
    });
  }

  // Error server lainnya.
  return res.status(500).json({
    error: {
      code: 'SERVER_ERROR',
      message: 'Terjadi kesalahan pada server.',
    },
  });
});

// ============================================================
// MENJALANKAN SERVER LOKAL
// Vercel akan menggunakan Express app yang diekspor.
// ============================================================

const PORT = process.env.PORT || 3000;

let server = null;

if (!process.env.VERCEL) {
  server = app.listen(PORT, () => {
    console.log('================================');
    console.log('       METIKCINE BACKEND');
    console.log('================================');
    console.log(`API      : http://localhost:${PORT}/api/v1`);
    console.log(`Health   : http://localhost:${PORT}/api/v1/health`);
    console.log('Database : Supabase PostgreSQL');
    console.log('Status   : SERVER BERJALAN');
    console.log('================================');
  });
}

// ============================================================
// EXPORT EXPRESS APP
// ============================================================

module.exports = app;

// ============================================================
// PENANGANAN ERROR SERVER LOKAL
// ============================================================

if (server) {
  process.on('unhandledRejection', (reason) => {
    console.error('\nUNHANDLED REJECTION:', reason);
  });

  process.on('uncaughtException', (error) => {
    console.error('\nUNCAUGHT EXCEPTION:', error);

    server.close(() => {
      process.exit(1);
    });
  });
}
