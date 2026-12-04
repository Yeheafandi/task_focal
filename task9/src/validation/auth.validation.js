const { body } = require("express-validator");
const validate = require("../middlewares/validate");

const signupValidation = [
    body("name")
        .isString().withMessage("Name must be string").bail()
        .trim()
        .notEmpty().withMessage("Name is required"),

    body("email")
        .isString().withMessage("Email must be string").bail()
        .isEmail().withMessage("Invalid Email"),

    body("password")
        .isString().withMessage("Password must be string").bail()
        .isLength({ min: 6 }).withMessage("Password must be at least 6 characters"),

    body("phone")
        .optional()
        .isString().withMessage("Phone must be string"),

    validate
];

const loginValidation = [
    body("email")
        .isString().withMessage("Email must be string").bail()
        .isEmail().withMessage("Invalid Email"),

    body("password")
        .isString().withMessage("Password must be string").bail()
        .notEmpty().withMessage("Password is required"),

    validate
];

module.exports = {
    signupValidation,
    loginValidation
}
