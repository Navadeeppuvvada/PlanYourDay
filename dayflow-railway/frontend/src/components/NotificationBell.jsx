import {
    useEffect,
    useRef,
    useState
} from "react";

import {
    Bell,
    BellRing,
    BellOff,
    Clock3,
    CheckCheck,
    AlertCircle,
    RefreshCw,
    X
} from "lucide-react";

import {
    getNotifications,
    syncNotifications,
    markNotificationRead,
    markAllNotificationsRead
} from "../services/notificationApi";

import "./NotificationBell.css";


function NotificationBell({

    userId,

    tasks,

    onOpenTask

}) {

    const [open, setOpen] = useState(false);

    const [notifications, setNotifications] =
        useState([]);

    const [unread, setUnread] = useState(0);

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");

    const [filter, setFilter] = useState("all");

    const containerRef = useRef(null);

    const syncLock = useRef(false);

    const mounted = useRef(true);


    const storageKey =
        `dayflow-browser-alerts-${userId}`;


    const [enabled, setEnabled] = useState(

        () =>

            localStorage.getItem(storageKey) === "true" &&

            "Notification" in window &&

            Notification.permission === "granted"

    );


    // ---------------- FETCH NOTIFICATIONS ----------------

    async function loadNotifications() {

        const data = await getNotifications();

        if (!mounted.current) return;

        setNotifications(data.notifications);

        setUnread(Number(data.unread));

    }


    // ---------------- BROWSER ALERTS ----------------

    function sendBrowserAlert(items) {

        if (

            !("Notification" in window) ||

            Notification.permission !== "granted" ||

            localStorage.getItem(storageKey) !== "true" ||

            items.length === 0

        ) {

            return;

        }

        try {

            const first = items[0];

            const heading = items.length > 1

                ? `DayFlow · ${items.length} reminders`

                : first.kind === "overdue"

                ? "DayFlow · Task Overdue"

                : "DayFlow · Upcoming Task";


            const body = items.length > 1

                ? "Open DayFlow to review your deadlines."

                : first.title;


            const notification = new Notification(

                heading,

                {

                    body,

                    tag: `dayflow-${userId}-${first.id}`

                }

            );


            notification.onclick = () => {

                window.focus();

                if (mounted.current) {

                    setOpen(true);

                }

                notification.close();

            };

        } catch {

            setError(
                "Desktop alerts are unavailable in this browser."
            );

        }

    }


    // ---------------- SYNCHRONIZATION ----------------

    async function refreshNotifications() {

        if (syncLock.current) return;

        syncLock.current = true;

        try {

            setError("");

            const result = await syncNotifications();

            if (!mounted.current) return;

            sendBrowserAlert(result.newNotifications);

            await loadNotifications();

        } catch (err) {

            if (mounted.current) {

                setError(err.message);

            }

        } finally {

            syncLock.current = false;

            if (mounted.current) {

                setLoading(false);

            }

        }

    }


    // ---------------- AUTO REFRESH ----------------

    useEffect(() => {

        mounted.current = true;

        refreshNotifications();

        const interval = setInterval(

            refreshNotifications,

            60000

        );

        window.addEventListener(

            "focus",

            refreshNotifications

        );

        return () => {

            mounted.current = false;

            clearInterval(interval);

            window.removeEventListener(

                "focus",

                refreshNotifications

            );

        };

    }, [userId]);


    // Refresh after task changes

    useEffect(() => {

        const timeout = setTimeout(

            refreshNotifications,

            800

        );

        return () => clearTimeout(timeout);

    }, [tasks]);


    // ---------------- CLOSE DROPDOWN ----------------

    useEffect(() => {

        function handleOutsideClick(event) {

            if (

                containerRef.current &&

                !containerRef.current.contains(event.target)

            ) {

                setOpen(false);

            }

        }


        function handleEscape(event) {

            if (event.key === "Escape") {

                setOpen(false);

            }

        }


        document.addEventListener(
            "pointerdown",
            handleOutsideClick
        );

        document.addEventListener(
            "keydown",
            handleEscape
        );


        return () => {

            document.removeEventListener(
                "pointerdown",
                handleOutsideClick
            );

            document.removeEventListener(
                "keydown",
                handleEscape
            );

        };

    }, []);


    // ---------------- ENABLE ALERTS ----------------

    async function toggleBrowserAlerts() {

        setError("");

        if (enabled) {

            localStorage.removeItem(storageKey);

            setEnabled(false);

            return;

        }

        if (!("Notification" in window)) {

            setError(
                "This browser does not support desktop alerts."
            );

            return;

        }

        try {

            const permission =
                await Notification.requestPermission();

            if (permission === "granted") {

                localStorage.setItem(storageKey, "true");

                setEnabled(true);

            } else {

                setError(
                    "Allow notifications in your browser settings to enable alerts."
                );

            }

        } catch {

            setError(
                "Unable to enable browser notifications."
            );

        }

    }


    // ---------------- OPEN NOTIFICATION ----------------

    async function handleNotification(item) {

        try {

            if (!item.is_read) {

                await markNotificationRead(item.id);

                await loadNotifications();

            }

            const task = tasks.find(
                task => task.id === item.task_id
            );

            if (task) {

                setOpen(false);

                onOpenTask(task);

            } else {

                setError(
                    "This task is no longer available."
                );

            }

        } catch (err) {

            setError(err.message);

        }

    }


    // ---------------- MARK ALL AS READ ----------------

    async function handleReadAll() {

        try {

            setError("");

            await markAllNotificationsRead();

            await loadNotifications();

        } catch (err) {

            setError(err.message);

        }

    }


    const filteredNotifications = notifications.filter(

        item => filter === "all" || !item.is_read

    );


    // ---------------- UI ----------------

    return (

        <div
            className="notification-container"
            ref={containerRef}
        >

            <button
                className="theme-button notification-trigger"
                onClick={() => setOpen(previous => !previous)}
                aria-label={`${unread} unread notifications`}
                aria-expanded={open}
                title="Notifications"
            >

                <Bell size={21} />

                {unread > 0 && (

                    <span className="notification-badge">

                        {unread > 99 ? "99+" : unread}

                    </span>

                )}

            </button>


            {open && (

                <section className="notification-dropdown">

                    {/* HEADER */}

                    <div className="notification-header">

                        <div>

                            <h3>Notifications</h3>

                            <p>
                                {unread} unread reminders
                            </p>

                        </div>


                        <div className="notification-actions">

                            <button
                                onClick={refreshNotifications}
                                aria-label="Refresh notifications"
                            >

                                <RefreshCw size={17} />

                            </button>


                            <button
                                onClick={() => setOpen(false)}
                                aria-label="Close notifications"
                            >

                                <X size={20} />

                            </button>

                        </div>

                    </div>


                    {/* FILTER TABS */}

                    <div className="notification-filters">

                        <button
                            className={
                                filter === "all"
                                    ? "notification-active"
                                    : ""
                            }
                            onClick={() => setFilter("all")}
                        >

                            All

                        </button>


                        <button
                            className={
                                filter === "unread"
                                    ? "notification-active"
                                    : ""
                            }
                            onClick={() => setFilter("unread")}
                        >

                            Unread ({unread})

                        </button>


                        <button
                            className="notification-read-all"
                            onClick={handleReadAll}
                            disabled={!unread}
                        >

                            <CheckCheck size={17} />

                            Read all

                        </button>

                    </div>


                    {/* ERROR */}

                    {error && (

                        <div
                            className="notification-error"
                            role="alert"
                        >

                            {error}

                        </div>

                    )}


                    {/* NOTIFICATIONS */}

                    <div className="notification-list">

                        {loading ? (

                            <div className="notification-empty">

                                <RefreshCw size={28} />

                                <p>Loading reminders...</p>

                            </div>

                        ) : filteredNotifications.length === 0 ? (

                            <div className="notification-empty">

                                <BellOff size={37} />

                                <h4>You're all caught up!</h4>

                                <p>No reminders to display.</p>

                            </div>

                        ) : (

                            filteredNotifications.map(item => (

                                <button
                                    key={item.id}
                                    className={`notification-item ${
                                        !item.is_read
                                            ? "notification-unread"
                                            : ""
                                    }`}
                                    onClick={() =>
                                        handleNotification(item)
                                    }
                                >

                                    <div
                                        className={`notification-icon ${
                                            item.kind
                                        }`}
                                    >

                                        {item.kind === "overdue" ? (

                                            <AlertCircle size={21} />

                                        ) : (

                                            <Clock3 size={21} />

                                        )}

                                    </div>


                                    <div className="notification-info">

                                        <h4>

                                            {item.kind === "overdue"
                                                ? "Task Overdue"
                                                : "Upcoming Deadline"}

                                        </h4>


                                        <p>{item.title}</p>


                                        <small>

                                            Due {item.deadline} IST

                                        </small>

                                    </div>


                                    {!item.is_read && (

                                        <span className="notification-dot" />

                                    )}

                                </button>

                            ))

                        )}

                    </div>


                    {/* FOOTER */}

                    <div className="notification-footer">

                        <button
                            onClick={toggleBrowserAlerts}
                            aria-pressed={enabled}
                        >

                            {enabled ? (

                                <BellRing size={18} />

                            ) : (

                                <Bell size={18} />

                            )}

                            {enabled
                                ? "Disable desktop alerts"
                                : "Enable desktop alerts"}

                        </button>

                    </div>

                </section>

            )}

        </div>

    );

}

export default NotificationBell;