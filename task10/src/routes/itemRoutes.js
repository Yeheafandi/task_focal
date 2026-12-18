const express = require("express");
const router = express.Router();
const itemController = require("../controllers/itemController");
const asyncHandler = require("../utils/asyncHandler");
const upload = require("../middlewares/upload");

router.get("/", asyncHandler(itemController.getAll))

router.get("/quote", asyncHandler(itemController.getQuote))

router.post("/", upload.single("file"), asyncHandler(itemController.create))

router.put("/:id", upload.single("file"), asyncHandler(itemController.update))

router.delete("/:id", asyncHandler(itemController.remove))

module.exports = router;
