
const mongoose = require("mongoose");

async function connectDB() {
    try {
        if (!process.env.MONGO_URL) {
            throw new Error("MONGO_URL is missing in environment variables");
        }

        await mongoose.connect(process.env.MONGO_URL);

        console.log("MongoDB Connected Successfully");
        console.log("Database Name:", mongoose.connection.name);
        console.log("Database Host:", mongoose.connection.host);

    } catch (err) {
        console.error("MongoDB Connection Failed:", err.message);
        throw err;
    }
}

module.exports = connectDB;
