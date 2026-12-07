// The API's routes. Kept separate from main.ts so tests (and hosts such as Vercel, which import
// the app rather than start a server) can use it without opening a port.

import { Hono } from 'hono';

export const app = new Hono();

app.get('/api/health', (c) => c.json({ status: 'ok' }));

export default app;
