
require("dotenv").config();

const http = require("http");
const path = require("path");
const express = require("express");
const { Server } = require("socket.io");

const callSocket = require("./src/socket/call.socket");

// App and Database
const app = require("./src/app");
const conectDB = require("./src/db/db");

conectDB();

// ================= STATIC UPLOADS =================

app.use(
    "/uploads",
    express.static(path.join(__dirname, "uploads"))
);

// ================= NOTIFICATION ROUTES =================

const notificationRoutes =
    require("./src/router/notification.routes");

app.use("/api/notification", notificationRoutes);

// ================= PUSH NOTIFICATION ROUTES =================

const pushRoutes =
    require("./src/router/push.routes");

app.use("/api/push", pushRoutes);

// ================= HEALTH CHECK =================

app.get("/health", (req, res) => {
    res.status(200).json({
        status: "OK",
        message: "Server is awake 🚀",
        time: new Date().toISOString()
    });
});

// ================= HTTP SERVER =================

const server = http.createServer(app);

// ================= SOCKET.IO =================

const io = new Server(server, {
    cors: {
        origin: [
            "https://orbit-one-inky.vercel.app",
            "http://localhost:5173",
            "http://localhost:3000"
        ],
        methods: [
            "GET",
            "POST",
            "PUT",
            "DELETE"
        ],
        credentials: true
    },

    transports: [
        "websocket",
        "polling"
    ]
});

// ================= CHAT USERS =================

// One user can have multiple active socket connections.
const users = {};

// ================= EMIT TO USER =================

function emitToUser(userId, event, data) {
    if (!userId) return;

    const userSockets = users[String(userId)];

    if (!userSockets || userSockets.size === 0) {
        return;
    }

    userSockets.forEach((socketId) => {
        io.to(socketId).emit(event, data);
    });
}

// ================= SOCKET CONNECTION =================

io.on("connection", (socket) => {

    console.log("🟢 User Connected:", socket.id);

    // ================= JOIN USER =================

    socket.on("join", (userId) => {

        if (!userId) return;

        userId = String(userId);

        if (!users[userId]) {
            users[userId] = new Set();
        }

        users[userId].add(socket.id);

        // Store user ID for safe disconnect cleanup
        socket.data.userId = userId;

        console.log(
            `👤 User Joined: ${userId} | Socket: ${socket.id}`
        );

        io.emit(
            "online-users",
            Object.keys(users)
        );
    });

    // ================= DISCONNECT =================

    socket.on("disconnect", () => {

        const userId = socket.data.userId;

        if (userId && users[userId]) {

            users[userId].delete(socket.id);

            // Remove user only when all their sockets disconnect
            if (users[userId].size === 0) {
                delete users[userId];
            }
        }

        io.emit(
            "online-users",
            Object.keys(users)
        );

        console.log("🔴 User Disconnected:", socket.id);
    });

    // ================= TYPING =================

    socket.on("typing", ({ sender, receiver } = {}) => {

        if (!sender || !receiver) return;

        emitToUser(
            receiver,
            "typing",
            sender
        );
    });

    // ================= STOP TYPING =================

    socket.on("stop_typing", ({ sender, receiver } = {}) => {

        if (!sender || !receiver) return;

        emitToUser(
            receiver,
            "stop_typing",
            sender
        );
    });

    // ================= SEND MESSAGE =================

    socket.on("send_message", (data) => {

        if (!data) return;

        const receiverId =
            data.receiver || data.receiverId;

        if (!receiverId) return;

        emitToUser(
            receiverId,
            "receive_message",
            data
        );
    });

    // ================= MESSAGE DELIVERED =================

    socket.on(
        "message_delivered",
        ({ messageId, senderId } = {}) => {

            if (!messageId || !senderId) return;

            emitToUser(
                senderId,
                "message_delivered",
                {
                    messageId
                }
            );
        }
    );

    // ================= MESSAGE SEEN =================

    socket.on(
        "message_seen",
        ({ messageId, senderId } = {}) => {

            if (!messageId || !senderId) return;

            emitToUser(
                senderId,
                "message_seen",
                {
                    messageId
                }
            );
        }
    );

});

// ================= AUDIO / VIDEO CALLING =================

callSocket(io);

// ================= START SERVER =================

const PORT = process.env.PORT || 10000;

server.listen(PORT, () => {
    console.log(`🚀 Server is running on port ${PORT}`);
});
