// ============================================
// Mailer Utility — Send email alerts for low stock
// ============================================
const nodemailer = require('nodemailer');

// Create reusable transporter
let transporter = null;

function getTransporter() {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.EMAIL_PORT) || 587,
      secure: false, // true for 465, false for other ports
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
      }
    });
  }
  return transporter;
}

/**
 * Send low stock alert email to admin
 * @param {Object} product - Product that's low on stock
 */
async function sendLowStockAlert(product) {
  // Skip in development if email is not configured
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.log(`[MAILER] Low stock alert (email not configured): ${product.name} — ${product.currentStock} remaining (threshold: ${product.minStockThreshold})`);
    return;
  }

  try {
    const mailOptions = {
      from: `"The Cosy Cup Alerts" <${process.env.EMAIL_USER}>`,
      to: process.env.LOW_STOCK_ALERT_EMAIL || process.env.ADMIN_EMAIL,
      subject: `⚠️ Low Stock Alert: ${product.name}`,
      html: `
        <div style="font-family: 'Segoe UI', sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background: linear-gradient(135deg, #0d7377, #14a3a8); padding: 30px; border-radius: 12px 12px 0 0;">
            <h1 style="color: white; margin: 0;">☕ The Cosy Cup</h1>
            <p style="color: rgba(255,255,255,0.8); margin: 5px 0 0;">Low Stock Alert</p>
          </div>
          <div style="background: #fff; padding: 30px; border: 1px solid #e0e0e0; border-top: none; border-radius: 0 0 12px 12px;">
            <h2 style="color: #d32f2f; margin-top: 0;">⚠️ Stock Running Low</h2>
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 10px; font-weight: bold; color: #555;">Product:</td>
                <td style="padding: 10px;">${product.name}</td>
              </tr>
              <tr style="background: #f9f9f9;">
                <td style="padding: 10px; font-weight: bold; color: #555;">Category:</td>
                <td style="padding: 10px;">${product.category}</td>
              </tr>
              <tr>
                <td style="padding: 10px; font-weight: bold; color: #555;">Current Stock:</td>
                <td style="padding: 10px; color: #d32f2f; font-weight: bold;">${product.currentStock} units</td>
              </tr>
              <tr style="background: #f9f9f9;">
                <td style="padding: 10px; font-weight: bold; color: #555;">Minimum Threshold:</td>
                <td style="padding: 10px;">${product.minStockThreshold} units</td>
              </tr>
            </table>
            <p style="margin-top: 20px; color: #666;">
              Please restock this item as soon as possible to avoid stock-outs.
            </p>
            <p style="font-size: 12px; color: #999; margin-top: 30px;">
              This is an automated alert from The Cosy Cup management system.
            </p>
          </div>
        </div>
      `
    };

    await getTransporter().sendMail(mailOptions);
    console.log(`[MAILER] Low stock alert sent for: ${product.name}`);
  } catch (error) {
    console.error('[MAILER] Failed to send low stock alert:', error.message);
    // Don't throw — email failure should not break the order flow
  }
}

module.exports = { sendLowStockAlert };
