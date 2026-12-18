const mongoose = require("mongoose");

const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URL);
        console.log("Connected to DB successfully");
    } catch(err) {
        console.log("Error in Connecting to DB", err.message);
        process.exit(1);
    }
}

module.exports = connectDB;
