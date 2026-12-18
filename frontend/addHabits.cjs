const fs = require("node:fs");

const path = require("node:path");

const appPath = path.join(
    __dirname,
    "src",
    "App.jsx"
);

const backupPath = path.join(
    __dirname,
    "App.jsx.before-habits.bak"
);

let code = fs.readFileSync(appPath, "utf8");


if (code.includes('path="/habits"')) {

    console.log("Habit Tracker is already integrated.");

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


if (!fs.existsSync(backupPath)) {

    fs.copyFileSync(appPath, backupPath);

}


// Add imports
code = `
import HabitTracker from "./components/HabitTracker";
import { Target as HabitIcon } from "lucide-react";
` + code;


// Add sidebar navigation
code = code.replace(
    "const navigation = [",
    `const navigation = [
    {
        name: "Habit Tracker",
        path: "/habits",
        icon: HabitIcon
    },`
);


// Add React Router route
code = code.replace(
    "<Routes>",
    `<Routes>

        <Route
            path="/habits"
            element={<HabitTracker />}
        />`
);


// Save updated App.jsx
fs.writeFileSync(appPath, code, "utf8");


console.log("Habit Tracker integrated successfully.");

console.log("Original App.jsx backup saved.");

console.log("Open http://localhost:5173/#/habits");