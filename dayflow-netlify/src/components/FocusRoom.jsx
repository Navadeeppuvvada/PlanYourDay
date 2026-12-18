import {
    useEffect,
    useRef,
    useState
} from "react";

import {
    Play,
    Pause,
    RotateCcw,
    Maximize,
    Minimize,
    Brain,
    Coffee,
    Clock3,
    Target,
    Trophy,
    Settings2,
    RefreshCw
} from "lucide-react";

import {
    getFocusSessions,
    saveFocusSession
} from "../services/focusApi";

import "./FocusRoom.css";


const MODES = {

    focus: {
        label: "Focus",
        minutes: 25,
        color: "#9178ff",
        icon: Brain
    },

    short: {
        label: "Short Break",
        minutes: 5,
        color: "#10b981",
        icon: Coffee
    },

    long: {
        label: "Long Break",
        minutes: 15,
        color: "#38bdf8",
        icon: Coffee
    }

};









function readStorage(key, fallback) {

    try {

        const value = localStorage.getItem(key);

        return value ? JSON.parse(value) : fallback;

    } catch {

        return fallback;

    }

}


function initialTimer(mode = "focus", minutes = 25) {

    return {
        mode,
        minutes,
        remaining: minutes * 60000,
        end: null,
        taskId: "",
        sessionId: null
    };

}


function formatTimer(milliseconds) {

    const seconds = Math.ceil(milliseconds / 1000);

    const minutes = Math.floor(seconds / 60);

    const remainingSeconds = seconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(
        remainingSeconds
    ).padStart(2, "0")}`;

}


function formatDuration(minutes) {

    const hours = Math.floor(minutes / 60);

    const remaining = minutes % 60;

    return hours > 0
        ? `${hours}h ${remaining}m`
        : `${remaining}m`;

}


function FocusRoom({ tasks = [], userId, preferences }) {

    const durations = {

        focus: preferences?.focus_duration ?? 25,

        short: preferences?.short_break ?? 5,

        long: preferences?.long_break ?? 15

    };

            const TIMER_KEY = "dayflow-focus-timer-" + userId;

            const QUEUE_KEY = "dayflow-focus-queue-" + userId;

            const HISTORY_KEY = "dayflow-focus-history-" + userId;
        

    const [timer, setTimer] = useState(
        () => readStorage(TIMER_KEY, initialTimer())
    );

    const [now, setNow] = useState(Date.now);

    const [sessions, setSessions] = useState(
        () => readStorage(HISTORY_KEY, [])
    );

    const [queue, setQueue] = useState(
        () => readStorage(QUEUE_KEY, [])
    );

    const [customMinutes, setCustomMinutes] = useState(25);

    const [showSettings, setShowSettings] = useState(false);

    const [fullscreen, setFullscreen] = useState(false);

    const [message, setMessage] = useState("");

    const [offline, setOffline] = useState(false);

    const [syncing, setSyncing] = useState(false);

    const roomRef = useRef(null);

    const syncLock = useRef(false);


    // ---------------- TIMER INFORMATION ----------------

    const currentMode = MODES[timer.mode];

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

    }, [preferences]);

    const ModeIcon = currentMode.icon;

    const running = timer.end !== null;

    const remaining = running
        ? Math.max(0, timer.end - now)
        : timer.remaining;

    const totalTime = timer.minutes * 60000;

    const progress = Math.min(
        100,
        Math.max(
            0,
            ((totalTime - remaining) / totalTime) * 100
        )
    );


    // ---------------- SAVE TIMER STATE ----------------

    useEffect(() => {

        localStorage.setItem(
            TIMER_KEY,
            JSON.stringify(timer)
        );

    }, [timer]);


    // ---------------- COUNTDOWN ----------------

    useEffect(() => {

        if (!running) return;

        const interval = setInterval(() => {

            setNow(Date.now());

        }, 250);

        return () => clearInterval(interval);

    }, [running]);


    // ---------------- SYNCHRONIZE HISTORY ----------------

    async function syncSessions() {

        if (syncLock.current) return;

        syncLock.current = true;

        setSyncing(true);

        try {

            const pending = readStorage(QUEUE_KEY, []);

            for (const session of pending) {

                await saveFocusSession(session);

                const latestQueue = readStorage(
                    QUEUE_KEY,
                    []
                ).filter(item => item.id !== session.id);

                localStorage.setItem(
                    QUEUE_KEY,
                    JSON.stringify(latestQueue)
                );

                setQueue(latestQueue);

            }

            const data = await getFocusSessions();

            setSessions(data);

            localStorage.setItem(
                HISTORY_KEY,
                JSON.stringify(data)
            );

            setOffline(false);

        } catch (error) {

            console.error(error);

            setOffline(true);

        } finally {

            setSyncing(false);

            syncLock.current = false;

        }

    }


    useEffect(() => {

        syncSessions();

        function handleOnline() {

            syncSessions();

        }

        window.addEventListener("online", handleOnline);

        return () => {

            window.removeEventListener(
                "online",
                handleOnline
            );

        };

    }, []);


    // ---------------- SESSION COMPLETION ----------------

    useEffect(() => {

        if (!running || remaining > 0) return;

        if (timer.mode === "focus") {

            const session = {

                id: timer.sessionId,

                task_id: timer.taskId
                    ? Number(timer.taskId)
                    : null,

                task_title: tasks.find(
                    task => String(task.id) === timer.taskId
                )?.title || "Independent Focus",

                duration_minutes: timer.minutes,

                finished_ms: timer.end

            };

            const pending = readStorage(QUEUE_KEY, []);

            if (!pending.some(item => item.id === session.id)) {

                const updatedQueue = [...pending, session];

                localStorage.setItem(
                    QUEUE_KEY,
                    JSON.stringify(updatedQueue)
                );

                setQueue(updatedQueue);

            }

            setMessage(
                "Focus session completed! Time for a break."
            );

            syncSessions();

        } else {

            setMessage(
                "Break completed! Ready for another session?"
            );

        }

        setTimer(previous => ({
            ...previous,
            remaining: previous.minutes * 60000,
            end: null,
            sessionId: null
        }));

    }, [remaining, running, timer, tasks]);


    // ---------------- FULLSCREEN ----------------

    useEffect(() => {

        function handleFullscreen() {

            setFullscreen(
                document.fullscreenElement === roomRef.current
            );

        }

        document.addEventListener(
            "fullscreenchange",
            handleFullscreen
        );

        return () => {

            document.removeEventListener(
                "fullscreenchange",
                handleFullscreen
            );

        };

    }, []);


    async function toggleFullscreen() {

        try {

            if (document.fullscreenElement) {

                await document.exitFullscreen();

            } else {

                await roomRef.current.requestFullscreen();

            }

        } catch {

            setMessage(
                "Fullscreen is unavailable in this browser."
            );

        }

    }


    // ---------------- START AND PAUSE ----------------

    function toggleTimer() {

        const currentTime = Date.now();

        setNow(currentTime);

        setMessage("");

        if (running) {

            if (timer.end <= currentTime) return;

            setTimer(previous => ({
                ...previous,
                remaining: previous.end - currentTime,
                end: null
            }));

        } else {

            setTimer(previous => ({

                ...previous,

                end: currentTime + previous.remaining,

                sessionId:
                    previous.sessionId || crypto.randomUUID()

            }));

        }

    }


    // ---------------- RESET ----------------

    function resetTimer() {

        if (
            timer.sessionId &&
            !window.confirm("Discard the current session?")
        ) {
            return;
        }

        setMessage("");

        setTimer(previous => ({

            ...initialTimer(
                previous.mode,
                previous.minutes
            ),

            taskId: previous.taskId

        }));

    }


    // ---------------- CHANGE MODE ----------------

    function changeMode(mode) {

        if (
            timer.sessionId &&
            !window.confirm("Discard the current session?")
        ) {
            return;
        }

        setMessage("");

        setShowSettings(false);

        setTimer(previous => ({

            ...initialTimer(
                mode,
                durations[mode]
            ),

            taskId: previous.taskId

        }));

    }


    // ---------------- CUSTOM DURATION ----------------

    function applyCustomDuration() {

        const minutes = Number(customMinutes);

        if (
            !Number.isInteger(minutes) ||
            minutes < 1 ||
            minutes > 180
        ) {

            setMessage(
                "Enter a duration between 1 and 180 minutes."
            );

            return;

        }

        setTimer(previous => ({

            ...initialTimer(previous.mode, minutes),

            taskId: previous.taskId

        }));

        setMessage("");

        setShowSettings(false);

    }


    // ---------------- STATISTICS ----------------

    const allSessions = [
        ...new Map(
            [...sessions, ...queue].map(
                session => [session.id, session]
            )
        ).values()
    ].sort(
        (a, b) => b.finished_ms - a.finished_ms
    );


    const todaySessions = allSessions.filter(session => {

        return new Date(
            Number(session.finished_ms)
        ).toDateString() === new Date().toDateString();

    });


    const todayMinutes = todaySessions.reduce(
        (sum, session) =>
            sum + Number(session.duration_minutes),
        0
    );


    const totalMinutes = allSessions.reduce(
        (sum, session) =>
            sum + Number(session.duration_minutes),
        0
    );


    // ---------------- USER INTERFACE ----------------

    return (

        <div className="page-content">


            {/* STATISTICS */}

            <div className="focus-stats">

                <div className="card">

                    <Clock3 size={25} color="#9178ff" />

                    <h2>{formatDuration(todayMinutes)}</h2>

                    <p>Focused Today</p>

    {preferences && (

        <p className="focus-goal">

            Goal: {preferences.daily_focus_goal}m

        </p>

    )}

                </div>


                <div className="card">

                    <Target size={25} color="#10b981" />

                    <h2>{todaySessions.length}</h2>

                    <p>Today's Sessions</p>

                </div>


                <div className="card">

                    <Trophy size={25} color="#f59e0b" />

                    <h2>{formatDuration(totalMinutes)}</h2>

                    <p>Total Focus Time</p>

                </div>

            </div>


            {/* SYNC STATUS */}

            {(offline || queue.length > 0) && (

                <div className="focus-sync">

                    <span>

                        {queue.length > 0
                            ? `${queue.length} session(s) waiting to sync`
                            : "Session history is offline"}

                    </span>

                    <button
                        onClick={syncSessions}
                        disabled={syncing}
                    >

                        <RefreshCw size={16} />

                        {syncing ? "Syncing..." : "Retry"}

                    </button>

                </div>

            )}


            {/* TIMER ROOM */}

            <section
                ref={roomRef}
                className="focus-room"
                style={{
                    "--focus-color": currentMode.color
                }}
            >

                <div className="focus-toolbar">

                    <button
                        onClick={() => {
                            setCustomMinutes(timer.minutes);
                            setShowSettings(!showSettings);
                        }}
                        disabled={Boolean(timer.sessionId)}
                        aria-label="Timer settings"
                    >

                        <Settings2 size={22} />

                    </button>


                    <button
                        onClick={toggleFullscreen}
                        aria-label="Toggle fullscreen"
                    >

                        {fullscreen ? (
                            <Minimize size={22} />
                        ) : (
                            <Maximize size={22} />
                        )}

                    </button>

                </div>


                {/* TIMER MODES */}

                <div className="focus-modes">

                    {Object.entries(MODES).map(
                        ([key, mode]) => (

                            <button
                                key={key}
                                className={
                                    timer.mode === key
                                        ? "active-mode"
                                        : ""
                                }
                                onClick={() => changeMode(key)}
                            >

                                {mode.label}

                            </button>

                        )
                    )}

                </div>


                {/* CUSTOM SETTINGS */}

                {showSettings && !timer.sessionId && (

                    <div className="focus-settings">

                        <input
                            type="number"
                            min="1"
                            max="180"
                            value={customMinutes}
                            aria-label="Custom duration in minutes"
                            onChange={event =>
                                setCustomMinutes(event.target.value)
                            }
                        />

                        <span>Minutes</span>

                        <button
                            className="add-button"
                            onClick={applyCustomDuration}
                        >
                            Apply
                        </button>

                    </div>

                )}


                {/* CIRCULAR TIMER */}

                <div
                    className="focus-ring"
                    style={{
                        background: `conic-gradient(
                            ${currentMode.color} ${progress}%,
                            var(--border) 0%
                        )`
                    }}
                >

                    <div className="focus-ring-inner">

                        <ModeIcon
                            size={35}
                            color={currentMode.color}
                        />

                        <h2>
                            {formatTimer(remaining)}
                        </h2>

                        <p>

                            {running
                                ? currentMode.label
                                : timer.sessionId
                                ? "Paused"
                                : "Ready to start"}

                        </p>

                    </div>

                </div>


                {/* TASK SELECTION */}

                {timer.mode === "focus" && (

                    <select
                        className="focus-task-select"
                        value={timer.taskId}
                        disabled={Boolean(timer.sessionId)}
                        aria-label="Select a task"
                        onChange={event =>
                            setTimer(previous => ({
                                ...previous,
                                taskId: event.target.value
                            }))
                        }
                    >

                        <option value="">
                            Independent Focus
                        </option>

                        {tasks
                            .filter(
                                task =>
                                    task.status !== "completed" ||
                                    String(task.id) === timer.taskId
                            )
                            .map(task => (

                                <option
                                    key={task.id}
                                    value={task.id}
                                >
                                    {task.title}
                                </option>

                            ))}

                    </select>

                )}


                {/* TIMER CONTROLS */}

                <div className="focus-controls">

                    <button
                        className="focus-start"
                        onClick={toggleTimer}
                    >

                        {running ? (
                            <Pause size={22} />
                        ) : (
                            <Play size={22} />
                        )}

                        {running
                            ? "Pause"
                            : timer.sessionId
                            ? "Resume"
                            : "Start Focus"}

                    </button>


                    <button
                        className="focus-reset"
                        onClick={resetTimer}
                        aria-label="Reset timer"
                    >

                        <RotateCcw size={22} />

                    </button>

                </div>


                {message && (

                    <p
                        className="focus-message"
                        role="status"
                    >
                        {message}
                    </p>

                )}

            </section>


            {/* SESSION HISTORY */}

            <section className="task-panel focus-history">

                <div className="panel-heading">

                    <h2>Recent Sessions</h2>

                    <span>{allSessions.length} sessions</span>

                </div>


                {allSessions.length === 0 ? (

                    <div className="empty">

                        <Brain size={45} color="#9178ff" />

                        <h3>No sessions yet</h3>

                        <p>
                            Complete your first focus session.
                        </p>

                    </div>

                ) : (

                    allSessions.slice(0, 10).map(session => (

                        <div
                            className="session-row"
                            key={session.id}
                        >

                            <div className="session-icon">

                                <Brain size={21} />

                            </div>


                            <div className="session-info">

                                <h3>

                                    {session.task_title ||
                                        "Independent Focus"}

                                </h3>

                                <p>

                                    {new Date(
                                        Number(session.finished_ms)
                                    ).toLocaleString("en-IN", {
                                        day: "numeric",
                                        month: "short",
                                        hour: "numeric",
                                        minute: "2-digit"
                                    })}

                                </p>

                            </div>


                            <span className="session-duration">

                                {session.duration_minutes} min

                            </span>

                        </div>

                    ))

                )}

            </section>

        </div>

    );
}

export default FocusRoom;