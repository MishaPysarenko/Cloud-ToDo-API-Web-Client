const { validateTaskPayload, validatePatchPayload, validateListQuery, isUuid } = require('../utils/validation');
const { ValidationError, NotFoundError } = require('../utils/errors');

function createTaskService(repository) {
  return {
    async createTask(payload) {
      const clean = validateTaskPayload(payload, { requireTitle: true });
      return repository.create({
        title: clean.title,
        description: clean.description ?? null,
        status: clean.status ?? 'NEW',
        priority: clean.priority ?? 'MEDIUM',
        dueDate: clean.dueDate ?? null
      });
    },

    async listTasks(query) {
      const filters = validateListQuery(query);
      return repository.list(filters);
    },

    async getTask(id) {
      if (!isUuid(id)) {
        throw new ValidationError('Invalid task id', [{ field: 'id', issue: 'must be a UUID' }]);
      }
      const task = await repository.findById(id);
      if (!task) {
        throw new NotFoundError('Task not found', 'TASK_NOT_FOUND');
      }
      return task;
    },

    async updateTask(id, payload) {
      if (!isUuid(id)) {
        throw new ValidationError('Invalid task id', [{ field: 'id', issue: 'must be a UUID' }]);
      }
      const clean = validateTaskPayload(payload, { requireTitle: true });
      return repository.update(id, {
        title: clean.title,
        description: clean.description ?? null,
        status: clean.status ?? 'NEW',
        priority: clean.priority ?? 'MEDIUM',
        dueDate: clean.dueDate ?? null
      });
    },

    async patchTask(id, payload) {
      if (!isUuid(id)) {
        throw new ValidationError('Invalid task id', [{ field: 'id', issue: 'must be a UUID' }]);
      }
      const clean = validatePatchPayload(payload);
      return repository.patch(id, clean);
    },

    async deleteTask(id) {
      if (!isUuid(id)) {
        throw new ValidationError('Invalid task id', [{ field: 'id', issue: 'must be a UUID' }]);
      }
      return repository.remove(id);
    }
  };
}

module.exports = { createTaskService };
