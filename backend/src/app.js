const http = require('http');
const crypto = require('crypto');
const { parse } = require('url');
const { sendJson, sendNoContent, notFoundResponse, parseBody } = require('./utils/http');
const { buildCorsHeaders } = require('./config/cors');
const { UnauthorizedError, ValidationError, NotFoundError, AppError } = require('./utils/errors');

function createApp({ healthController, taskController, apiKey, allowedOrigins, logger }) {
  async function handle(req, res) {
    const started = Date.now();
    const requestId = req.headers['x-request-id'] || crypto.randomUUID();
    const { pathname, query } = parse(req.url, true);
    const origin = req.headers.origin;

    const corsHeaders = buildCorsHeaders(origin, allowedOrigins);
    res.setHeader('X-Request-Id', requestId);
    Object.entries(corsHeaders).forEach(([k, v]) => {
      if (v) res.setHeader(k, v);
    });

    function finish(statusCode, event, extra = {}) {
      logger.info(event, {
        requestId,
        method: req.method,
        path: pathname,
        statusCode,
        durationMs: Date.now() - started,
        ...extra
      });
    }

    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      finish(204, 'request.options');
      return;
    }

    try {
      if (req.method === 'GET' && pathname === '/health') {
        const result = await healthController.getHealth();
        sendJson(res, 200, result);
        finish(200, 'health.ok');
        return;
      }

      if (pathname && pathname.startsWith('/api/tasks')) {
        const requiresAuth = true;
        if (requiresAuth && req.headers['x-api-key'] !== apiKey) {
          throw new UnauthorizedError('Invalid API key');
        }

        if (req.method === 'GET' && pathname === '/api/tasks') {
          const result = await taskController.listTasks(query);
          sendJson(res, 200, result);
          finish(200, 'tasks.list', { total: result.total });
          return;
        }

        if (req.method === 'POST' && pathname === '/api/tasks') {
          const body = await parseBody(req);
          const result = await taskController.createTask(body);
          sendJson(res, 201, result);
          finish(201, 'tasks.create', { id: result.id });
          return;
        }

        const match = pathname.match(/^\/api\/tasks\/([^/]+)$/);
        if (match) {
          const id = decodeURIComponent(match[1]);

          if (req.method === 'GET') {
            const result = await taskController.getTask(id);
            sendJson(res, 200, result);
            finish(200, 'tasks.get', { id });
            return;
          }

          if (req.method === 'PUT') {
            const body = await parseBody(req);
            const result = await taskController.updateTask(id, body);
            sendJson(res, 200, result);
            finish(200, 'tasks.update', { id });
            return;
          }

          if (req.method === 'PATCH') {
            const body = await parseBody(req);
            const result = await taskController.patchTask(id, body);
            sendJson(res, 200, result);
            finish(200, 'tasks.patch', { id });
            return;
          }

          if (req.method === 'DELETE') {
            await taskController.deleteTask(id);
            sendNoContent(res);
            finish(204, 'tasks.delete', { id });
            return;
          }
        }
      }

      sendJson(res, 404, notFoundResponse());
      finish(404, 'route.not_found');
    } catch (error) {
      let status = 500;
      let payload = {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Unexpected server error',
        details: []
      };

      if (error && error.message === 'INVALID_JSON') {
        status = 400;
        payload = { code: 'INVALID_JSON', message: 'Request body is not valid JSON', details: [] };
      } else if (error && error.message === 'PAYLOAD_TOO_LARGE') {
        status = 413;
        payload = { code: 'PAYLOAD_TOO_LARGE', message: 'Payload is too large', details: [] };
      } else if (error instanceof ValidationError || error instanceof UnauthorizedError || error instanceof NotFoundError || error instanceof AppError) {
        status = error.status;
        payload = { code: error.code, message: error.message, details: error.details };
      }

      sendJson(res, status, payload);
      finish(status, 'request.error', { code: payload.code, message: payload.message });
    }
  }

  return http.createServer(handle);
}

module.exports = { createApp };
