// ============================================
// QR Code Generator — Creates QR codes for cafe tables
// ============================================
const QRCode = require('qrcode');

/**
 * Generate a QR code as a data URL (base64 PNG)
 * @param {number} tableNumber - The table number
 * @param {string} domain - The base domain URL
 * @returns {Promise<string>} Base64 data URL of the QR code
 */
async function generateQRDataURL(tableNumber, domain) {
  const url = `${domain}/order?table=${tableNumber}`;
  try {
    const dataUrl = await QRCode.toDataURL(url, {
      width: 400,
      margin: 2,
      color: {
        dark: '#1a1a2e',
        light: '#ffffff'
      },
      errorCorrectionLevel: 'H'
    });
    return { dataUrl, url };
  } catch (error) {
    console.error(`Failed to generate QR for table ${tableNumber}:`, error);
    throw error;
  }
}

/**
 * Generate QR code as a buffer (for saving as file)
 * @param {number} tableNumber - The table number
 * @param {string} domain - The base domain URL
 * @returns {Promise<Buffer>} PNG buffer
 */
async function generateQRBuffer(tableNumber, domain) {
  const url = `${domain}/order?table=${tableNumber}`;
  try {
    const buffer = await QRCode.toBuffer(url, {
      width: 600,
      margin: 3,
      color: {
        dark: '#1a1a2e',
        light: '#ffffff'
      },
      errorCorrectionLevel: 'H'
    });
    return { buffer, url };
  } catch (error) {
    console.error(`Failed to generate QR buffer for table ${tableNumber}:`, error);
    throw error;
  }
}

module.exports = { generateQRDataURL, generateQRBuffer };
