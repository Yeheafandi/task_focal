const { Server } = require("socket.io");

let io;

const initSocket = (server) => {
    io = new Server(server, {
        cors: { origin: "*" }
    });

    io.on("connection", (socket) => {
        io.emit("online_users", io.sockets.sockets.size);

        socket.on("disconnect", () => {
            io.emit("online_users", io.sockets.sockets.size);
        })
    })

    return io;
}

const getIO = () => {
    if(!io) throw new Error("Socket.IO is not initialized");

    return io;
}

module.exports = {
    initSocket,
    getIO
}
