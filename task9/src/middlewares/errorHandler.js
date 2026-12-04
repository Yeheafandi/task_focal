const errorHandler = (err, req, res, next) => {
    if(err.name === "ValidationError") {
        return res.status(400).json({
            message: "Validation Error",
            data: Object.values(err.errors).map(e => ({
                field: e.path,
                message: e.message
            }))
        })
    }

    if(err.name === "CastError") {
        return res.status(400).json({
            message: err.path === "_id" ? "Invalid ID" : `Invalid ${err.path}`
        })
    }

    if(err.code === 11000) {
        return res.status(400).json({
            message: "Duplicate value",
            data: err.keyValue
        })
    }

    const status = err.status || 500;

    res.status(status).json({
        message: status === 500 ? "Server Error" : "Bad Request",
        data: err.message
    })
}

module.exports = errorHandler;
