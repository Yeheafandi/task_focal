function errorHandler(err, req, res, next) {
  console.error("ERROR_HANDLER:", {
    message: err.message,
    http_code: err.http_code,
    name: err.name,
    stack: err.stack,
  });

  const status = err.status || (err.http_code === 400 ? 400 : 500);
  res.status(status).json({ error: "Server Error" });
}

module.exports = errorHandler;
