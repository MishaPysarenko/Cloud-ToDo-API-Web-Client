const { ValidationError } = require('./errors');

const STATUSES = ['NEW', 'IN_PROGRESS', 'DONE'];
const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH'];

function isUuid(value) {
  return typeof value === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function isValidDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

function normalizeOptionalString(value) {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'string') return undefined;
  return value.trim();
}

function validateTaskPayload(payload, { requireTitle = true } = {}) {
  const details = [];
  const clean = {};

  if (payload && typeof payload === 'object') {
    if (payload.title !== undefined || requireTitle) {
      if (typeof payload.title !== 'string') {
        details.push({ field: 'title', issue: 'must be a string' });
      } else {
        const title = payload.title.trim();
        if (title.length < 3 || title.length > 120) {
          details.push({ field: 'title', issue: 'must be between 3 and 120 characters' });
        } else {
          clean.title = title;
        }
      }
    }

    if (payload.description !== undefined) {
      const description = normalizeOptionalString(payload.description);
      if (description === undefined) {
        details.push({ field: 'description', issue: 'must be a string' });
      } else if (description !== null && description.length > 500) {
        details.push({ field: 'description', issue: 'must be 500 characters or fewer' });
      } else {
        clean.description = description;
      }
    }

    if (payload.status !== undefined) {
      if (!STATUSES.includes(payload.status)) {
        details.push({ field: 'status', issue: `must be one of ${STATUSES.join(', ')}` });
      } else {
        clean.status = payload.status;
      }
    }

    if (payload.priority !== undefined) {
      if (!PRIORITIES.includes(payload.priority)) {
        details.push({ field: 'priority', issue: `must be one of ${PRIORITIES.join(', ')}` });
      } else {
        clean.priority = payload.priority;
      }
    }

    if (payload.dueDate !== undefined) {
      if (payload.dueDate === null || payload.dueDate === '') {
        clean.dueDate = null;
      } else if (!isValidDate(payload.dueDate)) {
        details.push({ field: 'dueDate', issue: 'must be a valid date in YYYY-MM-DD format' });
      } else {
        clean.dueDate = payload.dueDate;
      }
    }
  } else {
    details.push({ field: 'body', issue: 'must be a JSON object' });
  }

  if (details.length > 0) {
    throw new ValidationError('Task payload is invalid', details);
  }

  return clean;
}

function validatePatchPayload(payload) {
  if (!payload || typeof payload !== 'object') {
    throw new ValidationError('Patch payload is invalid', [{ field: 'body', issue: 'must be a JSON object' }]);
  }

  const clean = {};
  const details = [];

  if (payload.status !== undefined) {
    if (!STATUSES.includes(payload.status)) {
      details.push({ field: 'status', issue: `must be one of ${STATUSES.join(', ')}` });
    } else {
      clean.status = payload.status;
    }
  }

  if (payload.priority !== undefined) {
    if (!PRIORITIES.includes(payload.priority)) {
      details.push({ field: 'priority', issue: `must be one of ${PRIORITIES.join(', ')}` });
    } else {
      clean.priority = payload.priority;
    }
  }

  if (Object.keys(clean).length === 0) {
    details.push({ field: 'payload', issue: 'status or priority is required' });
  }

  if (details.length > 0) {
    throw new ValidationError('Patch payload is invalid', details);
  }

  return clean;
}

function validateListQuery(query) {
  const details = [];
  const result = {
    status: undefined,
    priority: undefined,
    limit: 20,
    offset: 0
  };

  if (query.status !== undefined) {
    if (!STATUSES.includes(query.status)) {
      details.push({ field: 'status', issue: `must be one of ${STATUSES.join(', ')}` });
    } else {
      result.status = query.status;
    }
  }

  if (query.priority !== undefined) {
    if (!PRIORITIES.includes(query.priority)) {
      details.push({ field: 'priority', issue: `must be one of ${PRIORITIES.join(', ')}` });
    } else {
      result.priority = query.priority;
    }
  }

  if (query.limit !== undefined) {
    const limit = Number(query.limit);
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
      details.push({ field: 'limit', issue: 'must be an integer from 1 to 100' });
    } else {
      result.limit = limit;
    }
  }

  if (query.offset !== undefined) {
    const offset = Number(query.offset);
    if (!Number.isInteger(offset) || offset < 0) {
      details.push({ field: 'offset', issue: 'must be a non-negative integer' });
    } else {
      result.offset = offset;
    }
  }

  if (details.length > 0) {
    throw new ValidationError('Query parameters are invalid', details);
  }

  return result;
}

module.exports = {
  STATUSES,
  PRIORITIES,
  isUuid,
  isValidDate,
  validateTaskPayload,
  validatePatchPayload,
  validateListQuery
};
