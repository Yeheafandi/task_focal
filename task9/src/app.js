require("dotenv").config();
const express = require("express");
const morgan = require("morgan");
const cookieParser = require("cookie-parser");
const path = require("path");
const connectDB = require("./config/db");
const errorHandler = require("./middlewares/errorHandler");
const { limiter } = require("./middlewares/limiter");

const app = express();

app.use(express.json());
app.use((req, res, next) => {
    req.body = req.body || {};
    next();
});
app.use(cookieParser());
app.use(morgan("dev"));
app.use(limiter);
app.use(express.static(path.join(__dirname, "..", "public")));

app.use("/api/auth", require("./routes/auth.routes"));
app.use("/api/cars", require("./routes/car.routes"));
app.use("/api/test-drives", require("./routes/testDrive.routes"));
app.use("/api/admin", require("./routes/admin.routes"));

app.use((req, res) => {
    res.status(404).json({ message: "Route Not Found" })
});
app.use(errorHandler);

const PORT = process.env.PORT || 4000;

connectDB().then(() => {
    app.listen(PORT, () => {
        console.log(`Server is Running on port ${PORT}`)
    })
});
