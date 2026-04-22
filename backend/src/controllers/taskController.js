function createTaskController(taskService) {
  return {
    async createTask(body) {
      return taskService.createTask(body);
    },
    async listTasks(query) {
      return taskService.listTasks(query);
    },
    async getTask(id) {
      return taskService.getTask(id);
    },
    async updateTask(id, body) {
      return taskService.updateTask(id, body);
    },
    async patchTask(id, body) {
      return taskService.patchTask(id, body);
    },
    async deleteTask(id) {
      return taskService.deleteTask(id);
    }
  };
}

module.exports = { createTaskController };
