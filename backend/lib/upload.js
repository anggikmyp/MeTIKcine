// Upload gambar obat. Field form: "image". Maks 2 MB, format JPG/PNG/WEBP.
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const multer = require('multer');
const { apiError } = require('./api');

const UPLOAD_DIR = path.join(__dirname, '..', 'public', 'uploads');
const EXT = { 'image/png': '.png', 'image/jpeg': '.jpg', 'image/webp': '.webp' };

const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (req, file, cb) => cb(null, crypto.randomBytes(8).toString('hex') + EXT[file.mimetype]),
  }),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) =>
    EXT[file.mimetype]
      ? cb(null, true)
      : cb(apiError('Format gambar harus JPG, PNG, atau WEBP.', 400, 'UPLOAD_ERROR')),
});

// Request JSON biasa (tanpa gambar) tetap lolos: multer mengabaikan request non-multipart.
exports.uploadImage = (req, res, next) =>
  upload.single('image')(req, res, (err) => {
    if (!err) return next();
    if (err.code === 'LIMIT_FILE_SIZE') return next(apiError('Ukuran gambar maksimal 2 MB.', 400, 'UPLOAD_ERROR'));
    next(err);
  });

// Path yang disimpan di database (relatif; frontend yang menambah alamat server di depannya)
exports.imageUrl = (file) => (file ? '/uploads/' + file.filename : null);

exports.removeFile = (url) => {
  if (url && url.startsWith('/uploads/')) {
    fs.unlink(path.join(__dirname, '..', 'public', url), () => {});
  }
};