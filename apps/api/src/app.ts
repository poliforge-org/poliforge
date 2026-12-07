// The API's routes. Kept separate from main.ts so tests (and hosts such as Vercel, which import
// the app rather than start a server) can use it without opening a port.

//
// No request logger or body logger here: once the address lookup exists, requests carry personal
// data, and decision 0003 says addresses are never logged. Any logging added later must leave out
// request bodies and query strings.

import { Hono } from 'hono';

export const app = new Hono();

app.get('/api/health', (c) => c.json({ status: 'ok' }));

export default app;
