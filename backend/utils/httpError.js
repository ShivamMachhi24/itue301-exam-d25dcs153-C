// An error that carries the HTTP status the error handler should send.
const httpError = (status, message) => Object.assign(new Error(message), { status });

module.exports = httpError;
