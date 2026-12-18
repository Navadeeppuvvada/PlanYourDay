
import NotificationBell from "./components/NotificationBell";

import Settings from "./components/Settings";

import {
    getSettings
} from "./services/settingsApi";

import AuthPage from "./components/AuthPage";

import {
    getCurrentUser,
    logoutUser
} from "./services/authApi";

import {
    LogOut as LogoutIcon
} from "lucide-react";

import { lazy, Suspense } from "react";

import FocusRoom from "./components/FocusRoom";

import { useEffect, useState } from "react";

import {
    HashRouter,
    Routes,
    Route,
    NavLink,
    Navigate,
    useLocation
} from "react-router-dom";

import {
    CalendarDays,
    PanelLeftClose,
    PanelLeftOpen,
    Menu,
    X,
    Sun,
    Moon,
    Layers,
    Plus,
    Pencil,
    Trash2,
    Circle,
    CheckCircle2,
    Clock3,
    ChevronLeft,
    ChevronRight,
    Search
} from "lucide-react";

import {
    getTasks,
    createTask,
    updateTask,
    updateTaskStatus,
    deleteTask
} from "./services/api";

import TaskModal from "./components/TaskModal";
import KanbanBoard from "./components/KanbanBoard";

import "./App.css";
import "./Workspace.css";
import PremiumDashboard from "./components/PremiumDashboard";
import HabitTracker from "./components/HabitTracker";
import WorkspaceTools from "./components/WorkspaceTools";
import { navigation } from "./navigation";
import "./Planner.css";

const Analytics = lazy(() => import("./components/Analytics"));

// ---------------- DATE UTILITIES ----------------

function localDate(date = new Date()) {

    const year = date.getFullYear();

    const month = String(
        date.getMonth() + 1
    ).padStart(2, "0");

    const day = String(
        date.getDate()
    ).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function formatTaskDate(value) {

    if (!value) return "";

    return value.length === 10
        ? value
        : localDate(new Date(value));
}

function formatTime(time) {

    if (!time) return "";

    const [hours, minutes] = time.split(":");

    const hour = Number(hours);

    return `${hour % 12 || 12}:${minutes} ${
        hour >= 12 ? "PM" : "AM"
    }`;
}

function addDays(date, amount) {

    const result = new Date(`${date}T00:00:00`);

    result.setDate(result.getDate() + amount);

    return localDate(result);
}

function displayDate(value) {

    return new Date(
        `${value}T00:00:00`
    ).toLocaleDateString("en-IN", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
    });
}

// ---------------- MAIN WORKSPACE ----------------

function Workspace({ user: account, onLogout }) {

    const [theme, setTheme] = useState("dark");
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

    }

    const location = useLocation();

    const [allTasks, setTasks] = useState([]);

    const [selectedDate, setSelectedDate] = useState(
        () => localDate()
    );

    const [editingTask, setEditingTask] = useState(null);

    const [loading, setLoading] = useState(true);

    const [busy, setBusy] = useState(false);

    const [error, setError] = useState("");

    const [search, setSearch] = useState("");

    const [filter, setFilter] = useState("all");

    const [mobileOpen, setMobileOpen] = useState(false);

    const [collapsed, setCollapsed] = useState(
        () => localStorage.getItem("dayflow-sidebar") === "true"
    );

    // ---------------- GREETING ----------------

    const today = localDate();

    // ---------------- FETCH TASKS ----------------

    async function loadTasks() {

        try {

            setError("");

            const data = await getTasks();

            setTasks(data);

        } catch (err) {

            console.error(err);

            setError(
                "Unable to load tasks. Check your backend connection."
            );

        } finally {

            setLoading(false);

        }
    }

    useEffect(() => {

        loadTasks();

    }, []);

    useEffect(() => {

        localStorage.setItem(
            "dayflow-sidebar",
            String(collapsed)
        );

    }, [collapsed]);

    useEffect(() => {

        setMobileOpen(false);

        window.scrollTo(0, 0);

    }, [location.pathname]);

    useEffect(() => {

        function handleEscape(event) {

            if (event.key === "Escape") {

                setMobileOpen(false);

                if (!busy) {
                    setEditingTask(null);
                }

            }
        }

        window.addEventListener("keydown", handleEscape);

        return () => {

            window.removeEventListener(
                "keydown",
                handleEscape
            );

        };

    }, [busy]);

    // ---------------- COMMON API ACTION ----------------

    async function performAction(action) {

        if (busy) return;

        try {

            setBusy(true);

            setError("");

            await action();

            await loadTasks();

        } catch (err) {

            console.error(err);

            setError(
                err.message || "Unable to complete this action."
            );

        } finally {

            setBusy(false);

        }
    }

    // ---------------- CREATE TASK ----------------

    function openCreateModal(date = selectedDate) {

        setError("");

        setEditingTask({
            title: "",
            description: "",
            category: "",
            priority: "medium",
            due_date: date,
            scheduled_time: ""
        });
    }

    // ---------------- EDIT TASK ----------------

    function openEditModal(task) {

        setError("");

        setEditingTask({
            ...task,
            due_date: formatTaskDate(task.due_date)
        });
    }

    // ---------------- CLOSE MODAL ----------------

    function closeModal() {

        if (busy) return;

        setEditingTask(null);

        setError("");
    }

    // ---------------- SAVE TASK ----------------

    function handleSaveTask(data) {

        performAction(async () => {

            if (editingTask.id) {

                await updateTask(editingTask.id, data);

            } else {

                await createTask(data);

            }

            setSelectedDate(data.due_date || today);

            setEditingTask(null);

        });
    }

    // ---------------- UPDATE TASK STATUS ----------------

    async function handleStatusChange(id, status) {

        if (busy || loading) return;

        const previousTasks = allTasks;

        try {

            setBusy(true);

            setError("");

            // Update the interface immediately
            setTasks(previous =>
                previous.map(task =>
                    task.id === id
                        ? { ...task, status }
                        : task
                )
            );

            // Save the new status in MySQL
            await updateTaskStatus(id, status);

        } catch (err) {

            // Restore previous state if the API fails
            setTasks(previousTasks);

            setError(
                err.message || "Unable to update task status."
            );

        } finally {

            setBusy(false);

        }
    }

    // ---------------- TOGGLE COMPLETION ----------------

    function toggleTask(task) {

        const newStatus =
            task.status === "completed"
                ? "pending"
                : "completed";

        handleStatusChange(task.id, newStatus);
    }

    // ---------------- DELETE TASK ----------------

    function removeTask(id) {

        if (window.confirm("Delete this task?")) {

            performAction(() => deleteTask(id));

        }
    }

    // ---------------- FILTER DAILY TASKS ----------------

    const dailyTasks = allTasks
        .filter(task =>
            formatTaskDate(task.due_date) === selectedDate
        )
        .sort((a, b) =>
            (a.scheduled_time || "99:99:99")
                .localeCompare(
                    b.scheduled_time || "99:99:99"
                )
        );

    // ---------------- SEARCH AND FILTER ----------------

    const filteredTasks = allTasks.filter(task => {

        const text = [
            task.title,
            task.description,
            task.category
        ]
            .join(" ")
            .toLowerCase();

        const matchesSearch = text.includes(
            search.trim().toLowerCase()
        );

        const matchesFilter =
            filter === "all" ||
            task.status === filter ||
            (
                filter === "high" &&
                task.priority === "high"
            );

        return matchesSearch && matchesFilter;

    });

    // ---------------- TASK STATISTICS ----------------

    const remainingTasks = allTasks.filter(
        task => task.status !== "completed"
    ).length;

    // ---------------- WEEKLY PLANNER ----------------

    const currentDay = new Date(
        `${selectedDate}T00:00:00`
    ).getDay();

    const mondayOffset = (currentDay + 6) % 7;

    const weekStart = addDays(
        selectedDate,
        -mondayOffset
    );

    const weekDates = Array.from(
        { length: 7 },
        (_, index) => addDays(weekStart, index)
    );

    // ---------------- TASK LIST ----------------

    function renderTasks(tasks, showDate = false) {

        if (loading) {

            return (
                <div className="empty">
                    <Clock3 size={40} />
                    <h3>Loading tasks...</h3>
                </div>
            );
        }

        if (tasks.length === 0 && !error) {

            return (
                <div className="empty">

                    <CheckCircle2
                        size={46}
                        color="#8875ff"
                    />

                    <h3>
                        {showDate
                            ? "No matching tasks"
                            : "Your schedule is clear!"}
                    </h3>

                    <p>
                        {showDate
                            ? "Try another search or filter."
                            : "Add a task to start planning."}
                    </p>

                </div>
            );
        }

        return tasks.map(task => (

            <div className="task" key={task.id}>

                <button
                    className="check"
                    onClick={() => toggleTask(task)}
                    disabled={busy}
                    aria-pressed={task.status === "completed"}
                    aria-label={"Toggle completion of " + task.title}
                >

                    {task.status === "completed" ? (

                        <CheckCircle2
                            size={23}
                            color="#34d399"
                        />

                    ) : task.status === "in_progress" ? (

                        <Clock3
                            size={23}
                            color="#f59e0b"
                        />

                    ) : (

                        <Circle size={23} />

                    )}

                </button>

                <div className="task-info">

                    <h3
                        className={
                            task.status === "completed"
                                ? "done"
                                : ""
                        }
                    >

                        {task.title}

                    </h3>

                    {task.description && (

                        <p className="task-description">
                            {task.description}
                        </p>

                    )}

                    <div className="task-meta">

                        <span className="category-label">
                            {task.category || "General"}
                        </span>

                        {task.scheduled_time && (

                            <span>

                                <Clock3 size={13} />

                                {formatTime(task.scheduled_time)}

                            </span>

                        )}

                        {showDate && task.due_date && (

                            <span>

                                <CalendarDays size={13} />

                                {formatTaskDate(task.due_date)}

                            </span>

                        )}

                        {task.status === "in_progress" && (

                            <span className="priority medium">
                                In Progress
                            </span>

                        )}

                    </div>

                </div>

                <span
                    className={`priority ${task.priority}`}
                >
                    {task.priority}
                </span>

                <button
                    className="edit-button"
                    onClick={() => openEditModal(task)}
                    disabled={busy}
                    aria-label="Edit task"
                >
                    <Pencil size={18} />
                </button>

                <button
                    className="delete"
                    onClick={() => removeTask(task.id)}
                    disabled={busy}
                    aria-label="Delete task"
                >
                    <Trash2 size={18} />
                </button>

            </div>

        ));
    }

    function createForPage() {
        openCreateModal(["/", "/planner"].includes(location.pathname) ? selectedDate : today);
    }

    function renderAllTasks() {

        return (

            <div className="page-content">

                <section className="task-panel">

                    <div className="filter-bar">

                        <div className="search-box">

                            <Search size={19} />

                            <input
                                type="text"
                                placeholder="Search tasks or categories..."
                                value={search}
                                onChange={event =>
                                    setSearch(event.target.value)
                                }
                            />

                        </div>

                        <select
                            className="filter-select"
                            value={filter}
                            aria-label="Filter tasks"
                            onChange={event =>
                                setFilter(event.target.value)
                            }
                        >

                            <option value="all">All Tasks</option>

                            <option value="pending">Pending</option>

                            <option value="in_progress">
                                In Progress
                            </option>

                            <option value="completed">
                                Completed
                            </option>

                            <option value="high">
                                High Priority
                            </option>

                        </select>

                    </div>

                    <div className="panel-heading">

                        <h2>Task List</h2>

                        <span>
                            {filteredTasks.length} tasks
                        </span>

                    </div>

                    {renderTasks(filteredTasks, true)}

                </section>

            </div>

        );
    }

    // ---------------- DAILY PLANNER ----------------

    function renderPlanner() {

        return (

            <div className="page-content">

                <section className="task-panel">

                    <div className="panel-heading">

                        <button
                            className="theme-button"
                            onClick={() =>
                                setSelectedDate(
                                    addDays(selectedDate, -7)
                                )
                            }
                            aria-label="Previous week"
                        >
                            <ChevronLeft size={20} />
                        </button>

                        <h2>

                            {new Date(
                                `${selectedDate}T00:00:00`
                            ).toLocaleDateString("en-IN", {
                                month: "long",
                                year: "numeric"
                            })}

                        </h2>

                        <button
                            className="theme-button"
                            onClick={() =>
                                setSelectedDate(
                                    addDays(selectedDate, 7)
                                )
                            }
                            aria-label="Next week"
                        >
                            <ChevronRight size={20} />
                        </button>

                    </div>

                    <div className="week-grid">

                        {weekDates.map(date => {

                            const day = new Date(
                                `${date}T00:00:00`
                            );

                            const count = allTasks.filter(
                                task =>
                                    formatTaskDate(task.due_date) === date
                            ).length;

                            return (

                                <button
                                    key={date}
                                    className={`week-day ${
                                        selectedDate === date
                                            ? "selected-day"
                                            : ""
                                    } ${
                                        date === today
                                            ? "current-day"
                                            : ""
                                    }`}
                                    onClick={() =>
                                        setSelectedDate(date)
                                    }
                                    aria-pressed={selectedDate === date}
                                >

                                    <span>

                                        {day.toLocaleDateString(
                                            "en-IN",
                                            { weekday: "short" }
                                        )}

                                    </span>

                                    <strong>
                                        {day.getDate()}
                                    </strong>

                                    <small>
                                        {count}
                                    </small>

                                </button>

                            );

                        })}

                    </div>

                    <div className="panel-heading">

                        <h2>
                            {displayDate(selectedDate)}
                        </h2>

                        <button
                            className="today-button"
                            onClick={() => setSelectedDate(today)}
                        >
                            Today
                        </button>

                    </div>

                    {renderTasks(dailyTasks)}

                </section>

            </div>

        );
    }

    // ---------------- APPLICATION LAYOUT ----------------

    return (

        <div
            className={`app workspace ${theme} ${
                collapsed ? "compact" : ""
            }`}
        >

            {mobileOpen && (

                <div
                    className="sidebar-overlay"
                    onClick={() => setMobileOpen(false)}
                />

            )}

            {/* SIDEBAR */}

            <aside
                className={`sidebar ${
                    mobileOpen ? "sidebar-open" : ""
                }`}
            >

                <div className="sidebar-header">

                    <div className="brand">

                        <Layers size={29} />

                        <div className="sidebar-text">
                            DayFlow<span>.</span>
                        </div>

                    </div>

                    <button
                        className="mobile-close"
                        onClick={() => setMobileOpen(false)}
                        aria-label="Close sidebar"
                    >
                        <X size={23} />
                    </button>

                </div>

                <div className="sidebar-section">

                    <p className="sidebar-label sidebar-text">
                        WORKSPACE
                    </p>

                    <nav className="sidebar-nav">

                        {navigation.map(item => {

                            const Icon = item.icon;

                            return (

                                <NavLink
                                    key={item.path}
                                    to={item.path}
                                    end={item.path === "/"}
                                    title={item.name}
                                    aria-label={item.name}
                                    onClick={() =>
                                        setMobileOpen(false)
                                    }
                                    className={({ isActive }) =>
                                        `nav-item ${
                                            isActive ? "active" : ""
                                        }`
                                    }
                                >

                                    <Icon size={21} />

                                    <span className="sidebar-text">

                                        {item.name}

                                    </span>

                                    {item.path === "/tasks" && (

                                        <span className="task-count sidebar-text">

                                            {remainingTasks}

                                        </span>

                                    )}

                                </NavLink>

                            );

                        })}

                    </nav>

                </div>

                {/* SIDEBAR FOOTER */}

                <div className="sidebar-footer">

        <button
            className="logout-button"
            onClick={onLogout}
            aria-label="Logout"
        >

            <LogoutIcon size={20} />

            <span className="sidebar-text">
                Logout
            </span>

        </button>

                    <button
                        className="collapse-button"
                        onClick={() =>
                            setCollapsed(previous => !previous)
                        }
                        aria-label="Toggle sidebar"
                    >

                        {collapsed ? (
                            <PanelLeftOpen size={21} />
                        ) : (
                            <PanelLeftClose size={21} />
                        )}

                        <span className="sidebar-text">
                            Collapse sidebar
                        </span>

                    </button>

                    <div className="profile">

                        <div className="avatar">
        {prefs?.avatar && prefs.avatar !== "initials"
        ? prefs.avatar
        : user.name.charAt(0).toUpperCase()}
    </div>

                        <div className="sidebar-text">

                            <h4>{user.name}</h4>

                            <p>Personal Workspace</p>

                        </div>

                    </div>

                </div>

            </aside>

            {/* MAIN CONTENT */}

            <main className="container">

                <header className="topbar">

                    <div className="topbar-left">

                        <button
                            className="mobile-menu"
                            onClick={() => setMobileOpen(true)}
                            aria-label="Open sidebar"
                        >
                            <Menu size={25} />
                        </button>

                        <h1>
                              {navigation.find(
                                item => item.path === location.pathname
                            )?.name || "Dashboard"}
                          </h1>

                    </div>

                    <div className="topbar-actions">
                        <WorkspaceTools onCreate={createForPage} />

        <NotificationBell
            key={user.id}
            userId={user.id}
            tasks={allTasks}
            onOpenTask={openEditModal}
        />

                        <button
                            className="theme-button"
                            onClick={() =>
                                setTheme(previous =>
                                    previous === "dark"
                                        ? "light"
                                        : "dark"
                                )
                            }
                            aria-label="Toggle theme"
                        >

                            {theme === "dark" ? (
                                <Sun size={21} />
                            ) : (
                                <Moon size={21} />
                            )}

                        </button>

                        <button
                            className="add-button"
                            disabled={busy || loading}
                            aria-label="Create new task"
                            onClick={createForPage}
                        >

                            <Plus size={20} />

                            <span>New Task</span>

                        </button>

                    </div>

                </header>

                {/* ERROR MESSAGE */}

                {error && !editingTask && (

                    <div className="error" role="alert">

                        <span>{error}</span>

                        <button onClick={loadTasks}>
                            Retry
                        </button>

                    </div>

                )}

                {/* PAGE ROUTING */}

                <Routes>
                    <Route path="/habits" element={<HabitTracker />} />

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
        />

        <Route
            path="/analytics"
            element={<Suspense fallback={<div role="status">Loading analytics…</div>}><Analytics /></Suspense>}
        />

        <Route
            path="/focus"
            element={
                <FocusRoom preferences={prefs} userId={user.id} tasks={allTasks} />
            }
        />

                    <Route
                        path="/"
                        element={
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
                        }
                    />

                    <Route
                        path="/tasks"
                        element={renderAllTasks()}
                    />

                    <Route
                        path="/planner"
                        element={renderPlanner()}
                    />

                    <Route
                        path="/kanban"
                        element={
                            <KanbanBoard
                                tasks={allTasks}
                                onStatusChange={handleStatusChange}
                                onEdit={openEditModal}
                                onDelete={removeTask}
                                onCreate={() => openCreateModal(today)}
                                busy={busy}
                                loading={loading}
                            />
                        }
                    />

                    <Route
                        path="*"
                        element={<Navigate to="/" replace />}
                    />

                </Routes>

            </main>

            {/* TASK MODAL */}

            {editingTask && (

                <TaskModal
                    task={editingTask}
                    onClose={closeModal}
                    onSave={handleSaveTask}
                    busy={busy}
                    error={error}
                />

            )}

        </div>

    );
}

// ---------------- ROUTER ----------------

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
