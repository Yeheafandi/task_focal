const TestDrive = require("../models/TestDrive");
const Car = require("../models/Car");

class TestDrivesControllers {
    add = async (req, res) => {
        const { carId, requestedDate, notes } = req.body;

        if(!carId || !requestedDate) return res.status(400).json({
            message: "carId and requestedDate are required"
        })

        const car = await Car.findById(carId);

        if(!car) return res.status(404).json({
            message: "Car Not Found"
        })

        if(!car.isAvailable) return res.status(400).json({
            message: "Car is not available"
        })

        const testDrive = await TestDrive.create({
            userId: req.user._id,
            carId,
            requestedDate,
            notes
        });

        res.status(201).json({
            message: "Test drive booked successfully",
            data: testDrive
        })
    }

    getMy = async (req, res) => {
        const testDrives = await TestDrive
            .find({ userId: req.user._id })
            .populate("carId", "brand model year price images")
            .sort({ createdAt: -1 });

        res.status(200).json({
            message: "Fetched my test drives",
            data: testDrives
        })
    }

    getAll = async (req, res) => {
        const testDrives = await TestDrive
            .find()
            .populate("userId", "name email phone")
            .populate("carId", "brand model year price")
            .sort({ createdAt: -1 });

        res.status(200).json({
            message: "Fetched All data",
            data: testDrives
        })
    }

    updateStatus = async (req, res) => {
        const id = req.params.id;
        const { status } = req.body;

        if(!["Pending", "Approved", "Completed", "Cancelled"].includes(status)) return res.status(400).json({
            message: "Status must be Pending, Approved, Completed or Cancelled"
        })

        const testDrive = await TestDrive.findById(id);

        if(!testDrive) return res.status(404).json({
            message: "Test drive Not Found"
        })

        testDrive.status = status;

        await testDrive.save();

        res.status(200).json({
            message: "Test drive status updated",
            data: testDrive
        })
    }
}

module.exports = new TestDrivesControllers();
