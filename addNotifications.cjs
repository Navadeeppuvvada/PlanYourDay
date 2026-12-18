const fs = require("node:fs");

const path = require("node:path");

const { spawnSync } = require("node:child_process");


const root = __dirname;

const frontend = path.join(root, "frontend");

const backend = path.join(root, "backend");


const serverPath = path.join(
    backend,
    "server.js"
);

const appPath = path.join(
    frontend,
    "src",
    "App.jsx"
);


const requiredFiles = [

    "backend/routes/notificationRoutes.js",

    "frontend/src/components/NotificationBell.jsx",

    "frontend/src/components/NotificationBell.css",

    "frontend/src/services/notificationApi.js",

    "frontend/src/services/authenticatedFetch.js"

];


for (const file of requiredFiles) {

    if (!fs.existsSync(path.join(root, file))) {

        throw new Error(
            "Missing required file: " + file
        );

    }

}


const originalServer = fs.readFileSync(
    serverPath,
    "utf8"
);

const originalApp = fs.readFileSync(
    appPath,
    "utf8"
);


let server = originalServer;

let app = originalApp;


// ---------------- CHECK EXISTING SETUP ----------------

if (

    server.includes("/api/notifications") ||

    app.includes("import NotificationBell")

) {

    throw new Error(
        "Notifications already exist or are partially installed."
    );

}


if (

    !server.includes("authenticateUser") ||

    !server.includes('app.use("/api/auth", authRoutes);')

) {

    throw new Error(
        "Authentication configuration not found."
    );

}


if (

    !app.includes("openEditModal") ||

    !app.includes("allTasks") ||

    !app.includes('className="topbar-actions"') ||

    !app.includes("user.id")

) {

    throw new Error(
        "Unexpected App.jsx structure. No changes made."
    );

}


// ---------------- BACKEND INTEGRATION ----------------

server = server.replace(

    'app.use("/api/auth", authRoutes);',

    `app.use("/api/auth", authRoutes);

const notificationRoutes = require(
    "./routes/notificationRoutes"
);

app.use(
    "/api/notifications",
    authenticateUser,
    notificationRoutes
);`

);


// ---------------- FRONTEND INTEGRATION ----------------

app = `
import NotificationBell from "./components/NotificationBell";

` + app;


app = app.replace(

    '<div className="topbar-actions">',

    `<div className="topbar-actions">

        <NotificationBell
            key={user.id}
            userId={user.id}
            tasks={allTasks}
            onOpenTask={openEditModal}
        />`

);


// ---------------- BACKUP ----------------

const backupFolder = path.join(

    root,

    "backup-before-notifications-" +
    Date.now()

);


fs.mkdirSync(backupFolder, {

    recursive: true

});


fs.copyFileSync(

    serverPath,

    path.join(backupFolder, "server.js")

);


fs.copyFileSync(

    appPath,

    path.join(backupFolder, "App.jsx")

);


console.log("Backup created:", backupFolder);


// ---------------- APPLY AND TEST ----------------

try {

    fs.writeFileSync(serverPath, server, "utf8");

    fs.writeFileSync(appPath, app, "utf8");


    const backendFiles = [

        serverPath,

        path.join(
            backend,
            "routes",
            "notificationRoutes.js"
        )

    ];


    for (const file of backendFiles) {

        const result = spawnSync(

            process.execPath,

            ["--check", file],

            {
                cwd: backend,
                stdio: "inherit"
            }

        );

        if (result.status !== 0) {

            throw new Error("Backend syntax check failed.");

        }

    }


    console.log("Backend syntax check passed.");


    const vitePath = path.join(

        frontend,

        "node_modules",

        "vite",

        "bin",

        "vite.js"

    );


    const build = spawnSync(

        process.execPath,

        [vitePath, "build"],

        {
            cwd: frontend,
            stdio: "inherit"
        }

    );


    if (build.status !== 0) {

        throw new Error("Frontend build failed.");

    }


    console.log("Notifications integrated successfully.");

    console.log("Restart your backend and frontend.");

} catch (error) {

    fs.writeFileSync(
        serverPath,
        originalServer,
        "utf8"
    );

    fs.writeFileSync(
        appPath,
        originalApp,
        "utf8"
    );

    console.error(error.message);

    console.error("Original files restored.");

    process.exit(1);

}