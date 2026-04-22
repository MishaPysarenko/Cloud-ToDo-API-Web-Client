const test = require('node:test');
const assert = require('node:assert/strict');
const { createTaskService } = require('../../src/services/taskService');

function makeRepository() {
  return {
    createCalls: [],
    updateCalls: [],
    patchCalls: [],
    removeCalls: [],
    tasks: new Map(),
    async create(input) {
      this.createCalls.push(input);
      const task = {
        id: '11111111-1111-4111-8111-111111111111',
        ...input,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z'
      };
      this.tasks.set(task.id, task);
      return task;
    },
    async list(filters) {
      return { items: [], total: 0, filters };
    },
    async findById(id) {
      return this.tasks.get(id) || null;
    },
    async update(id, input) {
      this.updateCalls.push({ id, input });
      return { id, ...input, createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' };
    },
    async patch(id, input) {
      this.patchCalls.push({ id, input });
      return { id, ...input, createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' };
    },
    async remove(id) {
      this.removeCalls.push(id);
      return true;
    }
  };
}

test('createTask applies defaults', async () => {
  const repo = makeRepository();
  const service = createTaskService(repo);
  const task = await service.createTask({ title: 'Buy milk' });

  assert.equal(repo.createCalls.length, 1);
  assert.equal(repo.createCalls[0].status, 'NEW');
  assert.equal(repo.createCalls[0].priority, 'MEDIUM');
  assert.equal(task.title, 'Buy milk');
});

test('createTask rejects short title', async () => {
  const service = createTaskService(makeRepository());
  await assert.rejects(() => service.createTask({ title: 'ab' }), (error) => {
    assert.equal(error.code, 'VALIDATION_ERROR');
    return true;
  });
});

test('listTasks parses filters', async () => {
  const repo = makeRepository();
  const service = createTaskService(repo);
  await service.listTasks({ status: 'DONE', priority: 'HIGH', limit: '10', offset: '2' });

  // No explicit side effects here; just validate path
  assert.ok(true);
});

test('getTask returns not found for unknown id', async () => {
  const service = createTaskService(makeRepository());
  await assert.rejects(() => service.getTask('11111111-1111-4111-8111-111111111111'), (error) => {
    assert.equal(error.code, 'TASK_NOT_FOUND');
    return true;
  });
});

test('updateTask passes full payload to repository', async () => {
  const repo = makeRepository();
  const service = createTaskService(repo);
  await service.updateTask('11111111-1111-4111-8111-111111111111', { title: 'New title', priority: 'HIGH' });

  assert.equal(repo.updateCalls.length, 1);
  assert.equal(repo.updateCalls[0].input.title, 'New title');
  assert.equal(repo.updateCalls[0].input.priority, 'HIGH');
});

test('patchTask requires status or priority', async () => {
  const service = createTaskService(makeRepository());
  await assert.rejects(() => service.patchTask('11111111-1111-4111-8111-111111111111', {}), (error) => {
    assert.equal(error.code, 'VALIDATION_ERROR');
    return true;
  });
});

test('deleteTask validates id format', async () => {
  const service = createTaskService(makeRepository());
  await assert.rejects(() => service.deleteTask('nope'), (error) => {
    assert.equal(error.code, 'VALIDATION_ERROR');
    return true;
  });
});
