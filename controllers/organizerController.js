
const Organizer = require("../models/organizerModel");
const Scholarship = require("../models/scholarshipModel");

function normalizedOrganizer(body = {}) {
  return {
    namaOrganisasi: typeof body.namaOrganisasi === "string" ? body.namaOrganisasi.trim() : "",
    jenisOrganisasi: typeof body.jenisOrganisasi === "string" ? body.jenisOrganisasi.trim() : "",
    alamat: typeof body.alamat === "string" ? body.alamat.trim() : "",
  };
}

function hasRequiredFields(organizer) {
  return Object.values(organizer).every(Boolean);
}

// GET /organizers
async function getAll(req, res, next) {
  try {
    const data = await Organizer.find().sort({ namaOrganisasi: 1 });

    res.status(200).json({
      status: "success",
      data,
    });
  } catch (error) {
    next(error);
  }
}

// POST /organizers
async function create(req, res, next) {
  try {
    const organizer = normalizedOrganizer(req.body);

    if (!hasRequiredFields(organizer)) {
      return res.status(400).json({
        status: "error",
        message: "Semua data wajib diisi",
        data: null,
      });
    }

    const baru = await Organizer.create(organizer);

    res.status(201).json({
      status: "success",
      message: "Data penyelenggara berhasil ditambahkan",
      data: baru,
    });
  } catch (error) {
    next(error);
  }
}

// PUT /organizers/:id
async function update(req, res, next) {
  try {
    const organizer = normalizedOrganizer(req.body);

    if (!hasRequiredFields(organizer)) {
      return res.status(400).json({
        status: "error",
        message: "Semua data wajib diisi",
        data: null,
      });
    }

    const updated = await Organizer.findByIdAndUpdate(req.params.id, organizer, {
      new: true,
      runValidators: true,
    });

    if (!updated) {
      return res.status(404).json({
        status: "error",
        message: "Data penyelenggara tidak ditemukan",
        data: null,
      });
    }

    await Scholarship.updateMany(
      { organizer: updated._id },
      { $set: { penyelenggara: updated.namaOrganisasi } },
    );

    res.status(200).json({
      status: "success",
      message: "Data penyelenggara berhasil diperbarui",
      data: updated,
    });
  } catch (error) {
    next(error);
  }
}

// DELETE /organizers/:id
async function remove(req, res, next) {
  try {
    const organizer = await Organizer.findById(req.params.id);

    if (!organizer) {
      return res.status(404).json({
        status: "error",
        message: "Data penyelenggara tidak ditemukan",
        data: null,
      });
    }

    const linkedScholarship = await Scholarship.exists({ organizer: organizer._id });
    if (linkedScholarship) {
      return res.status(409).json({
        status: "error",
        message: "Penyelenggara tidak dapat dihapus karena masih digunakan oleh beasiswa",
        data: null,
      });
    }

    await organizer.deleteOne();
    res.status(200).json({
      status: "success",
      message: "Data penyelenggara berhasil dihapus",
      data: null,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getAll,
  create,
  update,
  remove,
};
