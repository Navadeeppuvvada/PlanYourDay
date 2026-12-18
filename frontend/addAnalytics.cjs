const fs = require("node:fs");

const path = require("node:path");


const appPath = path.join(
    __dirname,
    "src",
    "App.jsx"
);


const backupPath = path.join(
    __dirname,
    "App.jsx.before-analytics.bak"
);


let code = fs.readFileSync(
    appPath,
    "utf8"
);


const requiredFiles = [
    "src/components/Analytics.jsx",
    "src/components/Analytics.css",
    "src/services/analytics.js",
    "src/services/api.js",
    "src/services/habitApi.js",
    "src/services/focusApi.js"
];


for (const file of requiredFiles) {

    const filePath = path.join(__dirname, file);

    if (!fs.existsSync(filePath)) {

        throw new Error(
            `Missing required file: ${file}`
        );

    }

}


if (code.includes('path="/analytics"')) {

    console.log("Analytics already integrated.");

    process.exit(0);

}


if (
    !code.includes("const navigation = [") ||
    !code.includes("<Routes>")
) {

    throw new Error(
        "Unexpected App.jsx structure. No changes made."
    );

}


// Backup existing App.jsx

if (!fs.existsSync(backupPath)) {

    fs.copyFileSync(appPath, backupPath);

}


// Add imports

code = `
import Analytics from "./components/Analytics";
import { ChartColumn as AnalyticsIcon } from "lucide-react";

` + code;


// Add sidebar navigation

code = code.replace(
    "const navigation = [",
    `const navigation = [
    {
        name: "Analytics",
        path: "/analytics",
        icon: AnalyticsIcon
    },`
);


// Add React Router route

code = code.replace(
    "<Routes>",
    `<Routes>

        <Route
            path="/analytics"
            element={<Analytics />}
        />`
);


// Save file

fs.writeFileSync(
    appPath,
    code,
    "utf8"
);


console.log("Analytics integrated successfully.");

console.log("Previous App.jsx backup saved.");

console.log("Open http://localhost:5173/#/analytics");