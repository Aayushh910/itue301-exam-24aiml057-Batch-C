/**
 * Logs HTTP method, path, status code, and response duration once the response finishes.
 * Does not log request bodies, authorization headers, passwords, or tokens.
 */
const requestLogger = (req, res, next) => {
  const startTime = process.hrtime.bigint();

  res.on('finish', () => {
    const durationNs = process.hrtime.bigint() - startTime;
    const durationMs = Math.round(Number(durationNs) / 1e6);
    console.log(`[API] ${req.method} ${req.originalUrl} | ${res.statusCode} | ${durationMs}ms`);
  });

  next();
};

export default requestLogger;
