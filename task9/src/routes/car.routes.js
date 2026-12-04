const express = require("express");
const router = express.Router();
const carsController = require("../controllers/car.controller");
const asyncHandler = require("../utils/asyncHandler");
const { authenticate, authorize } = require("../middlewares/auth.middleware");

router.get("/", asyncHandler(carsController.getAll))

router.get("/featured", asyncHandler(carsController.getFeatured))

router.get("/:id", asyncHandler(carsController.getOne))

router.post("/", authenticate, authorize("admin"), asyncHandler(carsController.add))

router.put("/:id", authenticate, authorize("admin"), asyncHandler(carsController.update))

router.delete("/:id", authenticate, authorize("admin"), asyncHandler(carsController.remove))

router.patch("/:id/availability", authenticate, authorize("admin"), asyncHandler(carsController.toggleAvailability))

module.exports = router;
