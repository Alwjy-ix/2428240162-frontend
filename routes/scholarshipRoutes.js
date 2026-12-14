const express = require("express");
const router = express.Router();

const scholarshipController = require("../controllers/scholarshipController");
const cekApiKey = require("../middlewares/cekApiKey");
const verifyToken = require("../middlewares/verifyToken");
const hanyaRole = require("../middlewares/hanyaRole");

// GET /scholarships
router.get("/", scholarshipController.getAll);

// GET /scholarships/:id
router.get("/:id", scholarshipController.getById);

// POST /scholarships
router.post("/", cekApiKey, scholarshipController.create);

// PUT /scholarships/:id
router.put("/:id", cekApiKey, scholarshipController.update);

// DELETE /scholarships/:id
router.delete(
	"/:id",
	cekApiKey,
	verifyToken,
	hanyaRole("admin"),
	scholarshipController.remove,
);

module.exports = router;