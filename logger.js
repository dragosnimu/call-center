// ============================================================
// logger.js — Logging cu Winston
// ============================================================

const winston = require('winston');

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    winston.format.printf(({ timestamp, level, message }) => {
      return `${timestamp} [${level.toUpperCase()}] ${message}`;
    })
  ),
  transports: [
    // Console output (vizibil în pm2 logs)
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.timestamp({ format: 'HH:mm:ss' }),
        winston.format.printf(({ timestamp, level, message }) => {
          return `${timestamp} ${level} ${message}`;
        })
      )
    }),
    // Fișier log general
    new winston.transports.File({
      filename: './logs/app.log',
      maxsize: 5 * 1024 * 1024, // 5MB per fișier
      maxFiles: 5               // Rotație: max 5 fișiere
    }),
    // Fișier separat doar pentru erori
    new winston.transports.File({
      filename: './logs/error.log',
      level: 'error',
      maxsize: 5 * 1024 * 1024,
      maxFiles: 3
    })
  ]
});

module.exports = logger;
