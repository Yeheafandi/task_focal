const express = require("express");
const router = express.Router();
const adminController = require("../controllers/admin.controller");
const asyncHandler = require("../utils/asyncHandler");
const { authenticate, authorize } = require("../middlewares/auth.middleware");

router.get("/stats", authenticate, authorize("admin"), asyncHandler(adminController.getStats))

router.get("/users", authenticate, authorize("admin"), asyncHandler(adminController.getUsers))

module.exports = router;
