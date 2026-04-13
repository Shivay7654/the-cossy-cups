// ============================================
// Logger Utility — Application logging
// ============================================

const logger = {
  info: (message, data = {}) => {
    console.log(`[INFO] ${new Date().toISOString()} — ${message}`, Object.keys(data).length ? data : '');
  },

  warn: (message, data = {}) => {
    console.warn(`[WARN] ${new Date().toISOString()} — ${message}`, Object.keys(data).length ? data : '');
  },

  error: (message, data = {}) => {
    console.error(`[ERROR] ${new Date().toISOString()} — ${message}`, Object.keys(data).length ? data : '');
  },

  debug: (message, data = {}) => {
    if (process.env.NODE_ENV === 'development') {
      console.log(`[DEBUG] ${new Date().toISOString()} — ${message}`, Object.keys(data).length ? data : '');
    }
  },

  request: (req) => {
    console.log(`[REQUEST] ${new Date().toISOString()} — ${req.method} ${req.originalUrl} — IP: ${req.ip}`);
  }
};

module.exports = logger;
