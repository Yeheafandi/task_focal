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

    if(err.name === "MulterError") {
        return res.status(400).json({
            message: err.code === "LIMIT_FILE_SIZE" ? "File is too large, max size is 5MB" : err.message
        })
    }

    const status = err.status || (err.http_code === 400 ? 400 : 500);

    res.status(status).json({
        message: status === 500 ? "Server Error" : err.message
    })
}

module.exports = errorHandler;
