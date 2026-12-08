// Registered last. Turns every error into { success:false, message } with no stack trace.
const errorHandler = (err, req, res, next) => {
  let status = err.status || 500;
  let message = err.message;
  let errors;

  if (err.name === 'ValidationError') {
    status = 400;
    errors = Object.values(err.errors).map((e) => e.message);
    message = 'Validation failed';
  } else if (err.code === 11000) {
    status = 409;
    const field = Object.keys(err.keyPattern || {})[0];
    if (field === 'email') message = 'Email is already registered';
    else if (field === 'doctorId') message = 'This time slot is already booked for the selected doctor';
    else message = 'Duplicate value';
  } else if (err.name === 'CastError') {
    status = 400;
    message = `Invalid value for ${err.path}`;
  } else if (err.type === 'entity.parse.failed') {
    message = 'Request body is not valid JSON';
  }

  if (status >= 500) {
    console.error(err);
    message = 'Something went wrong on the server';
  }

  res.status(status).json({ success: false, message, ...(errors && { errors }) });
};

module.exports = errorHandler;
