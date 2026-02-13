import 'dotenv/config';
import express from 'express';
const app = express();
app.get('/health', (req, res) => {
  res.json({ ok: true, service: 'process-joining-forms' });
});
app.get('/', (req, res) => {
  res.type('text').send('Join intake worker is installed. Health: /health');
});
const port = Number(process.env.PORT || 3001);
app.listen(port, '0.0.0.0', () => {
  console.log(`[web] listening on ${port}`);
  if (process.send) process.send('ready');  // Tells PM2 we're ready—no more hanging
});
