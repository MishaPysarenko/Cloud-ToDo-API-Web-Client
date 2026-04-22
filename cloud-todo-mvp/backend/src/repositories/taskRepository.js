const { NotFoundError } = require('../utils/errors');

function toIso(value) {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString();
  return new Date(value).toISOString();
}

function mapRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    status: row.status,
    priority: row.priority,
    dueDate: row.due_date ? String(row.due_date).slice(0, 10) : null,
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at)
  };
}

function createTaskRepository(pool) {
  if (!pool) {
    throw new Error('Database pool is required');
  }

  return {
    async create(input) {
      const result = await pool.query(
        `INSERT INTO tasks (title, description, status, priority, due_date)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [input.title, input.description, input.status, input.priority, input.dueDate]
      );
      return mapRow(result.rows[0]);
    },

    async findById(id) {
      const result = await pool.query('SELECT * FROM tasks WHERE id = $1', [id]);
      return mapRow(result.rows[0]);
    },

    async list(filters) {
      const where = [];
      const values = [];
      let idx = 1;

      if (filters.status) {
        where.push(`status = $${idx++}`);
        values.push(filters.status);
      }
      if (filters.priority) {
        where.push(`priority = $${idx++}`);
        values.push(filters.priority);
      }

      const whereClause = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
      const countResult = await pool.query(`SELECT COUNT(*)::int AS total FROM tasks ${whereClause}`, values);
      values.push(filters.limit, filters.offset);

      const listQuery = `
        SELECT *
        FROM tasks
        ${whereClause}
        ORDER BY created_at DESC
        LIMIT $${idx++} OFFSET $${idx++}
      `;
      const result = await pool.query(listQuery, values);

      return {
        items: result.rows.map(mapRow),
        total: countResult.rows[0].total
      };
    },

    async update(id, input) {
      const result = await pool.query(
        `UPDATE tasks
         SET title = $2,
             description = $3,
             status = $4,
             priority = $5,
             due_date = $6,
             updated_at = NOW()
         WHERE id = $1
         RETURNING *`,
        [id, input.title, input.description, input.status, input.priority, input.dueDate]
      );

      if (result.rows.length === 0) throw new NotFoundError('Task not found', 'TASK_NOT_FOUND');
      return mapRow(result.rows[0]);
    },

    async patch(id, input) {
      const current = await this.findById(id);
      if (!current) throw new NotFoundError('Task not found', 'TASK_NOT_FOUND');

      const next = {
        title: current.title,
        description: current.description,
        status: input.status ?? current.status,
        priority: input.priority ?? current.priority,
        dueDate: current.dueDate
      };

      return this.update(id, next);
    },

    async remove(id) {
      const result = await pool.query('DELETE FROM tasks WHERE id = $1 RETURNING id', [id]);
      if (result.rows.length === 0) throw new NotFoundError('Task not found', 'TASK_NOT_FOUND');
      return true;
    }
  };
}

module.exports = { createTaskRepository, mapRow };
