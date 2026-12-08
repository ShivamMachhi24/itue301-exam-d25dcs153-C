// Logs one line per request after the response is sent, so the status is final.
const requestLogger = (req, res, next) => {
  const start = process.hrtime.bigint();
  const path = req.originalUrl;

  res.on('finish', () => {
    const ms = Number(process.hrtime.bigint() - start) / 1e6;
    console.log(`[${req.method}] [${path}] [${res.statusCode}] [${ms.toFixed(1)} ms]`);
  });

  next();
};

module.exports = requestLogger;
