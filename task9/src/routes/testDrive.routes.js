const express = require("express");
const router = express.Router();
const testDrivesController = require("../controllers/testDrive.controller");
const asyncHandler = require("../utils/asyncHandler");
const { authenticate, authorize } = require("../middlewares/auth.middleware");

router.post("/", authenticate, authorize("user"), asyncHandler(testDrivesController.add))

router.get("/my", authenticate, authorize("user"), asyncHandler(testDrivesController.getMy))

router.get("/", authenticate, authorize("admin"), asyncHandler(testDrivesController.getAll))

router.patch("/:id/status", authenticate, authorize("admin"), asyncHandler(testDrivesController.updateStatus))

module.exports = router;
