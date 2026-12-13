const ApiError = require('../utils/ApiError');

// Central error handler: every error ends up as { success: false, message, errors }.
// The unused `next` argument is required: Express identifies error handlers by their 4 parameters.
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let errors = err.errors || [];

  if (err.name === 'ValidationError') {
    // Mongoose schema validation failed
    statusCode = 400;
    message = 'Validation failed';
    errors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
  } else if (err.code === 11000) {
    // Duplicate value in a unique index
    statusCode = 409;
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    message = `Duplicate value for ${field}`;
    errors = [{ field, message }];
  } else if (err.name === 'CastError') {
    // Invalid ObjectId or wrong data type
    statusCode = 400;
    message = `Invalid value for ${err.path}`;
    errors = [{ field: err.path, message }];
  } else if (err.type === 'entity.parse.failed') {
    // Malformed JSON body
    statusCode = 400;
    message = 'Invalid JSON in request body';
  } else if (!(err instanceof ApiError)) {
    // Unknown error: don't leak internals
    statusCode = 500;
    message = 'Internal server error';
    console.error(err);
  }

  const body = { success: false, message, errors };
  if (process.env.NODE_ENV !== 'production') body.stack = err.stack;

  res.status(statusCode).json(body);
};

module.exports = errorHandler;