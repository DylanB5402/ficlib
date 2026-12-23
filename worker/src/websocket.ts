import { createServer } from 'node:http';
import { WebSocketServer } from 'ws';

/** Accept authenticated wake-up notifications from the web server. */
export function createWorkerWebSocket(options: {
  token: string;
  onWake: () => void;
}) {
  if (!options.token.trim()) {
    throw new Error('WORKER_WS_TOKEN is required');
  }

  const server = createServer();
  const sockets = new WebSocketServer({ noServer: true, maxPayload: 1024 });

  server.on('upgrade', (request, socket, head) => {
    if (request.url !== '/jobs') {
      socket.end('HTTP/1.1 404 Not Found\r\nConnection: close\r\n\r\n');
      return;
    }
    if (request.headers.authorization !== `Bearer ${options.token}`) {
      socket.end('HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n');
      return;
    }
    sockets.handleUpgrade(request, socket, head, (connection) => {
      sockets.emit('connection', connection, request);
    });
  });

  sockets.on('connection', (connection) => {
    connection.on('error', (error) => console.error('Worker WebSocket error:', error));
    connection.on('message', (message, isBinary) => {
      if (!isBinary && message.toString() === 'jobs-available') {
        options.onWake();
      }
    });
  });

  return { server, sockets };
}
