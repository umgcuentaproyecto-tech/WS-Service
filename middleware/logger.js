module.exports = (req, res, next) => {
  const start = Date.now();
  const { method, originalUrl } = req;
  const ip = req.ip || req.connection.remoteAddress;

  res.on('finish', () => {
    const ms = Date.now() - start;
    const status = res.statusCode;

    console.log(
      `[${new Date().toISOString()}] ${method} ${originalUrl} ${status} (${ms}ms) - ${ip}`
    );
  });

  next();
};
