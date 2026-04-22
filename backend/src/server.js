const crypto = require('crypto');
const { createLogger } = require('./utils/logger');
const { loadEnv } = require('./config/env');
const { createPool } = require('./db/pool');
const { createTaskRepository } = require('./repositories/taskRepository');
const { createTaskService } = require('./services/taskService');
const { healthController } = require('./controllers/healthController');
const { createTaskController } = require('./controllers/taskController');
const { createApp } = require('./app');
const { NotFoundError } = require('./utils/errors');

async function main() {
  const env = loadEnv();
  const logger = createLogger(env.logLevel);

  const pool = createPool(env.databaseUrl);
  if (!pool) {
    logger.warn('db.disabled', { reason: 'DATABASE_URL is empty' });
  }

  const repository = pool
    ? createTaskRepository(pool)
    : createInMemoryRepository();

  const taskService = createTaskService(repository);
  const taskController = createTaskController(taskService);
  const health = healthController();

  const server = createApp({
    healthController: health,
    taskController,
    apiKey: env.apiKey,
    allowedOrigins: env.allowedOrigins,
    logger
  });

  server.listen(env.port, () => {
    logger.info('server.started', { port: env.port });
  });

  const shutdown = async () => {
    logger.info('server.shutdown.begin', {});
    await new Promise((resolve) => server.close(resolve));
    logger.info('server.shutdown.http.closed', {});
    if (pool) {
      await pool.end();
    }
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

function createInMemoryRepository() {
  const items = new Map();

  return {
    async create(input) {
      const task = {
        id: crypto.randomUUID(),
        title: input.title,
        description: input.description ?? null,
        status: input.status ?? 'NEW',
        priority: input.priority ?? 'MEDIUM',
        dueDate: input.dueDate ?? null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      items.set(task.id, task);
      return task;
    },
    async findById(id) {
      return items.get(id) || null;
    },
    async list(filters) {
      const arr = [...items.values()].filter((task) => {
        if (filters.status && task.status !== filters.status) return false;
        if (filters.priority && task.priority !== filters.priority) return false;
        return true;
      });
      const total = arr.length;
      const paged = arr.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(filters.offset, filters.offset + filters.limit);
      return { items: paged, total };
    },
    async update(id, input) {
      const current = items.get(id);
      if (!current) throw new NotFoundError('Task not found', 'TASK_NOT_FOUND');
      const updated = {
        ...current,
        title: input.title,
        description: input.description ?? null,
        status: input.status ?? 'NEW',
        priority: input.priority ?? 'MEDIUM',
        dueDate: input.dueDate ?? null,
        updatedAt: new Date().toISOString()
      };
      items.set(id, updated);
      return updated;
    },
    async patch(id, input) {
      const current = items.get(id);
      if (!current) throw new NotFoundError('Task not found', 'TASK_NOT_FOUND');
      return this.update(id, {
        title: current.title,
        description: current.description,
        status: input.status ?? current.status,
        priority: input.priority ?? current.priority,
        dueDate: current.dueDate
      });
    },
    async remove(id) {
      if (!items.has(id)) throw new NotFoundError('Task not found', 'TASK_NOT_FOUND');
      items.delete(id);
      return true;
    }
  };
}

if (require.main === module) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}

module.exports = { main };
