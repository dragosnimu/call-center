// ============================================================
// ecosystem.config.js — PM2 Process Manager Configuration
// Usage: pm2 start ecosystem.config.js
// ============================================================

module.exports = {
  apps: [{
    name: 'call-center',
    script: 'app.js',
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '200M',
    env: {
      NODE_ENV: 'production'
    },
    error_file: './logs/pm2-error.log',
    out_file: './logs/pm2-output.log',
    log_date_format: 'YYYY-MM-DD HH:mm:ss',
    // Restart dacă aplicația cade de 5 ori în 60 secunde = stop
    max_restarts: 10,
    min_uptime: '10s',
    restart_delay: 5000
  }]
};
