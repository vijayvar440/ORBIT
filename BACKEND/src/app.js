
const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");

const authRouter = require("./router/auth.routes");
const postRouter = require("./router/post.routes");
const massageRouter = require("./router/message.routes");

const app = express();

// Allowed frontend origins
const allowedOrigins = [
    "http://localhost:5173",
    "http://localhost:3000",
    "https://orbit-one-inky.vercel.app"
];

// CORS configuration
const corsOptions = {
    origin: (origin, callback) => {
        console.log("CORS Request Origin:", origin);

        // Allow requests without an Origin header
        if (!origin) {
            return callback(null, true);
        }

        // Allow trusted frontend origins
        if (allowedOrigins.includes(origin)) {
            return callback(null, true);
        }

        console.error("Blocked CORS Origin:", origin);
        return callback(null, false);
    },

    credentials: true,

    methods: [
        "GET",
        "POST",
        "PUT",
        "PATCH",
        "DELETE",
        "OPTIONS"
    ],

    allowedHeaders: [
        "Content-Type",
        "Authorization",
        "X-Requested-With"
    ]
};

// Middleware
app.use(cors(corsOptions));
app.use(express.json());
app.use(cookieParser());

// API Routes
app.use("/api/auth", authRouter);
app.use("/api/post", postRouter);
app.use("/api/message", massageRouter);

module.exports = app;
