// Pintu masuk semua endpoint admin (dipasang di /api/v1/admin oleh server.js).
// 1) Semua route di bawah ini otomatis wajib login sebagai admin.
// 2) Semua file *.js lain di folder ini otomatis dipasang. Backend A dan B tinggal
//    membuat file baru (mis. transactions.js), tidak perlu mengedit file ini.
const fs = require('fs');
const path = require('path');
const router = require('express').Router();
const { requireRole } = require('../../../middleware/auth');

router.use(requireRole('admin'));

fs.readdirSync(__dirname)
  .filter((f) => f.endsWith('.js') && f !== 'index.js')
  .sort()
  .forEach((f) => router.use(require(path.join(__dirname, f))));

module.exports = router;