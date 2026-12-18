const cloudinary = require("cloudinary").v2;

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
});

const uploadBuffer = (buffer) => {
    return new Promise((resolve, reject) => {
        cloudinary.uploader.upload_stream(
            { folder: "droplive", resource_type: "image" },
            (error, result) => {
                if(error) return reject(error);
                resolve(result);
            }
        ).end(buffer);
    })
}

module.exports = {
    cloudinary,
    uploadBuffer
}
