const http = require('node:http');
const test = require('node:test');
const assert = require('node:assert/strict');
const { URL } = require('node:url');
const { createLogger } = require('../../src/utils/logger');
const { createApp } = require('../../src/app');
const { healthController } = require('../../src/controllers/healthController');
const { createTaskController } = require('../../src/controllers/taskController');
const { createTaskService } = require('../../src/services/taskService');

function createMemoryRepository() {
  const items = new Map();

  return {
    async create(input) {
      const id = '11111111-1111-4111-8111-111111111111';
      const now = '2026-01-01T00:00:00.000Z';
      const task = { id, ...input, createdAt: now, updatedAt: now };
      items.set(id, task);
      return task;
    },
    async list(filters) {
      const itemsList = [...items.values()].filter((task) => {
        if (filters.status && task.status !== filters.status) return false;
        if (filters.priority && task.priority !== filters.priority) return false;
        return true;
      });
      return { items: itemsList, total: itemsList.length };
    },
    async findById(id) {
      return items.get(id) || null;
    },
    async update(id, input) {
      const current = items.get(id);
      if (!current) throw new Error('not found');
      const updated = { ...current, ...input, updatedAt: '2026-01-01T00:00:00.000Z' };
      items.set(id, updated);
      return updated;
    },
    async patch(id, input) {
      const current = items.get(id);
      if (!current) throw new Error('not found');
      return this.update(id, {
        title: current.title,
        description: current.description,
        status: input.status ?? current.status,
        priority: input.priority ?? current.priority,
        dueDate: current.dueDate
      });
    },
    async remove(id) {
      items.delete(id);
      return true;
    }
  };
}

async function request(server, method, path, body, headers = {}) {
  const address = server.address();
  const url = new URL(`http://127.0.0.1:${address.port}${path}`);

  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        method,
        hostname: url.hostname,
        port: url.port,
        path: `${url.pathname}${url.search}`,
        headers: {
          'content-type': 'application/json',
          connection: 'close',
          'x-api-key': 'test-key',
          ...headers
        }
      },
      (res) => {
        let raw = '';
        res.setEncoding('utf8');
        res.on('data', (chunk) => {
          raw += chunk;
        });
        res.on('end', () => {
          resolve({
            res,
            data: raw ? JSON.parse(raw) : null
          });
        });
      }
    );

    req.on('error', reject);

    if (body) {
      req.write(JSON.stringify(body));
    }

    req.end();
  });
}

test('API creates and fetches a task', async () => {
  const repo = createMemoryRepository();
  const service = createTaskService(repo);
  const server = createApp({
    healthController: healthController(),
    taskController: createTaskController(service),
    apiKey: 'test-key',
    allowedOrigins: '*',
    logger: createLogger('error')
  });

  await new Promise((resolve) => server.listen(0, resolve));

  try {
    const created = await request(server, 'POST', '/api/tasks', { title: 'Write docs' });
    assert.equal(created.res.statusCode, 201);
    assert.equal(created.data.title, 'Write docs');

    const fetched = await request(server, 'GET', `/api/tasks/${created.data.id}`);
    assert.equal(fetched.res.statusCode, 200);
    assert.equal(fetched.data.id, created.data.id);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('API returns validation error for bad title', async () => {
  const repo = createMemoryRepository();
  const service = createTaskService(repo);
  const server = createApp({
    healthController: healthController(),
    taskController: createTaskController(service),
    apiKey: 'test-key',
    allowedOrigins: '*',
    logger: createLogger('error')
  });

  await new Promise((resolve) => server.listen(0, resolve));

  try {
    const result = await request(server, 'POST', '/api/tasks', { title: 'ab' });
    assert.equal(result.res.statusCode, 400);
    assert.equal(result.data.code, 'VALIDATION_ERROR');
    assert.ok(Array.isArray(result.data.details));
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('API patch updates status', async () => {
  const repo = createMemoryRepository();
  const service = createTaskService(repo);
  const server = createApp({
    healthController: healthController(),
    taskController: createTaskController(service),
    apiKey: 'test-key',
    allowedOrigins: '*',
    logger: createLogger('error')
  });

  await new Promise((resolve) => server.listen(0, resolve));

  try {
    const created = await request(server, 'POST', '/api/tasks', { title: 'Do homework' });
    const patched = await request(server, 'PATCH', `/api/tasks/${created.data.id}`, { status: 'DONE' });
    assert.equal(patched.res.statusCode, 200);
    assert.equal(patched.data.status, 'DONE');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('API rejects missing API key', async () => {
  const repo = createMemoryRepository();
  const service = createTaskService(repo);
  const server = createApp({
    healthController: healthController(),
    taskController: createTaskController(service),
    apiKey: 'test-key',
    allowedOrigins: '*',
    logger: createLogger('error')
  });

  await new Promise((resolve) => server.listen(0, resolve));

  try {
    const result = await new Promise((resolve, reject) => {
      const req = http.request(
        {
          method: 'GET',
          hostname: '127.0.0.1',
          port: server.address().port,
          path: '/api/tasks',
          headers: { connection: 'close' }
        },
        (response) => {
          let raw = '';
          response.setEncoding('utf8');
          response.on('data', (chunk) => {
            raw += chunk;
          });
          response.on('end', () => resolve({ response, raw }));
        }
      );
      req.on('error', reject);
      req.end();
    });
    const data = JSON.parse(result.raw);
    assert.equal(result.response.statusCode, 401);
    assert.equal(data.code, 'UNAUTHORIZED');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
