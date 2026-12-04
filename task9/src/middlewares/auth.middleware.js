const jwt = require("jsonwebtoken");
const User = require("../models/User");

const authenticate = async (req, res, next) => {
    const authorization = req.headers.authorization;

    let token;

    if(authorization && authorization.startsWith("Bearer ")) {
        token = authorization.split(" ")[1];
    } else if(req.cookies && req.cookies.token) {
        token = req.cookies.token;
    }

    if(!token) return res.status(401).json({
        message: "Unauthorized"
    })

    let user;

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY);
        user = await User.findById(decoded.id).select("-password");
    } catch(err) {
        return res.status(401).json({
            message: "Unauthorized",
            data: err.message
        })
    }

    if(!user) return res.status(401).json({
        message: "Unauthorized"
    })

    req.user = user;

    next();
}

const authorize = (...roles) => {
    return (req, res, next) => {
        if(!roles.includes(req.user.role)) return res.status(403).json({
            message: "Forbidden"
        })

        next();
    }
}

module.exports = {
    authenticate,
    authorize
}
