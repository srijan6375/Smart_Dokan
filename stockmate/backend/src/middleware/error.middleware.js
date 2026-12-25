export function notFound(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

export function errorHandler(error, req, res, next) {
  if (error.name === "ZodError") return res.status(400).json({ message: error.issues[0]?.message || "Invalid input" });
  const status = error.statusCode || error.status || (error.code === "P2002" ? 409 : 500);
  if (status >= 500) console.error(error);
  res.status(status).json({
    message: status >= 500 ? "Internal server error" : error.message,
    ...(error.details ? { details: error.details } : {})
  });
}
