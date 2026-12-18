require("dotenv").config();

const express = require("express");

const path = require("node:path");

const cookieParser = require("cookie-parser");

const db = require("./config/db");

const authRoutes = require("./routes/authRoutes");

const authenticateUser = require(
    "./middleware/authMiddleware"
);

const taskRoutes = require("./routes/taskRoutes");

const habitRoutes = require("./routes/habitRoutes");

const focusRoutes = require("./routes/focusRoutes");


if (
    !process.env.JWT_SECRET ||
    process.env.JWT_SECRET.length < 32
) {

    throw new Error("Configure a strong JWT_SECRET in .env");

}


const app = express();

const settingsRoutes = require("./routes/settingsRoutes");

const domain = process.env.RAILWAY_PUBLIC_DOMAIN;
const FRONTEND_URL = process.env.FRONTEND_URL || (domain ? "https://" + domain : null);
app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use((req,res,next) => {
    res.set("X-Content-Type-Options", "nosniff");
    res.set("Referrer-Policy", "same-origin");
    res.set("Content-Security-Policy", "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'self'");
    next();
});
app.use("/api", (req,res,next) => { res.set("Cache-Control","no-store"); next(); });

app.use(express.json({

    limit: "100kb"

}));


app.use(cookieParser());


// ---------------- REQUEST PROTECTION ----------------

app.use("/api", (req, res, next) => {

    const safeMethods = ["GET", "HEAD", "OPTIONS"];

    if (!safeMethods.includes(req.method)) {

        if (

            (!FRONTEND_URL || req.get("Origin") !== FRONTEND_URL) ||

            req.get("X-DayFlow") !== "1"

        ) {

            return res.status(403).json({
                message: "Request rejected"
            });

        }

    }

    next();

});


// ---------------- PUBLIC ROUTES ----------------

app.use(express.static(path.join(__dirname, "public"), { dotfiles: "deny" }));


app.get("/api/health", async (req, res) => {

    try {

        await db.query("SELECT id FROM users LIMIT 0");

        res.json({

            server: "Running",

            database: "Connected"

        });

    } catch (error) {

        console.error(error.code);

        res.status(503).json({

            server: "Running",

            database: "Disconnected"

        });

    }

});


app.use("/api/auth", authRoutes);

const notificationRoutes = require(
    "./routes/notificationRoutes"
);

app.use(
    "/api/notifications",
    authenticateUser,
    notificationRoutes
);

app.use(
    "/api/settings",
    authenticateUser,
    settingsRoutes
);


// ---------------- PROTECTED ROUTES ----------------

if (process.env.OWNERSHIP_ROUTES_READY === "true") {

    app.use(
        "/api/tasks",
        authenticateUser,
        taskRoutes
    );

    app.use(
        "/api/habits",
        authenticateUser,
        habitRoutes
    );

    app.use(
        "/api/focus",
        authenticateUser,
        focusRoutes
    );

} else {

    app.use(
        ["/api/tasks", "/api/habits", "/api/focus"],
        (req, res) => {

            res.status(503).json({
                message: "Account isolation setup is pending"
            });

        }
    );

}

// ---------------- START SERVER ----------------

const PORT = Number(process.env.PORT) || 5000;

const server = app.listen(PORT);

server.on("listening", () => {

    console.log(`DayFlow running on port ${PORT}`);

    console.log(`Process ID: ${process.pid}`);

});

server.on("error", (error) => {

    if (error.code === "EADDRINUSE") {

        console.error(`Port ${PORT} is already in use.`);

    } else {

        console.error("Server startup failed:", error);

    }

    process.exit(1);

});