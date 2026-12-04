const mongoose = require("mongoose");

const carSchema = new mongoose.Schema({
    brand: {
        type: String,
        required: true
    },
    model: {
        type: String,
        required: true
    },
    year: {
        type: Number,
        required: true,
        min: 1990
    },
    price: {
        type: Number,
        required: true,
        min: 0
    },
    mileage: {
        type: Number,
        required: true,
        min: 0
    },
    fuelType: {
        type: String,
        enum: ["Petrol", "Diesel", "Hybrid", "Electric"],
        default: "Petrol"
    },
    transmission: {
        type: String,
        enum: ["Automatic", "Manual"],
        default: "Automatic"
    },
    condition: {
        type: String,
        enum: ["New", "Used"],
        default: "New"
    },
    color: String,
    isAvailable: {
        type: Boolean,
        default: true
    },
    isFeatured: {
        type: Boolean,
        default: false
    },
    images: [String],
    description: String,
    specifications: {
        engine: String,
        horsepower: Number,
        seats: Number
    },
    createdBy: {
        type: mongoose.Types.ObjectId,
        ref: "User"
    }
}, { timestamps: true });

const Car = mongoose.model("Car", carSchema);

module.exports = Car;
