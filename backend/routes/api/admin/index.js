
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