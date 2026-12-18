require("./instrument");
require("dotenv").config();
const express = require("express");
const http = require("http");
const path = require("path");
const cors = require("cors");
const morgan = require("morgan");
const Sentry = require("@sentry/node");
const connectDB = require("./src/config/db");
const { initSocket } = require("./src/config/socket");
const itemRoutes = require("./src/routes/itemRoutes");
const errorHandler = require("./src/middlewares/errorHandler");

const app = express();
const server = http.createServer(app);

initSocket(server);

app.use(cors());
app.use(express.json());
app.use(morgan("dev"));
app.use(express.static(path.join(__dirname, "public")));

app.use("/api/items", itemRoutes);

app.get("/debug-sentry", () => {
    throw new Error("Sentry test error");
});

app.use((req, res) => {
    res.status(404).json({ message: "Route Not Found" })
});

Sentry.setupExpressErrorHandler(app);
app.use(errorHandler);

const PORT = process.env.PORT || 4000;

connectDB().then(() => {
    server.listen(PORT, () => {
        console.log(`Server is Running on port ${PORT}`)
    })
});
