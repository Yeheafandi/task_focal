require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const connectDB = require("./src/config/db");
const User = require("./src/models/User");
const Car = require("./src/models/Car");

const cars = [
    {
        brand: "Toyota",
        model: "Supra GR",
        year: 2023,
        price: 58000,
        mileage: 0,
        fuelType: "Petrol",
        transmission: "Automatic",
        condition: "New",
        color: "Obsidian Black",
        isFeatured: true,
        images: ["https://placehold.co/800x500?text=Toyota+Supra+GR"],
        description: "Rear-wheel drive sports coupe with a turbocharged inline-six engine.",
        specifications: { engine: "3.0L Turbo Inline-6", horsepower: 382, seats: 2 }
    },
    {
        brand: "BMW",
        model: "M4 Competition",
        year: 2024,
        price: 89000,
        mileage: 0,
        fuelType: "Petrol",
        transmission: "Automatic",
        condition: "New",
        color: "Chalk White",
        isFeatured: true,
        images: ["https://placehold.co/800x500?text=BMW+M4+Competition"],
        description: "High-performance coupe with a twin-turbo engine and sport suspension.",
        specifications: { engine: "3.0L Twin-Turbo Inline-6", horsepower: 503, seats: 4 }
    },
    {
        brand: "Mercedes",
        model: "C300",
        year: 2022,
        price: 41000,
        mileage: 21000,
        fuelType: "Petrol",
        transmission: "Automatic",
        condition: "Used",
        color: "Obsidian Black",
        images: ["https://placehold.co/800x500?text=Mercedes+C300"],
        description: "Comfortable luxury sedan in excellent condition.",
        specifications: { engine: "2.0L Turbo Inline-4", horsepower: 255, seats: 5 }
    },
    {
        brand: "Porsche",
        model: "911 Carrera",
        year: 2023,
        price: 124000,
        mileage: 0,
        fuelType: "Petrol",
        transmission: "Automatic",
        condition: "New",
        color: "Chalk White",
        isFeatured: true,
        images: ["https://placehold.co/800x500?text=Porsche+911+Carrera"],
        description: "Iconic rear-engine sports car.",
        specifications: { engine: "3.0L Twin-Turbo Flat-6", horsepower: 379, seats: 4 }
    },
    {
        brand: "Tesla",
        model: "Model 3",
        year: 2023,
        price: 36000,
        mileage: 15000,
        fuelType: "Electric",
        transmission: "Automatic",
        condition: "Used",
        color: "Pearl White",
        images: ["https://placehold.co/800x500?text=Tesla+Model+3"],
        description: "Electric sedan with long range and fast charging.",
        specifications: { engine: "Dual Motor Electric", horsepower: 480, seats: 5 }
    },
    {
        brand: "Toyota",
        model: "Corolla Hybrid",
        year: 2021,
        price: 19500,
        mileage: 42000,
        fuelType: "Hybrid",
        transmission: "Automatic",
        condition: "Used",
        color: "Silver",
        images: ["https://placehold.co/800x500?text=Toyota+Corolla+Hybrid"],
        description: "Economical family car with low fuel consumption.",
        specifications: { engine: "1.8L Hybrid", horsepower: 121, seats: 5 }
    },
    {
        brand: "Ford",
        model: "Mustang GT",
        year: 2019,
        price: 32000,
        mileage: 18000,
        fuelType: "Petrol",
        transmission: "Manual",
        condition: "Used",
        color: "Race Red",
        images: ["https://placehold.co/800x500?text=Ford+Mustang+GT"],
        description: "V8 muscle car with a six-speed manual gearbox.",
        specifications: { engine: "5.0L V8", horsepower: 450, seats: 4 }
    }
];

const seed = async () => {
    await connectDB();

    let admin = await User.findOne({ role: "admin" });

    if(!admin) {
        const password = await bcrypt.hash(process.env.ADMIN_PASSWORD, 12);

        admin = await User.create({
            name: process.env.ADMIN_NAME,
            email: process.env.ADMIN_EMAIL,
            password,
            role: "admin"
        });

        console.log("ADMIN CREATED");
    } else {
        console.log("Admin is already exist");
    }

    const count = await Car.countDocuments();

    if(count === 0) {
        await Car.insertMany(cars.map(e => ({ ...e, createdBy: admin._id })));

        console.log("CARS ADDED");
    } else {
        console.log("Cars are already exist");
    }
}

seed()
    .catch(err => {
        console.log("ERROR IN SEED", err.message)
    })
    .finally(() => {
        mongoose.disconnect();
    })
