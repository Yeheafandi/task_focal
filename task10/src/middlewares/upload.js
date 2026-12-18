const multer = require("multer");

const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

const fileFilter = (req, file, cb) => {
    if(!allowedTypes.includes(file.mimetype)) {
        const err = new Error("Only jpeg, png and webp images are allowed");
        err.status = 400;
        return cb(err);
    }

    cb(null, true);
}

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter
});

module.exports = upload;
