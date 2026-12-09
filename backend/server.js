
require('dotenv').config();

const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

// ========================================
// CEK KONFIGURASI ENV
// ========================================

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET belum diisi di file .env');
  process.exit(1);
}

// ========================================
// PERSIAPAN FOLDER UPLOAD
// ========================================

const publicUploadsDir = path.join(
  __dirname,
  'public',
  'uploads'
);

const rootUploadsDir = path.join(
  __dirname,
  'uploads'
);

fs.mkdirSync(
  path.join(publicUploadsDir, 'avatars'),
  { recursive: true }
);

fs.mkdirSync(
  path.join(rootUploadsDir, 'avatars'),
  { recursive: true }
);

// ========================================
// INISIALISASI EXPRESS
// ========================================

const app = express();

app.use(
  helmet({
    crossOriginResourcePolicy: {
      policy: 'cross-origin'
    }
  })
);

// ========================================
// CORS
// ========================================

const origins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: origins.length ? origins : true
  })
);

// ========================================
// MIDDLEWARE
// ========================================

app.use(express.json());

app.use(
  '/uploads',
  express.static(publicUploadsDir)
);

app.use(
  '/uploads',
  express.static(rootUploadsDir)
);

// ========================================
// HEALTH CHECK
// ========================================

app.get('/api/v1/health', (req, res) => {
  res.json({
    data: {
      status: 'ok'
    }
  });
});

// ========================================
// MEMUAT ROUTE API
// ========================================

const apiDir = path.join(
  __dirname,
  'routes',
  'api'
);

if (!fs.existsSync(apiDir)) {
  console.error('Folder routes/api tidak ditemukan:', apiDir);
  process.exit(1);
}

// Route umum dipasang pada /api/v1.
// admin.js tidak dimasukkan di sini karena
// akan dipasang khusus pada /api/v1/admin.

fs.readdirSync(apiDir)
  .filter((file) => {
    return file.endsWith('.js') && file !== 'admin.js';
  })
  .sort()
  .forEach((file) => {
    try {
      console.log(`Memuat route: ${file}`);

      const route = require(
        path.join(apiDir, file)
      );

      app.use('/api/v1', route);

      console.log(`Berhasil memuat: ${file}`);
    } catch (error) {
      console.error(`GAGAL MEMUAT ROUTE: ${file}`);
      console.error(error);
      throw error;
    }
  });

// ========================================
// ROUTE ADMIN
// ========================================

try {
  console.log('Memuat route: admin.js');

  const adminRoute = require(
    path.join(apiDir, 'admin.js')
  );

  app.use('/api/v1/admin', adminRoute);

  console.log('Berhasil memuat: admin.js');
} catch (error) {
  console.error('GAGAL MEMUAT ROUTE: admin.js');
  console.error(error);
  throw error;
}

// ========================================
// ENDPOINT TIDAK DITEMUKAN
// ========================================

app.use((req, res) => {
  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: 'Endpoint tidak ditemukan.'
    }
  });
});

// ========================================
// ERROR HANDLER
// ========================================

app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: {
        code: 'INVALID_JSON',
        message: 'Format JSON tidak valid.'
      }
    });
  }

  if (err.type === 'entity.too.large') {
    return res.status(413).json({
      error: {
        code: 'PAYLOAD_TOO_LARGE',
        message: 'Data yang dikirim terlalu besar.'
      }
    });
  }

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

  console.error('SERVER ERROR:', err);

  res.status(500).json({
    error: {
      code: 'SERVER_ERROR',
      message: 'Terjadi kesalahan pada server.'
    }
  });
});

// ========================================
// MENJALANKAN SERVER
// ========================================

const port = process.env.PORT || 3000;

app.listen(port, () => {
  console.log(`API berjalan di http://localhost:${port}`);
});
