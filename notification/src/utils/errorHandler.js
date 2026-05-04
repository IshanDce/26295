




class AppError extends Error {
  constructor(message, statusCode = 500) {
    super(message);
    this.statusCode = statusCode;
    this.timestamp = new Date().toISOString();
  }
}





const ErrorTypes = {
  VALIDATION_ERROR: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  INTERNAL_SERVER_ERROR: 500,
  SERVICE_UNAVAILABLE: 503,
};












const errorHandler = (err, req, res, next) => {
  const statusCode = err.statusCode || ErrorTypes.INTERNAL_SERVER_ERROR;
  const isDevelopment = process.env.NODE_ENV === 'development';

  
  console.error(`
 [ERROR] ${new Date().toISOString()}
   Status: ${statusCode}
   Message: ${err.message}
   Stack: ${isDevelopment ? err.stack : 'Hidden in production'}
  `);

  
  res.status(statusCode).json({
    success: false,
    message: err.message || 'An error occurred',
    ...(isDevelopment && { stack: err.stack }),
    timestamp: new Date().toISOString(),
  });
};








function createValidationError(message) {
  return new AppError(message, ErrorTypes.VALIDATION_ERROR);
}




function createNotFoundError(resource = 'Resource') {
  return new AppError(`${resource} not found`, ErrorTypes.NOT_FOUND);
}




function createUnauthorizedError(message = 'Unauthorized') {
  return new AppError(message, ErrorTypes.UNAUTHORIZED);
}




function createConflictError(message) {
  return new AppError(message, ErrorTypes.CONFLICT);
}




function createInternalError(message = 'Internal server error') {
  return new AppError(message, ErrorTypes.INTERNAL_SERVER_ERROR);
}




function createServiceUnavailableError(message = 'Service temporarily unavailable') {
  return new AppError(message, ErrorTypes.SERVICE_UNAVAILABLE);
}












const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = {
  AppError,
  ErrorTypes,
  errorHandler,
  asyncHandler,
  createValidationError,
  createNotFoundError,
  createUnauthorizedError,
  createConflictError,
  createInternalError,
  createServiceUnavailableError,
};
