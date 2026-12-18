const fs = require("node:fs");

const path = require("node:path");

const root = __dirname;


const files = {

    server: "backend/server.js",

    app: "frontend/src/App.jsx",

    focus: "frontend/src/components/FocusRoom.jsx"

};


function read(file) {

    return fs.readFileSync(
        path.join(root, file),
        "utf8"
    );

}


function replaceRequired(code, pattern, replacement) {

    const updated = code.replace(pattern, replacement);

    if (updated === code) {

        throw new Error(
            "Expected code was not found: " + pattern
        );

    }

    return updated;

}


const requiredFiles = [

    "backend/routes/settingsRoutes.js",

    "frontend/src/components/Settings.jsx",

    "frontend/src/components/Settings.css",

    "frontend/src/services/settingsApi.js",

    "frontend/src/services/authenticatedFetch.js"

];


for (const file of requiredFiles) {

    if (!fs.existsSync(path.join(root, file))) {

        throw new Error("Missing file: " + file);

    }

}


let server = read(files.server);

let app = read(files.app);

let focus = read(files.focus);


if (
    app.includes('path="/settings"') ||
    server.includes("/api/settings")
) {

    throw new Error(
        "Settings integration already exists or is partially installed."
    );

}


// ---------------- BACKEND ----------------

server = replaceRequired(

    server,

    /const app = express\(\);/,

    `const app = express();

const settingsRoutes = require("./routes/settingsRoutes");`

);


server = replaceRequired(

    server,

    /app\.use\("\/api\/auth", authRoutes\);/,

    `app.use("/api/auth", authRoutes);

app.use(
    "/api/settings",
    authenticateUser,
    settingsRoutes
);`

);


// ---------------- FRONTEND IMPORTS ----------------

app = `
import Settings from "./components/Settings";

import {
    Settings as SettingsIcon
} from "lucide-react";

import {
    getSettings
} from "./services/settingsApi";

` + app;


// ---------------- SIDEBAR ----------------

app = replaceRequired(

    app,

    "const navigation = [",

    `const navigation = [
    {
        name: "Profile & Settings",
        path: "/settings",
        icon: SettingsIcon
    },`

);


// ---------------- PROFILE STATE ----------------

app = replaceRequired(

    app,

    /function Workspace\(\{\s*user,\s*onLogout\s*\}\)\s*\{/,

    `function Workspace({ user: account, onLogout }) {

    const [prefs, setPrefs] = useState(null);

    const [prefsError, setPrefsError] = useState("");

    const user = prefs
        ? { ...account, ...prefs }
        : account;

    async function loadPreferences() {

        try {

            setPrefsError("");

            const data = await getSettings();

            setPrefs(data);

            setTheme(data.theme);

        } catch (error) {

            setPrefsError(error.message);

        }

    }

    useEffect(() => {

        loadPreferences();

    }, []);

    function handlePreferencesSaved(data) {

        setPrefs(data);

        setTheme(data.theme);

    }`

);


// ---------------- ACCOUNT THEME ----------------

app = replaceRequired(

    app,

    /const \[theme, setTheme\] = useState\([\s\S]*?\);/,

    'const [theme, setTheme] = useState("dark");'

);


app = replaceRequired(

    app,

    /useEffect\(\(\) => \{\s*localStorage\.setItem\("dayflow-theme", theme\);\s*\}, \[theme\]\);/,

    ""

);


// ---------------- AVATAR ----------------

app = replaceRequired(

    app,

    /user\.name\.charAt\(0\)\.toUpperCase\(\)/,

    `prefs?.avatar && prefs.avatar !== "initials"
        ? prefs.avatar
        : user.name.charAt(0).toUpperCase()`

);


// ---------------- SETTINGS ROUTE ----------------

app = replaceRequired(

    app,

    "<Routes>",

    `<Routes>

        <Route
            path="/settings"
            element={
                prefs ? (

                    <Settings
                        profile={prefs}
                        onSaved={handlePreferencesSaved}
                    />

                ) : prefsError ? (

                    <div className="error">

                        {prefsError}

                        <button onClick={loadPreferences}>
                            Retry
                        </button>

                    </div>

                ) : (

                    <p>Loading preferences...</p>

                )
            }
        />`

);


// ---------------- DASHBOARD GOAL ----------------

app = replaceRequired(

    app,

    "<p>Daily Progress</p>",

    `<p>Daily Progress</p>

    {prefs && (

        <p style={{ marginTop: "6px" }}>

            Goal: {completed} / {prefs.daily_task_goal} tasks

        </p>

    )}`

);


// ---------------- FOCUS ROOM PROPS ----------------

app = replaceRequired(

    app,

    /<FocusRoom\s+/,

    "<FocusRoom preferences={prefs} "

);


// ---------------- FOCUS ROOM SETTINGS ----------------

focus = replaceRequired(

    focus,

    /function FocusRoom\(\{\s*tasks\s*=\s*\[\],\s*userId\s*\}\)\s*\{/,

    `function FocusRoom({ tasks = [], userId, preferences }) {

    const durations = {

        focus: preferences?.focus_duration ?? 25,

        short: preferences?.short_break ?? 5,

        long: preferences?.long_break ?? 15

    };`

);


focus = replaceRequired(

    focus,

    /MODES\[mode\]\.minutes/,

    "durations[mode]"

);


focus = replaceRequired(

    focus,

    "const currentMode = MODES[timer.mode];",

    `const currentMode = MODES[timer.mode];

    const preferencesApplied = useRef(false);

    useEffect(() => {

        if (!preferences || preferencesApplied.current) {
            return;
        }

        preferencesApplied.current = true;

        setTimer(previous => {

            if (previous.sessionId) {
                return previous;
            }

            const minutes = {

                focus: preferences.focus_duration,

                short: preferences.short_break,

                long: preferences.long_break

            }[previous.mode];

            return {

                ...initialTimer(previous.mode, minutes),

                taskId: previous.taskId

            };

        });

    }, [preferences]);`

);


focus = replaceRequired(

    focus,

    "<p>Focused Today</p>",

    `<p>Focused Today</p>

    {preferences && (

        <p style={{ marginTop: "8px" }}>

            Goal: {preferences.daily_focus_goal} minutes

        </p>

    )}`

);


// ---------------- BACKUP ----------------

const backupPath = path.join(

    root,

    "backup-before-settings-" + Date.now()

);


for (const file of Object.values(files)) {

    const target = path.join(backupPath, file);

    fs.mkdirSync(path.dirname(target), {

        recursive: true

    });

    fs.copyFileSync(

        path.join(root, file),

        target

    );

}


// ---------------- WRITE FILES ----------------

fs.writeFileSync(
    path.join(root, files.server),
    server
);

fs.writeFileSync(
    path.join(root, files.app),
    app
);

fs.writeFileSync(
    path.join(root, files.focus),
    focus
);


console.log("Profile and Settings integrated.");

console.log("Backup saved at:", backupPath);

console.log("Restart frontend and backend.");