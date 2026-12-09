require('dotenv').config();
const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET belum diisi di file .env');
  process.exit(1);
}

const publicUploadsDir = path.join(__dirname, 'public', 'uploads');
const rootUploadsDir = path.join(__dirname, 'uploads');
fs.mkdirSync(path.join(publicUploadsDir, 'avatars'), { recursive: true });
fs.mkdirSync(path.join(rootUploadsDir, 'avatars'), { recursive: true });

const app = express();
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
const origins = (process.env.CORS_ORIGIN || '').split(',').map(s => s.trim()).filter(Boolean);
app.use(cors({ origin: origins.length ? origins : true }));
app.use(express.json());
app.use('/uploads', express.static(publicUploadsDir));
app.use('/uploads', express.static(rootUploadsDir));

app.get('/api/v1/health', (req, res) => res.json({ data: { status: 'ok' } }));

const apiDir = path.join(__dirname, 'routes', 'api');
fs.readdirSync(apiDir)
  .filter((f) => f.endsWith('.js'))
  .sort()
  .forEach((f) => app.use('/api/v1', require(path.join(apiDir, f))));

app.use('/api/v1/admin', require('./routes/api/admin'));

app.use((req, res) =>
  res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Endpoint tidak ditemukan.' } }));

app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: { code: 'INVALID_JSON', message: 'Format JSON tidak valid.' } });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: { code: 'PAYLOAD_TOO_LARGE', message: 'Data yang dikirim terlalu besar.' } });
  }
  if (err.user) {
    return res.status(err.status || 400).json({
      error: { code: err.code || 'BAD_REQUEST', message: err.message, ...(err.details && { details: err.details }) },
    });
  }
  console.error(err);
  res.status(500).json({ error: { code: 'SERVER_ERROR', message: 'Terjadi kesalahan pada server.' } });
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`API berjalan di http://localhost:${port}`));
