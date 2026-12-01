const router = require('express').Router();
const db = require('../../db');
const { requireLogin } = require('../../middleware/auth');
const { wrap } = require('../../lib/util');

router.get('/notifications', requireLogin, wrap(async (req, res) => {
  const [rows] = await db.query(
    'SELECT * FROM db_mtc_notification WHERE user_id = ? ORDER BY created_at DESC LIMIT 50',
    [req.user.id]
  );
  const unread = rows.filter(r => !r.is_read).length;
  res.json({ data: { unread, items: rows } });
}));

router.patch('/notifications/read-all', requireLogin, wrap(async (req, res) => {
  await db.query('UPDATE db_mtc_notification SET is_read = 1 WHERE user_id = ?', [req.user.id]);
  res.json({ data: { message: 'Semua notifikasi ditandai dibaca.' } });
}));

module.exports = router;