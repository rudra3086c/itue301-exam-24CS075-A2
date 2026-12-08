/**
 * requestLogger – applied globally to every request.
 * Logs: [METHOD] [PATH] [STATUS] [RESPONSE-TIME ms]
 * Uses res.on('finish') to capture the final status code after the response is sent.
 */
function requestLogger(req, res, next) {
  const start = Date.now();

  res.on('finish', () => {
    const ms = Date.now() - start;
    console.log(`[${req.method}] ${req.path} ${res.statusCode} ${ms}ms`);
  });

  next();
}

module.exports = requestLogger;
