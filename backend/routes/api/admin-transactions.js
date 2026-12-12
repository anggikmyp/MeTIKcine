
const router = require('express').Router();
const db = require('../../db');
const { requireRole } = require('../../middleware/auth');
const { notify } = require('../../lib/notify');

// ========================================
// MIDDLEWARE ADMIN
// ========================================

router.use(
  '/admin/transactions',
  ...requireRole('admin')
);

// ========================================
// GET DATA PENGAJUAN DAN PENGEMBALIAN
// ========================================

router.get('/admin/transactions', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        t.id,
        t.user_id,
        t.medicine_id,
        t.type,
        t.qty,
        t.reason,
        t.pickup_date,
        t.due_date,
        t.status,
        t.return_requested,
        t.return_condition,
        t.admin_note,
        t.created_at,
        t.updated_at,

        u.name AS user_name,
        u.nim,
        u.class_name,
        u.phone,
        u.email,

        m.name AS medicine_name,
        m.image_url,
        m.stock

      FROM db_mtc_transaction t

      LEFT JOIN db_mtc_users u
        ON u.id = t.user_id

      LEFT JOIN db_mtc_medicine m
        ON m.id = t.medicine_id

      ORDER BY t.created_at DESC
    `);

    const submissions = rows.map((item) => ({
      ...item,
      nama: item.user_name,
      obat: item.medicine_name,
      jumlah: item.qty,
      alasan: item.reason,
      tanggal: item.pickup_date || item.created_at,
      kelas: item.class_name,
      foto: item.image_url,
    }));

    const returns = rows
      .filter((item) => (
        item.type === 'pinjam' &&
        (
          Number(item.return_requested) === 1 ||
          item.status === 'dikembalikan'
        )
      ))
      .map((item) => ({
        ...item,
        nama: item.user_name,
        obat: item.medicine_name,
        jumlah: item.qty,
        kondisi: item.return_condition || '',
        tanggal:
          item.due_date ||
          item.pickup_date ||
          item.created_at,
        kelas: item.class_name,
        foto: item.image_url,
      }));

    return res.json({
      success: true,
      data: {
        submissions,
        returns,
      },
    });
  } catch (error) {
    console.error('Gagal mengambil transaksi admin:', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil data transaksi.',
    });
  }
});

// ========================================
// SETUJUI / TOLAK PENGAJUAN
// PUT /api/v1/admin/transactions/:id
// ========================================

router.put('/admin/transactions/:id', async (req, res) => {
  const id = Number(req.params.id);

  const status = String(
    req.body?.status || ''
  ).toLowerCase();

  const adminNote = String(
    req.body?.admin_note ??
    req.body?.note ??
    req.body?.catatan ??
    ''
  ).trim();

  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({
      message: 'ID transaksi tidak valid.',
    });
  }

  if (!['disetujui', 'ditolak'].includes(status)) {
    return res.status(400).json({
      message: 'Status pengajuan tidak valid.',
    });
  }

  let connection;

  try {
    connection = await db.getConnection();

    await connection.beginTransaction();

    const [transactions] = await connection.query(
      `SELECT
         t.*,
         m.name AS medicine_name
       FROM db_mtc_transaction t
       LEFT JOIN db_mtc_medicine m
         ON m.id = t.medicine_id
       WHERE t.id = ?
       FOR UPDATE OF t`,
      [id]
    );

    if (transactions.length === 0) {
      await connection.rollback();

      return res.status(404).json({
        message: 'Pengajuan tidak ditemukan.',
      });
    }

    const transaction = transactions[0];

    if (transaction.status !== 'menunggu') {
      await connection.rollback();

      return res.status(400).json({
        message: 'Pengajuan sudah diproses sebelumnya.',
      });
    }

    if (status === 'disetujui') {
      const [stockResult] = await connection.query(
        `UPDATE db_mtc_medicine
         SET stock = stock - ?
         WHERE id = ?
           AND stock >= ?`,
        [
          transaction.qty,
          transaction.medicine_id,
          transaction.qty,
        ]
      );

      if (stockResult.affectedRows === 0) {
        await connection.rollback();

        return res.status(400).json({
          message: 'Stok obat tidak mencukupi.',
        });
      }
    }

    await connection.query(
      `UPDATE db_mtc_transaction
       SET status = ?,
           admin_note = ?
       WHERE id = ?`,
      [status, adminNote || null, id]
    );

    const namaObat = transaction.medicine_name || 'Item medis';

    const notificationTitle =
      status === 'disetujui'
        ? 'Pengajuan Obat Disetujui'
        : 'Pengajuan Obat Ditolak';

    const notificationBody =
      status === 'disetujui'
        ? `Pengajuan ${namaObat} sebanyak ${transaction.qty} item telah disetujui admin.`
        : `Pengajuan ${namaObat} sebanyak ${transaction.qty} item ditolak admin.`;

    await notify(
      transaction.user_id,
      notificationTitle,
      adminNote
        ? `${notificationBody} Catatan admin: ${adminNote}`
        : notificationBody,
      connection
    );

    await connection.commit();

    return res.json({
      success: true,
      message:
        status === 'disetujui'
          ? 'Pengajuan berhasil disetujui dan mahasiswa telah diberi notifikasi.'
          : 'Pengajuan berhasil ditolak dan mahasiswa telah diberi notifikasi.',
      data: {
        id,
        status,
        admin_note: adminNote || null,
      },
    });
  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error('Rollback error:', rollbackError);
      }
    }

    console.error('Gagal memproses pengajuan:', error);

    return res.status(500).json({
      message: 'Terjadi kesalahan saat memproses pengajuan.',
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
});

// ========================================
// SETUJUI / TOLAK PENGEMBALIAN
// PUT /api/v1/admin/transactions/:id/return
// ========================================

router.put(
  '/admin/transactions/:id/return',
  async (req, res) => {
    const id = Number(req.params.id);

    const decision = String(
      req.body?.decision || ''
    ).toLowerCase();

    const condition = String(
      req.body?.condition || 'baik'
    ).toLowerCase();

    const adminNote = String(
      req.body?.admin_note ??
      req.body?.note ??
      req.body?.catatan ??
      ''
    ).trim();

    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({
        message: 'ID transaksi tidak valid.',
      });
    }

    if (!['approve', 'reject'].includes(decision)) {
      return res.status(400).json({
        message: 'Keputusan pengembalian tidak valid.',
      });
    }

    if (!['baik', 'rusak'].includes(condition)) {
      return res.status(400).json({
        message: 'Kondisi barang tidak valid.',
      });
    }

    let connection;

    try {
      connection = await db.getConnection();

      await connection.beginTransaction();

      const [rows] = await connection.query(
        `SELECT *
         FROM db_mtc_transaction
         WHERE id = ?
         FOR UPDATE`,
        [id]
      );

      if (rows.length === 0) {
        await connection.rollback();

        return res.status(404).json({
          message: 'Data peminjaman tidak ditemukan.',
        });
      }

      const transaction = rows[0];

      if (
        transaction.type !== 'pinjam' ||
        Number(transaction.return_requested) !== 1
      ) {
        await connection.rollback();

        return res.status(400).json({
          message: 'Belum ada permintaan pengembalian untuk transaksi ini.',
        });
      }

      if (transaction.status !== 'diserahkan') {
        await connection.rollback();

        return res.status(400).json({
          message: 'Status peminjaman tidak memungkinkan pengembalian.',
        });
      }

      if (decision === 'approve') {
        await connection.query(
          `UPDATE db_mtc_transaction
           SET status = 'dikembalikan',
               return_requested = 0,
               return_condition = ?,
               admin_note = ?
           WHERE id = ?`,
          [condition, adminNote || null, id]
        );

        if (condition === 'baik') {
          await connection.query(
            `UPDATE db_mtc_medicine
             SET stock = stock + ?
             WHERE id = ?`,
            [transaction.qty, transaction.medicine_id]
          );
        }

        await notify(
          transaction.user_id,
          'Pengembalian Berhasil',
          condition === 'baik'
            ? `Pengembalian alat untuk transaksi #${id} telah disetujui. Barang diterima dalam kondisi baik.`
            : `Pengembalian alat untuk transaksi #${id} telah dikonfirmasi. Barang diterima dalam kondisi rusak. ${adminNote}`,
          connection
        );
      } else {
        await connection.query(
          `UPDATE db_mtc_transaction
           SET return_requested = 0,
               return_condition = NULL,
               admin_note = ?
           WHERE id = ?`,
          [
            adminNote || 'Pengembalian ditolak oleh Admin. Silakan hubungi admin untuk informasi lebih lanjut.',
            id,
          ]
        );

        await notify(
          transaction.user_id,
          'Pengembalian Belum Disetujui',
          adminNote ||
            `Pengajuan pengembalian untuk transaksi #${id} belum disetujui admin. Silakan hubungi admin.`,
          connection
        );
      }

      await connection.commit();

      return res.json({
        success: true,
        message:
          decision === 'approve'
            ? 'Pengembalian berhasil dikonfirmasi dan mahasiswa telah diberi notifikasi.'
            : 'Pengembalian ditolak dan mahasiswa telah diberi notifikasi.',
      });
    } catch (error) {
      if (connection) {
        try {
          await connection.rollback();
        } catch (rollbackError) {
          console.error('Rollback error:', rollbackError);
        }
      }

      console.error('Gagal memproses pengembalian:', error);

      return res.status(500).json({
        message: 'Terjadi kesalahan saat memproses pengembalian.',
      });
    } finally {
      if (connection) {
        connection.release();
      }
    }
  }
);

module.exports = router;
