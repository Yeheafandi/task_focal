const Car = require("../models/Car");
const TestDrive = require("../models/TestDrive");

const escapeRegex = (text) => String(text).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const fields = [
    "brand", "model", "year", "price", "mileage", "fuelType", "transmission",
    "condition", "color", "isAvailable", "isFeatured", "images", "description", "specifications"
];

const specFields = ["engine", "horsepower", "seats"];

class CarsControllers {
    getAll = async (req, res) => {
        const { brand, condition, fuelType, transmission, minPrice, maxPrice, search, sort } = req.query;

        const filter = {};

        if(brand) filter.brand = new RegExp(`^${escapeRegex(brand)}$`, "i");
        if(condition) filter.condition = condition;
        if(fuelType) filter.fuelType = fuelType;
        if(transmission) filter.transmission = transmission;

        if(minPrice || maxPrice) {
            if(isNaN(minPrice || 0) || isNaN(maxPrice || 0)) return res.status(400).json({
                message: "minPrice and maxPrice must be numbers"
            })

            filter.price = {};
            if(minPrice) filter.price.$gte = Number(minPrice);
            if(maxPrice) filter.price.$lte = Number(maxPrice);
        }

        if(search) {
            const regex = new RegExp(escapeRegex(search), "i");
            filter.$or = [{ brand: regex }, { model: regex }, { description: regex }];
        }

        const sorting = {
            price_asc: { price: 1 },
            price_desc: { price: -1 },
            newest: { createdAt: -1 }
        };

        const limit = Math.max(parseInt(req.query.limit) || 9, 1);
        const page = Math.max(parseInt(req.query.page) || 1, 1);
        const total = await Car.countDocuments(filter);
        const pages = Math.ceil(total / limit);
        const skip = (page - 1) * limit;

        const cars = await Car
            .find(filter)
            .sort(sorting[sort] || sorting.newest)
            .skip(skip)
            .limit(limit);

        const pagination = {
            limit,
            total,
            pages,
            page,
            isPrev: page > 1,
            isNext: page < pages
        };

        res.status(200).json({
            message: "Fetched All data",
            data: cars,
            pagination
        })
    }

    getFeatured = async (req, res) => {
        const cars = await Car.find({ isFeatured: true });

        res.status(200).json({
            message: "Fetched featured cars",
            data: cars
        })
    }

    getOne = async (req, res) => {
        const id = req.params.id;

        const car = await Car.findById(id).populate("createdBy", "name email");

        if(!car) return res.status(404).json({
            message: "Car Not Found"
        })

        res.status(200).json({
            message: "Get car successfully",
            data: car
        })
    }

    add = async (req, res) => {
        const data = {};

        fields.forEach(e => {
            if(req.body[e] !== undefined) data[e] = req.body[e];
        })

        data.createdBy = req.user._id;

        const car = await Car.create(data);

        res.status(201).json({
            message: "Added car successfully",
            data: car
        })
    }

    update = async (req, res) => {
        const id = req.params.id;

        const car = await Car.findById(id);

        if(!car) return res.status(404).json({
            message: "Car Not Found"
        })

        const { specifications } = req.body;

        if(specifications !== undefined && (typeof specifications !== "object" || specifications === null || Array.isArray(specifications))) {
            return res.status(400).json({
                message: "specifications must be an object"
            })
        }

        fields.forEach(e => {
            if(req.body[e] === undefined) return;

            if(e === "specifications") {
                specFields.forEach(s => {
                    if(specifications[s] !== undefined) car.set(`specifications.${s}`, specifications[s]);
                })
                return;
            }

            car[e] = req.body[e];
        })

        await car.save();

        res.status(200).json({
            message: "Car Updated",
            data: car
        })
    }

    remove = async (req, res) => {
        const id = req.params.id;

        const car = await Car.findById(id);

        if(!car) return res.status(404).json({
            message: "Car Not Found"
        })

        await Car.findByIdAndDelete(id);
        await TestDrive.deleteMany({ carId: id });

        res.status(200).json({
            message: "Car is Deleted"
        })
    }

    toggleAvailability = async (req, res) => {
        const id = req.params.id;

        const car = await Car.findById(id);

        if(!car) return res.status(404).json({
            message: "Car Not Found"
        })

        car.isAvailable = !car.isAvailable;

        await car.save();

        res.status(200).json({
            message: car.isAvailable ? "Car is Available" : "Car is Sold",
            data: car
        })
    }
}

module.exports = new CarsControllers();
