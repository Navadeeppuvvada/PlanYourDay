const fs = require("node:fs");

const path = require("node:path");

const { spawnSync } = require("node:child_process");


const root = __dirname;

const frontend = path.join(root, "frontend");

const backend = path.join(root, "backend");

const changes = new Map();

const originals = new Map();


function readFile(file) {

    return fs.readFileSync(
        path.join(root, file),
        "utf8"
    );

}


function stageChange(file, code) {

    originals.set(file, readFile(file));

    changes.set(file, code);

}


// ---------------- VERIFY CONFIGURATION ----------------

const configPath = path.join(
    frontend,
    "src",
    "services",
    "config.js"
);

if (!fs.existsSync(configPath)) {

    throw new Error(
        "Create frontend/src/services/config.js first."
    );

}


// ---------------- CENTRALIZE API URLS ----------------

const services = [

    "api.js",

    "authApi.js",

    "habitApi.js",

    "focusApi.js",

    "settingsApi.js",

    "notificationApi.js"

];


for (const service of services) {

    const file = "frontend/src/services/" + service;

    const fullPath = path.join(root, file);

    if (!fs.existsSync(fullPath)) {

        console.log("Skipped missing service:", service);

        continue;

    }

    let code = readFile(file);

    if (code.includes('import API_URL from "./config"')) {

        continue;

    }

    const updated = code.replace(

        /["']http:\/\/localhost:5000\/api\/([a-zA-Z-]+)["']/g,

        (_, endpoint) =>

            'API_URL + "/' + endpoint + '"'

    );

    if (updated !== code) {

        code = `import API_URL from "./config";\n\n` + updated;

        stageChange(file, code);

        console.log("Prepared:", service);

    }

}


// ---------------- OPTIMIZE HABIT ROUTES ----------------

const habitFile = "backend/routes/habitRoutes.js";

let habitCode = readFile(habitFile);


if (!habitCode.includes("const logsByHabit = new Map()")) {

    const oldPattern =

        /const completedDates\s*=\s*logs\s*\.filter\(\s*log\s*=>\s*log\.habit_id\s*===\s*habit\.id\s*\)\s*\.map\(\s*log\s*=>\s*log\.log_date\s*\);/;


    const insertionPoint =

        /const result = habits\.map\(habit => \{/;


    if (

        oldPattern.test(habitCode) &&

        insertionPoint.test(habitCode)

    ) {

        habitCode = habitCode.replace(

            insertionPoint,

            `const logsByHabit = new Map();

        for (const log of logs) {

            if (!logsByHabit.has(log.habit_id)) {

                logsByHabit.set(log.habit_id, []);

            }

            logsByHabit.get(log.habit_id).push(
                log.log_date
            );

        }

        const result = habits.map(habit => {`

        );


        habitCode = habitCode.replace(

            oldPattern,

            `const completedDates =
                logsByHabit.get(habit.id) || [];`

        );


        stageChange(habitFile, habitCode);

        console.log("Prepared habit optimization.");

    } else {

        console.log(
            "Habit route structure differs. Skipped optimization."
        );

    }

}


// ---------------- CREATE BACKUPS ----------------

const backupFolder = path.join(

    root,

    "backup-before-optimization-" + Date.now()

);


for (const file of changes.keys()) {

    const target = path.join(
        backupFolder,
        file
    );

    fs.mkdirSync(path.dirname(target), {
        recursive: true
    });

    fs.copyFileSync(

        path.join(root, file),

        target

    );

}


if (changes.size > 0) {

    console.log("Backup created:", backupFolder);

}


// ---------------- APPLY CHANGES ----------------

try {

    for (const [file, code] of changes) {

        fs.writeFileSync(

            path.join(root, file),

            code,

            "utf8"

        );

    }


    // Check backend syntax

    const backendFiles = [

        "server.js",

        "config/db.js",

        "middleware/authMiddleware.js",

        "routes/authRoutes.js",

        "routes/taskRoutes.js",

        "routes/habitRoutes.js",

        "routes/focusRoutes.js",

        "routes/settingsRoutes.js",

        "routes/notificationRoutes.js"

    ];


    for (const file of backendFiles) {

        const fullPath = path.join(backend, file);

        if (!fs.existsSync(fullPath)) {

            console.log("Missing backend file:", file);

            continue;

        }

        const result = spawnSync(

            process.execPath,

            ["--check", fullPath],

            {
                cwd: backend,
                stdio: "inherit"
            }

        );

        if (result.status !== 0) {

            throw new Error(
                "Backend syntax failure: " + file
            );

        }

        console.log("PASS:", file);

    }


    // Frontend production build

    console.log("\nRunning frontend production build...");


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

        throw new Error(
            "Frontend build failed."
        );

    }


    console.log("\nOptimization checks completed.");

    console.log("Modified files:", changes.size);

    console.log("Production build successful.");

} catch (error) {

    for (const [file, original] of originals) {

        fs.writeFileSync(

            path.join(root, file),

            original,

            "utf8"

        );

    }

    console.error(error.message);

    console.error("Original source files restored.");

    process.exit(1);

}