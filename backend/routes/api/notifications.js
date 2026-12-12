
const router = require('express').Router();
const db = require('../../db');
const { requireLogin } = require('../../middleware/auth');
const { wrap } = require('../../lib/util');

// Ambil notifikasi milik akun yang sedang login
router.get('/notifications', requireLogin, wrap(async (req, res) => {
  const [rows] = await db.query(
    `SELECT *
     FROM db_mtc_notification
     WHERE user_id = ?
     ORDER BY created_at DESC
     LIMIT 50`,
    [req.user.id]
  );

  const unread = rows.filter(r => !r.is_read).length;

  res.json({
    data: {
      unread,
      items: rows
    }
  });
}));

// Tandai satu notifikasi sebagai sudah dibaca
router.patch('/notifications/:id/read', requireLogin, wrap(async (req, res) => {
  const [result] = await db.query(
    `UPDATE db_mtc_notification
     SET is_read = 1
     WHERE id = ? AND user_id = ?`,
    [req.params.id, req.user.id]
  );

  if (!result.affectedRows) {
    return res.status(404).json({
      message: 'Notifikasi tidak ditemukan.'
    });
  }

  res.json({
    data: {
      message: 'Notifikasi berhasil ditandai dibaca.'
    }
  });
}));

// Tandai semua notifikasi sebagai sudah dibaca
router.patch('/notifications/read-all', requireLogin, wrap(async (req, res) => {
  await db.query(
    `UPDATE db_mtc_notification
     SET is_read = 1
     WHERE user_id = ?`,
    [req.user.id]
  );

  res.json({
    data: {
      message: 'Semua notifikasi ditandai dibaca.'
    }
  });
}));

module.exports = router;
