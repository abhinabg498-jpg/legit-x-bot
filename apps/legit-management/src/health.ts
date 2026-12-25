// language: TypeScript, bot: LEGIT MANAGEMENT — health endpoint
import http from 'node:http';
import { Logger } from '@legitx/shared';

export function startHealthServer(log: Logger, port = 3006): void {
  const server = http.createServer((req, res) => {
    if (req.url === '/health') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ status: 'ok', bot: 'legit-management', ts: Date.now() }));
      return;
    }
    res.writeHead(404); res.end();
  });
  server.listen(port, () => log.info(`health server on :${port}`));
  server.on('error', (e) => log.warn('health server failed', { error: String(e) }));
}
