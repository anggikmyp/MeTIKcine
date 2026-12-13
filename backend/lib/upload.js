
const crypto = require('crypto');
const multer = require('multer');
const { apiError } = require('./api');
const { supabase, STORAGE_BUCKET } = require('./supabase');

const EXTENSIONS = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 2 * 1024 * 1024,
  },
  fileFilter: (req, file, cb) => {
    if (
      ['image/png', 'image/jpeg', 'image/webp'].includes(file.mimetype)
    ) {
      return cb(null, true);
    }

    cb(
      apiError(
        'Format gambar harus JPG, PNG, atau WEBP.',
        400,
        'UPLOAD_ERROR'
      )
    );
  },
});

// Middleware upload gambar dengan field form "image".
exports.uploadImage = (req, res, next) => {
  upload.single('image')(req, res, (err) => {
    if (!err) return next();

    if (err.code === 'LIMIT_FILE_SIZE') {
      return next(
        apiError(
          'Ukuran gambar maksimal 2 MB.',
          400,
          'UPLOAD_ERROR'
        )
      );
    }

    next(err);
  });
};

// Upload file dari memoryStorage ke Supabase Storage.
exports.uploadToStorage = async (file, folder) => {
  if (!file || !file.buffer) {
    throw new Error('File gambar tidak ditemukan atau tidak valid.');
  }

  const extension = EXTENSIONS[file.mimetype];

  if (!extension) {
    throw apiError(
      'Format gambar tidak didukung.',
      400,
      'UPLOAD_ERROR'
    );
  }

  const safeFolder = String(folder || 'general')
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '');

  if (!safeFolder) {
    throw new Error('Folder penyimpanan tidak valid.');
  }

  const filename =
    `${crypto.randomBytes(16).toString('hex')}${extension}`;

  const objectPath = `${safeFolder}/${filename}`;

  const { error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(objectPath, file.buffer, {
      contentType: file.mimetype,
      cacheControl: '3600',
      upsert: false,
    });

  if (error) {
    console.error(
      'Supabase Storage upload error:',
      error.message
    );

    throw new Error('Gagal mengunggah gambar ke penyimpanan.');
  }

  const { data } = supabase.storage
    .from(STORAGE_BUCKET)
    .getPublicUrl(objectPath);

  if (!data || !data.publicUrl) {
    await supabase.storage
      .from(STORAGE_BUCKET)
      .remove([objectPath]);

    throw new Error('Gagal mendapatkan URL gambar.');
  }

  return {
    url: data.publicUrl,
    path: objectPath,
  };
};

// Hapus gambar hanya jika berasal dari bucket aplikasi.
exports.removeStorageFile = async (urlOrPath) => {
  if (!urlOrPath || typeof urlOrPath !== 'string') {
    return false;
  }

  let objectPath = '';

  if (
    urlOrPath.startsWith('http://') ||
    urlOrPath.startsWith('https://')
  ) {
    try {
      const parsed = new URL(urlOrPath);

      const prefix =
        `/storage/v1/object/public/${STORAGE_BUCKET}/`;

      if (!parsed.pathname.startsWith(prefix)) {
        return false;
      }

      objectPath = decodeURIComponent(
        parsed.pathname.slice(prefix.length)
      );
    } catch {
      return false;
    }
  } else {
    // Jangan menghapus file lokal lama.
    if (
      urlOrPath.startsWith('/uploads/') ||
      urlOrPath.startsWith('uploads/')
    ) {
      return false;
    }

    objectPath = urlOrPath.replace(/^\/+/, '');
  }

  if (
    !objectPath ||
    objectPath.includes('..') ||
    objectPath.startsWith('/')
  ) {
    return false;
  }

  const { error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .remove([objectPath]);

  if (error) {
    console.error(
      'Supabase Storage delete error:',
      error.message
    );

    return false;
  }

  return true;
};
