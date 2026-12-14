function errorHttp(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function notFound(req, res) {
  res.status(404).json({
    status: "error",
    message: "Endpoint tidak ditemukan",
    data: null,
  });
}

function errorHandler(err, req, res, next) {
  console.error(err);

  res.status(err.status || 500).json({
    status: "error",
    message: err.status ? err.message : "Terjadi kesalahan pada server",
    data: null,
  });
}

module.exports = {
  errorHttp,
  notFound,
  errorHandler,
};