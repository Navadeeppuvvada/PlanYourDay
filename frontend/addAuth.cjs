const fs = require("node:fs");

const path = require("node:path");


const root = __dirname;

const changes = new Map();


function readFile(file) {

    return fs.readFileSync(
        path.join(root, file),
        "utf8"
    );

}


function replaceRequired(code, search, replacement) {

    const updated = code.replace(search, replacement);

    if (updated === code) {

        throw new Error(
            `Expected code not found: ${String(search)}`
        );

    }

    return updated;

}


let app = readFile("src/App.jsx");


if (app.includes("function AuthenticatedApp(")) {

    console.log("Authentication already integrated.");

    process.exit(0);

}


const required = [
    "src/components/AuthPage.jsx",
    "src/components/AuthPage.css",
    "src/services/authApi.js"
];


for (const file of required) {

    if (!fs.existsSync(path.join(root, file))) {

        throw new Error(`Missing file: ${file}`);

    }

}


// Add authentication imports

app = `
import AuthPage from "./components/AuthPage";

import {
    getCurrentUser,
    logoutUser
} from "./services/authApi";

import {
    LogOut as LogoutIcon
} from "lucide-react";

` + app;


// Pass authenticated user into workspace

app = replaceRequired(
    app,
    /function Workspace\(\s*\)\s*\{/,
    "function Workspace({ user, onLogout }) {"
);


// Personalize greeting

app = replaceRequired(
    app,
    /Navadeep!/g,
    '{user.name.split(" ")[0]}!'
);


// Personalize sidebar

app = replaceRequired(
    app,
    /<h4>\s*Navadeep\s*<\/h4>/,
    "<h4>{user.name}</h4>"
);


app = replaceRequired(
    app,
    /<div className="avatar">\s*N\s*<\/div>/,
    `<div className="avatar">
        {user.name.charAt(0).toUpperCase()}
    </div>`
);


// Add logout button

app = replaceRequired(
    app,
    '<div className="sidebar-footer">',
    `<div className="sidebar-footer">

        <button
            className="logout-button"
            onClick={onLogout}
            aria-label="Logout"
        >

            <LogoutIcon size={20} />

            <span className="sidebar-text">
                Logout
            </span>

        </button>`
);


// Connect user ID to focus room

if (app.includes("<FocusRoom")) {

    app = replaceRequired(
        app,
        /<FocusRoom\s+/,
        "<FocusRoom userId={user.id} "
    );

}


// Replace existing App wrapper

app = replaceRequired(
    app,
    /function App\(\)\s*\{[\s\S]*?export default App\s*;/,
    `
function AuthenticatedApp() {

    const [user, setUser] = useState(null);

    const [checking, setChecking] = useState(true);

    const [connectionError, setConnectionError] = useState("");

    async function checkSession() {

        setChecking(true);

        setConnectionError("");

        try {

            const data = await getCurrentUser();

            setUser(data.user);

        } catch (error) {

            setUser(null);

            if (error.status !== 401) {

                setConnectionError(
                    "Unable to connect to the DayFlow server."
                );

            }

        } finally {

            setChecking(false);

        }

    }


    useEffect(() => {

        checkSession();

        function expireSession() {

            setUser(null);

        }

        window.addEventListener(
            "dayflow-session-expired",
            expireSession
        );

        return () => {

            window.removeEventListener(
                "dayflow-session-expired",
                expireSession
            );

        };

    }, []);


    async function handleLogout() {

        try {

            await logoutUser();

            setUser(null);

            window.location.hash = "/";

        } catch (error) {

            if (error.status === 401) {

                setUser(null);

            } else {

                window.alert(
                    "Logout failed. Please check your connection."
                );

            }

        }

    }


    if (checking) {

        return (
            <div className="auth-loading">
                Loading DayFlow...
            </div>
        );

    }


    if (connectionError) {

        return (

            <div className="auth-loading">

                <div>

                    <p>{connectionError}</p>

                    <button
                        className="auth-submit"
                        onClick={checkSession}
                    >
                        Retry
                    </button>

                </div>

            </div>

        );

    }


    if (!user) {

        return (

            <AuthPage
                onSuccess={account => {

                    window.location.hash = "/";

                    setUser(account);

                }}
            />

        );

    }


    return (

        <HashRouter>

            <Workspace
                key={user.id}
                user={user}
                onLogout={handleLogout}
            />

        </HashRouter>

    );

}


export default AuthenticatedApp;
`
);


changes.set("src/App.jsx", app);


// Update API services

const serviceFiles = [
    "src/services/api.js",
    "src/services/habitApi.js",
    "src/services/focusApi.js"
];


for (const file of serviceFiles) {

    let code = readFile(file);

    code = replaceRequired(
        code,
        /\bfetch\s*\(/g,
        "authenticatedFetch("
    );

    code = `
import { authenticatedFetch } from "./authenticatedFetch";

` + code;

    changes.set(file, code);

}


// Separate Focus Room local storage by user

const focusFile = "src/components/FocusRoom.jsx";

if (fs.existsSync(path.join(root, focusFile))) {

    let focus = readFile(focusFile);

    focus = replaceRequired(
        focus,
        /const TIMER_KEY\s*=\s*"dayflow-focus-timer";/,
        ""
    );

    focus = replaceRequired(
        focus,
        /const QUEUE_KEY\s*=\s*"dayflow-focus-queue";/,
        ""
    );

    focus = replaceRequired(
        focus,
        /const HISTORY_KEY\s*=\s*"dayflow-focus-history";/,
        ""
    );

    focus = replaceRequired(
        focus,
        /function FocusRoom\(\{\s*tasks\s*=\s*\[\]\s*\}\)\s*\{/,
        `function FocusRoom({ tasks = [], userId }) {

            const TIMER_KEY = "dayflow-focus-timer-" + userId;

            const QUEUE_KEY = "dayflow-focus-queue-" + userId;

            const HISTORY_KEY = "dayflow-focus-history-" + userId;
        `
    );

    changes.set(focusFile, focus);

}


// Create backups before writing changes

const backupFolder = path.join(
    root,
    "backup-before-auth-" + Date.now()
);

for (const file of changes.keys()) {

    const target = path.join(backupFolder, file);

    fs.mkdirSync(path.dirname(target), {
        recursive: true
    });

    fs.copyFileSync(
        path.join(root, file),
        target
    );

}


// Apply changes

for (const [file, code] of changes) {

    fs.writeFileSync(
        path.join(root, file),
        code,
        "utf8"
    );

}


console.log("Authentication integration completed.");

console.log("Backup directory:", backupFolder);