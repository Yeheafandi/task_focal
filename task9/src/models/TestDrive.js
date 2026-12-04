const mongoose = require("mongoose");

const testDriveSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Types.ObjectId,
        ref: "User",
        required: true
    },
    carId: {
        type: mongoose.Types.ObjectId,
        ref: "Car",
        required: true
    },
    requestedDate: {
        type: Date,
        required: true
    },
    status: {
        type: String,
        enum: ["Pending", "Approved", "Completed", "Cancelled"],
        default: "Pending"
    },
    notes: String
}, { timestamps: true });

const TestDrive = mongoose.model("TestDrive", testDriveSchema);

module.exports = TestDrive;
