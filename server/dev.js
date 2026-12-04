// Local API server for development: `npm run api` (Vite proxies /api to it).
import app from './app.js';

const port = Number(process.env.API_PORT || 3001);
app.listen(port, () => {
  console.log(`API running on http://localhost:${port}`);
});
