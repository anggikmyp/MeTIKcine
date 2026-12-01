const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');

function signToken(user) {
  return jwt.sign(
    {
      id: user.id,
      name: user.name,
      email: user.email,
      nim: user.nim,
      role: user.role,
    },
    process.env.JWT_SECRET,
    { expiresIn: '8h' }
  );
}

async function login(req, res) {
  try {
    const { identifier, email, password } = req.body || {};
    const loginId = (identifier || email || '').trim().toLowerCase();

    if (!loginId || !password) {
      return res.status(400).json({
        error: { code: 'BAD_REQUEST', message: 'Identifier dan password wajib diisi.' },
      });
    }

    const [rows] = await db.query(
      'SELECT id, name, email, nim, password_hash, role FROM db_mtc_users WHERE LOWER(email) = ? OR nim = ? LIMIT 1',
      [loginId, identifier || loginId]
    );

    const user = rows[0];
    if (!user || !user.password_hash) {
      return res.status(401).json({
        error: { code: 'UNAUTHORIZED', message: 'Email/NIM atau password salah.' },
      });
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({
        error: { code: 'UNAUTHORIZED', message: 'Email/NIM atau password salah.' },
      });
    }

    const token = signToken(user);
    return res.status(200).json({
      data: {
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          nim: user.nim,
          role: user.role,
        },
      },
    });
  } catch (err) {
    return res.status(500).json({
      error: { code: 'INTERNAL_ERROR', message: err.message },
    });
  }
}

async function register(req, res) {
  try {
    const { name, email, nim, phone, password } = req.body || {};
    const cleanEmail = (email || '').trim().toLowerCase();

    if (!name || !cleanEmail || !password) {
      return res.status(400).json({
        error: { code: 'BAD_REQUEST', message: 'Nama, email, dan password wajib diisi.' },
      });
    }

    const allowedDomain = (process.env.ALLOWED_EMAIL_DOMAIN || '').trim().toLowerCase();
    if (allowedDomain && !cleanEmail.endsWith(`@${allowedDomain}`)) {
      return res.status(400).json({
        error: {
          code: 'INVALID_EMAIL_DOMAIN',
          message: `Email harus menggunakan domain @${allowedDomain}.`,
        },
      });
    }

    const [existing] = await db.query(
      'SELECT id FROM db_mtc_users WHERE LOWER(email) = ? OR (nim IS NOT NULL AND nim = ?) LIMIT 1',
      [cleanEmail, nim || null]
    );
    if (existing.length > 0) {
      return res.status(409).json({
        error: { code: 'CONFLICT', message: 'Email atau NIM sudah terdaftar.' },
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const [result] = await db.query(
      "INSERT INTO db_mtc_users (name, email, nim, phone, password_hash, role) VALUES (?, ?, ?, ?, ?, 'mahasiswa')",
      [name.trim(), cleanEmail, nim || null, phone || null, passwordHash]
    );

    const newUser = {
      id: result.insertId,
      name: name.trim(),
      email: cleanEmail,
      nim: nim || null,
      role: 'mahasiswa',
    };

    const token = signToken(newUser);
    return res.status(201).json({
      data: { token, user: newUser },
    });
  } catch (err) {
    return res.status(500).json({
      error: { code: 'INTERNAL_ERROR', message: err.message },
    });
  }
}

async function me(req, res) {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({
        error: { code: 'UNAUTHORIZED', message: 'Silakan login terlebih dahulu.' },
      });
    }

    const [rows] = await db.query(
      'SELECT id, name, email, nim, role FROM db_mtc_users WHERE id = ? LIMIT 1',
      [req.user.id]
    );

    if (!rows[0]) {
      return res.status(404).json({
        error: { code: 'NOT_FOUND', message: 'User tidak ditemukan.' },
      });
    }

    return res.status(200).json({ data: rows[0] });
  } catch (err) {
    return res.status(500).json({
      error: { code: 'INTERNAL_ERROR', message: err.message },
    });
  }
}

module.exports = { login, register, me };