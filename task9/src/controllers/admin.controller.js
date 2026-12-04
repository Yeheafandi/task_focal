const Car = require("../models/Car");
const User = require("../models/User");
const TestDrive = require("../models/TestDrive");

class AdminControllers {
    getStats = async (req, res) => {
        const totalCars = await Car.countDocuments({ isAvailable: true });
        const totalUsers = await User.countDocuments({ role: "user" });
        const pendingTestDrives = await TestDrive.countDocuments({ status: "Pending" });

        res.status(200).json({
            message: "Fetched dashboard stats",
            data: {
                totalCars,
                totalUsers,
                pendingTestDrives
            }
        })
    }

    getUsers = async (req, res) => {
        const users = await User.find({ role: "user" }).select("-password");

        res.status(200).json({
            message: "Fetched All data",
            data: users
        })
    }
}

module.exports = new AdminControllers();
