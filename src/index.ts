import { Hono } from 'hono';
import { serveStatic } from '@hono/node-server/serve-static';
import healthRoute from './routes/api/health.js';
import searchApiRoute from './routes/api/search.js';
import pagesRoute from './routes/pages/search.js';

const app = new Hono();

// 静的ファイル配信
app.use('/public/*', serveStatic({ root: './src/' }));

// API ルート
app.route('/api/health', healthRoute);
app.route('/api/search', searchApiRoute);

// ページルート
app.route('/', pagesRoute);

export default app;
