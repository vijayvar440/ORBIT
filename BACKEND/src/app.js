
const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");

const authRouter = require("./router/auth.routes");
const postRouter = require("./router/post.routes");
const massageRouter = require("./router/message.routes");

const app = express();

// ================= CORS CONFIGURATION =================

const allowedOrigins = [
    "http://localhost:5173",
    "http://localhost:3000",
    "https://orbit-one-inky.vercel.app"
];

const corsOptions = {
    origin: allowedOrigins,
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
    ],
    optionsSuccessStatus: 204
};

// ================= MIDDLEWARE =================

app.use(cors(corsOptions));

// Explicitly handle preflight requests
app.options(/.*/, cors(corsOptions));

app.use(express.json());
app.use(cookieParser());

// ================= API ROUTES =================

app.use("/api/auth", authRouter);
app.use("/api/post", postRouter);
app.use("/api/message", massageRouter);

module.exports = app;
