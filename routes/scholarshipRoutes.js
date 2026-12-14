const express = require("express");
const router = express.Router();

const scholarshipController = require("../controllers/scholarshipController");
const verifyToken = require("../middlewares/verifyToken");
const hanyaRole = require("../middlewares/hanyaRole");
const hanyaAdmin = [verifyToken, hanyaRole("admin")];

// GET /scholarships
router.get("/", scholarshipController.getAll);

// GET /scholarships/:id
router.get("/:id", scholarshipController.getById);

// POST /scholarships
router.post("/", ...hanyaAdmin, scholarshipController.create);

// PUT /scholarships/:id
router.put("/:id", ...hanyaAdmin, scholarshipController.update);

// DELETE /scholarships/:id
router.delete(
	"/:id",
	...hanyaAdmin,
	scholarshipController.remove,
);

module.exports = router;