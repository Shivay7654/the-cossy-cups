// ============================================
// QR Controller — QR code generation for tables
// ============================================
// Now uses Firestore via TableService instead of Mongoose.

const TableService = require('../services/tableService');
const { generateQRDataURL, generateQRBuffer } = require('../utils/qrGenerator');
const logger = require('../utils/logger');

/**
 * POST /api/admin/qr/generate
 * Generate QR codes for a given number of tables
 */
exports.generateQRCodes = async (req, res, next) => {
  try {
    const { numberOfTables } = req.body;
    const num = parseInt(numberOfTables);

    if (!num || num < 1 || num > 100) {
      return res.status(400).json({
        success: false,
        message: 'Number of tables must be between 1 and 100'
      });
    }

    const domain = process.env.DOMAIN || 'http://localhost:5000';
    const tables = [];

    for (let i = 1; i <= num; i++) {
      const { dataUrl, url } = await generateQRDataURL(i, domain);

      // Upsert table record in Firestore
      await TableService.findOneAndUpdate(
        { tableNumber: i },
        {
          tableNumber: i,
          qrCodeUrl: url,
          qrCodeImage: dataUrl,
          isActive: true
        },
        { upsert: true, new: true }
      );

      tables.push({
        tableNumber: i,
        url,
        qrCodeImage: dataUrl
      });
    }

    logger.info(`QR codes generated for ${num} tables`);

    res.json({
      success: true,
      message: `QR codes generated for ${num} tables`,
      data: tables
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/admin/qr/tables
 * Get all tables with QR codes
 */
exports.getTables = async (req, res, next) => {
  try {
    const tables = await TableService.find(
      { isActive: true },
      { sort: { tableNumber: 1 } }
    );

    res.json({
      success: true,
      data: tables
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/admin/qr/:tableNumber/download
 * Download QR code as PNG for a specific table
 */
exports.downloadQR = async (req, res, next) => {
  try {
    const tableNumber = parseInt(req.params.tableNumber);
    const domain = process.env.DOMAIN || 'http://localhost:5000';

    const { buffer } = await generateQRBuffer(tableNumber, domain);

    res.set({
      'Content-Type': 'image/png',
      'Content-Disposition': `attachment; filename="table-${tableNumber}-qr.png"`,
      'Content-Length': buffer.length
    });

    res.send(buffer);
  } catch (error) {
    next(error);
  }
};
