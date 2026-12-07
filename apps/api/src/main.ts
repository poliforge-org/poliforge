// Starts the API as a Node server (local development and self-hosting).

import { serve } from '@hono/node-server';
import { app } from './app.ts';
import { readServerConfig } from './config.ts';

const { host, port } = readServerConfig();

serve({ fetch: app.fetch, hostname: host, port }, (info) => {
  console.log(`PoliForge API listening on http://${info.address}:${String(info.port)}`);
});
