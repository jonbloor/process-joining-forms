module.exports = {
  apps: [
    {
      name: 'joining-web',  // Or rename if you fancy something else; no preference needed!
      script: 'server.js',
      wait_ready: true,     // Waits for your app to signal it's ready (helps with port binding)
      listen_timeout: 5000, // Gives 5 seconds for the server to start listening (prevents EADDRINUSE loops)
      env: {
        NODE_ENV: 'production',
        PORT: 3001          // Your chosen port—ensure server.js reads process.env.PORT
      }
    },
    {
      name: 'joining-worker',
      script: 'src/worker/runOnce.js',
      cron_restart: '*/30 * * * *',  // Keeps polling every 30 minutes—spot on for email checks
      autorestart: true,             // Changed to true: auto-restarts if IMAP auth or processing fails
      env: {
        NODE_ENV: 'production'
      }
    }
  ]
};
