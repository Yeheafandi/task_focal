const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

const cookieOptions = {
    httpOnly: true, 
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production" 
};

class AuthController {
    signup = async (req, res) => {
        const { name, email, password, phone } = req.body;

        const emailIsExist = await User.findOne({ email: email.toLowerCase().trim() });

        if(emailIsExist) return res.status(400).json({
            message: "Email already exist"
        })

        const hashed = await bcrypt.hash(password, 12);

        const user = await User.create({ name, email, password: hashed, phone });

        const data = user.toObject();
        delete data.password;

        res.status(201).json({
            message: "User Created",
            data
        })
    }

    login = async (req, res) => {
        const { email, password } = req.body;

        const user = await User.findOne({ email: email.toLowerCase().trim() });

        if(!user) return res.status(400).json({
            message: "Invalid Credentials"
        })

        const compare = await bcrypt.compare(password, user.password);

        if(!compare) return res.status(400).json({
            message: "Invalid Credentials"
        })

        const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET_KEY, { expiresIn: "7d" });

        res.cookie("token", token, {
            ...cookieOptions,
            maxAge: 7 * 24 * 60 * 60 * 1000 
        });

        const data = user.toObject();
        delete data.password;

        res.status(200).json({
            message: "LoggedIn Successfully",
            data: {
                token,
                user: data
            }
        })
    }

    logout = async (req, res) => {
        res.clearCookie("token", cookieOptions);

        res.status(200).json({
            message: "Logged Out Successfully"
        })
    }

    getProfile = async (req, res) => {
        res.status(200).json({
            message: "Get my data successfully",
            data: req.user
        })
    }

    updateProfile = async (req, res) => {
        const { name, phone, avatar } = req.body;

        const user = req.user;

        user.name = name || user.name;
        user.phone = phone || user.phone;
        user.avatar = avatar || user.avatar;

        await user.save();

        res.status(200).json({
            message: "Updated Profile Successfully",
            data: user
        })
    }
}

module.exports = new AuthController();
