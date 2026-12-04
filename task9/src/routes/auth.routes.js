const express = require("express");
const router = express.Router();
const authController = require("../controllers/auth.controller");
const asyncHandler = require("../utils/asyncHandler");
const { authenticate } = require("../middlewares/auth.middleware");
const { loginLimiter } = require("../middlewares/limiter");
const { signupValidation, loginValidation } = require("../validation/auth.validation");

router.post("/signup", signupValidation, asyncHandler(authController.signup))

router.post("/login", loginLimiter, loginValidation, asyncHandler(authController.login))

router.post("/logout", authenticate, asyncHandler(authController.logout))

router.get("/profile", authenticate, asyncHandler(authController.getProfile))

router.put("/profile", authenticate, asyncHandler(authController.updateProfile))

module.exports = router;
