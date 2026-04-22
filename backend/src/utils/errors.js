class AppError extends Error {
  constructor(code, message, status = 500, details = []) {
    super(message);
    this.code = code;
    this.status = status;
    this.details = Array.isArray(details) ? details : [];
  }
}

class NotFoundError extends AppError {
  constructor(message = 'Resource not found', code = 'NOT_FOUND', details = []) {
    super(code, message, 404, details);
  }
}

class ValidationError extends AppError {
  constructor(message = 'Validation failed', details = []) {
    super('VALIDATION_ERROR', message, 400, details);
  }
}

class UnauthorizedError extends AppError {
  constructor(message = 'Unauthorized') {
    super('UNAUTHORIZED', message, 401);
  }
}

module.exports = {
  AppError,
  NotFoundError,
  ValidationError,
  UnauthorizedError
};
