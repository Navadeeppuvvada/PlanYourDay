const fs = require("node:fs");

const path = require("node:path");

const { spawnSync } = require("node:child_process");


const root = __dirname;

const appPath = path.join(root, "src", "App.jsx");

const original = fs.readFileSync(appPath, "utf8");

let code = original;


const requiredFiles = [

    "src/components/PremiumDashboard.jsx",

    "src/components/PremiumDashboard.css",

    "src/components/WorkspaceTools.jsx",

    "src/components/WorkspaceTools.css"

];


for (const file of requiredFiles) {

    if (!fs.existsSync(path.join(root, file))) {

        throw new Error("Missing file: " + file);

    }

}


if (code.includes("import PremiumDashboard")) {

    console.log("Premium dashboard already integrated.");

    process.exit(0);

}


function replaceRequired(pattern, replacement) {

    const updated = code.replace(pattern, replacement);

    if (updated === code) {

        throw new Error(
            "Expected App.jsx pattern was not found: " +
            String(pattern)
        );

    }

    code = updated;

}


// Verify previous integration

const requiredPatterns = [

    "const [prefs, setPrefs]",

    "function renderDashboard()",

    "function renderAllTasks()",

    "function renderTasks(",

    "function openCreateModal(",

    "function openEditModal(",

    "function handleStatusChange(",

    'path="/focus"',

    'path="/habits"',

    'path="/settings"',

    'path="/analytics"'

];


for (const item of requiredPatterns) {

    if (!code.includes(item)) {

        throw new Error(
            "Previous integration missing: " + item
        );

    }

}


// Add component imports

code = `
import PremiumDashboard from "./components/PremiumDashboard";

import WorkspaceTools from "./components/WorkspaceTools";

` + code;


// Replace dashboard implementation

replaceRequired(

    /function renderDashboard\(\)\s*\{[\s\S]*?(?=function renderAllTasks\(\))/,

    `function renderDashboard() {

        return (

            <PremiumDashboard

                user={user}

                preferences={prefs}

                allTasks={allTasks}

                selectedDate={selectedDate}

                setSelectedDate={setSelectedDate}

                openCreateModal={openCreateModal}

                openEditModal={openEditModal}

                renderTasks={renderTasks}

                loading={loading}

                error={error}

            />

        );

    }


    `

);


// Add toast state

replaceRequired(

    "const location = useLocation();",

    `const location = useLocation();

    const [toast, setToast] = useState(null);

    function notify(message) {

        setToast({

            message,

            id: Date.now()

        });

    }

    useEffect(() => {

        if (!toast) return;

        const timeout = setTimeout(() => {

            setToast(null);

        }, 2800);

        return () => clearTimeout(timeout);

    }, [toast]);`

);


// Add search palette and bottom navigation

replaceRequired(

    '<div className="topbar-actions">',

    `<div className="topbar-actions">

        <WorkspaceTools
            onCreate={() =>
                openCreateModal(
                    ["/", "/planner"].includes(location.pathname)
                        ? selectedDate
                        : today
                )
            }
        />`

);


// Add task creation toast

replaceRequired(

    /await createTask\(data\);/,

    `await createTask(data);

    notify("Task created successfully");`

);


// Add task update toast

replaceRequired(

    /await updateTask\(\s*editingTask\.id,\s*data\s*\);/,

    `await updateTask(editingTask.id, data);

    notify("Task updated successfully");`

);


// Add status update toast

replaceRequired(

    /await updateTaskStatus\(id, status\);/,

    `await updateTaskStatus(id, status);

    notify(
        status === "completed"
            ? "Task completed!"
            : status === "in_progress"
            ? "Task moved to In Progress"
            : "Task moved to To Do"
    );`

);


// Add delete toast

replaceRequired(

    /performAction\(\(\) => deleteTask\(id\)\);/,

    `performAction(async () => {

        await deleteTask(id);

        notify("Task deleted successfully");

    });`

);


// Display notifications

replaceRequired(

    /<main className="container">/,

    `<main className="container">

        {toast && (

            <div
                key={toast.id}
                className="df-toast"
                role="status"
            >

                {toast.message}

            </div>

        )}`

);


// Arrange sidebar navigation

replaceRequired(

    /\{navigation\.map\(item => \{/,

    `{[...navigation].sort((a, b) => {

        const order = [

            "/",

            "/tasks",

            "/planner",

            "/kanban",

            "/habits",

            "/focus",

            "/analytics",

            "/settings"

        ];

        return order.indexOf(a.path) -
            order.indexOf(b.path);

    }).map(item => {`

);


// Save backup

const backupPath = path.join(

    root,

    "App.jsx.before-premium-" +
    Date.now() +
    ".bak"

);


fs.copyFileSync(appPath, backupPath);

fs.writeFileSync(appPath, code, "utf8");


console.log("Dashboard integration applied.");

console.log("Backup created:", backupPath);

console.log("Checking frontend build...");


// Run Vite build

const vitePath = path.join(

    root,

    "node_modules",

    "vite",

    "bin",

    "vite.js"

);


const result = spawnSync(

    process.execPath,

    [vitePath, "build"],

    {

        cwd: root,

        stdio: "inherit"

    }

);


if (result.status !== 0) {

    fs.writeFileSync(appPath, original, "utf8");

    console.error(
        "Build failed. Original App.jsx restored."
    );

    process.exit(1);

}


console.log("Premium dashboard build successful.");

console.log("Open http://localhost:5173");