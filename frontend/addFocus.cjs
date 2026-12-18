const fs = require("node:fs");

const path = require("node:path");

const appPath = path.join(
    __dirname,
    "src",
    "App.jsx"
);

const backupPath = path.join(
    __dirname,
    "App.jsx.before-focus.bak"
);

let code = fs.readFileSync(appPath, "utf8");


if (code.includes('path="/focus"')) {

    console.log("Focus Room already integrated.");

    process.exit(0);

}


if (
    !code.includes("const navigation = [") ||
    !code.includes("<Routes>") ||
    !code.includes("allTasks")
) {

    throw new Error(
        "Unexpected App.jsx structure. No changes made."
    );

}


if (!fs.existsSync(backupPath)) {

    fs.copyFileSync(appPath, backupPath);

}


// Add component imports

code = `
import FocusRoom from "./components/FocusRoom";
import { Brain as FocusIcon } from "lucide-react";

` + code;


// Add navigation item

code = code.replace(
    "const navigation = [",
    `const navigation = [
    {
        name: "Focus Room",
        path: "/focus",
        icon: FocusIcon
    },`
);


// Add route

code = code.replace(
    "<Routes>",
    `<Routes>

        <Route
            path="/focus"
            element={
                <FocusRoom tasks={allTasks} />
            }
        />`
);


// Save App.jsx

fs.writeFileSync(appPath, code, "utf8");


console.log("Focus Room integrated successfully.");

console.log("App.jsx backup saved.");

console.log("Open http://localhost:5173/#/focus");