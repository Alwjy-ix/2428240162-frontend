const express = require("express");
const router = express.Router();

const organizerController = require("../controllers/organizerController");
const verifyToken = require("../middlewares/verifyToken");
const hanyaRole = require("../middlewares/hanyaRole");
const hanyaAdmin = [verifyToken, hanyaRole("admin")];

// GET /organizers
router.get("/", organizerController.getAll);

// POST /organizers
router.post("/", ...hanyaAdmin, organizerController.create);

// PUT /organizers/:id
router.put("/:id", ...hanyaAdmin, organizerController.update);

// DELETE /organizers/:id
router.delete("/:id", ...hanyaAdmin, organizerController.remove);

module.exports = router;