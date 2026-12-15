
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");

const logger = require("./middlewares/logger");
function cekApiKey(req, res, next) {
  const apiKey = req.headers['x-api-key'];

  if (apiKey !== process.env.API_KEY) {
    return res.status(401).json({ message: 'API key tidak valid' });
  }

  next();
}

function errorHttp(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

const { notFound, errorHandler } = require("./middlewares/errorHandler");
const scholarshipRoutes = require("./routes/scholarshipRoutes");
const organizerRoutes = require("./routes/organizers");
const authRoutes = require('./routes/authRoutes');


if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET belum diisi di .env');
  process.exit(1);
}
const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(logger);

app.use(
  cors({
    origin: process.env.CORS_ORIGIN,
    methods: ["GET", "POST", "PUT", "DELETE"],
  })
);

app.use(express.json());

// Route utama
app.get("/", (req, res) => {
  res.json({
    namaMahasiswa: "Aldi Wijaya",
    nim: "2428240162",
    nomorTopik: 36,
    endpoints: [
      "GET /scholarships",
      "GET /scholarships/:id",
      "GET /scholarships?jenjang=S1",
      "POST /scholarships",
      "PUT /scholarships/:id",
      "DELETE /scholarships/:id",
      "GET /organizers",
      "POST /organizers",
      "PUT /organizers/:id",
      "DELETE /organizers/:id",
    ],
  });
});

// Route scholarships
app.use("/scholarships", scholarshipRoutes);

// Route organizers
app.use("/organizers", organizerRoutes);

app.use('/auth', authRoutes);  

// Error handling (harus paling bawah)
app.use(notFound);
app.use(errorHandler);

// Koneksi MongoDB
mongoose.connect(process.env.DB_URI)
  .then(() => {
    console.log("Terhubung ke MongoDB");

    app.listen(PORT, () => {
      console.log(`Server berjalan di http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error("Gagal terhubung:", err.message);
    process.exit(1);
  });

module.exports = app;
