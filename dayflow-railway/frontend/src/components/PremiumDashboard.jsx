import { useMemo, useState } from "react";

import {
    ArrowRight,
    CalendarDays,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Circle,
    Clock3,
    ListTodo,
    Plus,
    Target,
    TrendingUp,
    Brain,
    Flame,
    AlertCircle,
    Sparkles
} from "lucide-react";

import { useNavigate } from "react-router-dom";

import "./PremiumDashboard.css";


function dateKey(date = new Date()) {

    return [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, "0"),
        String(date.getDate()).padStart(2, "0")
    ].join("-");

}


function taskDate(value) {

    if (!value) return "";

    return value.length === 10
        ? value
        : dateKey(new Date(value));

}


function formatDate(value) {

    return new Date(
        `${value}T00:00:00`
    ).toLocaleDateString("en-IN", {

        weekday: "long",

        day: "numeric",

        month: "long",

        year: "numeric"

    });

}


function PremiumDashboard({

    user,

    preferences,

    allTasks,

    selectedDate,

    setSelectedDate,

    openCreateModal,

    openEditModal,

    renderTasks,

    loading,

    error

}) {

    const navigate = useNavigate();

    const today = dateKey();

    const [hour] = useState(() => new Date().getHours());

    const firstName = user.name.trim().split(" ")[0];

    const greeting =
        hour < 12
            ? "Good morning"
            : hour < 17
            ? "Good afternoon"
            : "Good evening";


    const [month, setMonth] = useState(
        () => new Date(`${selectedDate}T00:00:00`)
    );

    const [filter, setFilter] = useState("all");


    // ---------------- TASK DATA ----------------

    const dailyTasks = useMemo(() => {

        return allTasks
            .filter(task =>
                taskDate(task.due_date) === selectedDate
            )
            .sort((a, b) =>
                (a.scheduled_time || "99:99:99")
                    .localeCompare(
                        b.scheduled_time || "99:99:99"
                    )
            );

    }, [allTasks, selectedDate]);


    const total = dailyTasks.length;

    const completed = dailyTasks.filter(
        task => task.status === "completed"
    ).length;

    const remaining = total - completed;

    const progress = total
        ? Math.round((completed / total) * 100)
        : 0;


    const filteredTasks = dailyTasks.filter(task => {

        if (filter === "completed") {

            return task.status === "completed";

        }

        if (filter === "remaining") {

            return task.status !== "completed";

        }

        return true;

    });


    const upcoming = allTasks
        .filter(task =>

            task.status !== "completed" &&

            task.due_date &&

            taskDate(task.due_date) >= today

        )
        .sort((a, b) => {

            const first =
                taskDate(a.due_date) +
                (a.scheduled_time || "99:99:99");

            const second =
                taskDate(b.due_date) +
                (b.scheduled_time || "99:99:99");

            return first.localeCompare(second);

        })
        .slice(0, 5);


    const overdue = allTasks.filter(task =>

        task.status !== "completed" &&

        task.due_date &&

        taskDate(task.due_date) < today

    );


    const goal = preferences?.daily_task_goal || 5;


    // ---------------- CALENDAR ----------------

    const year = month.getFullYear();

    const monthIndex = month.getMonth();

    const firstDay = new Date(year, monthIndex, 1);
    const offset = (firstDay.getDay() + 6) % 7;
    const days = new Date(year, monthIndex + 1, 0).getDate();
    const calendarDays = Array.from(
        { length: Math.ceil((offset + days) / 7) * 7 },
        (_, index) =>
            new Date(
                year,
                monthIndex,
                index - offset + 1
            )
    );


    const taskDates = new Set(

        allTasks
            .filter(task => task.due_date)
            .map(task => taskDate(task.due_date))

    );


    function changeMonth(amount) {

        setMonth(
            new Date(year, monthIndex + amount, 1)
        );

    }


    function chooseDate(date) {

        setSelectedDate(dateKey(date));

        setMonth(date);

        setFilter("all");

    }


    function shiftDate(amount) {
        const date = new Date(selectedDate + "T00:00:00");
        date.setDate(date.getDate() + amount);
        chooseDate(date);
    }

    function goToday() {

        chooseDate(new Date());

    }


    // ---------------- STATISTICS ----------------

    const statistics = [

        {
            label: "Total Tasks",
            value: total,
            icon: ListTodo,
            color: "#9178ff",
            filter: "all",
            description: "Scheduled tasks"
        },

        {
            label: "Completed",
            value: completed,
            icon: CheckCircle2,
            color: "#10b981",
            filter: "completed",
            description: "Successfully finished"
        },

        {
            label: "Remaining",
            value: remaining,
            icon: Clock3,
            color: "#f59e0b",
            filter: "remaining",
            description: "Still to complete"
        },

        {
            label: "Completion",
            value: `${progress}%`,
            icon: TrendingUp,
            color: "#38bdf8",
            filter: "all",
            description: "View productivity analytics"
        }

    ];


    // ---------------- SKELETON LOADING ----------------

    if (loading) {

        return (

            <div className="premium-dashboard">

                <div className="df-skeleton skeleton-banner" />

                <div className="df-stat-grid">

                    {[1, 2, 3, 4].map(item => (

                        <div
                            key={item}
                            className="df-skeleton skeleton-stat"
                        />

                    ))}

                </div>

                <div className="df-skeleton skeleton-panel" />

            </div>

        );

    }


    if (error && allTasks.length === 0) {

        return (

            <div className="premium-dashboard">

                <div className="df-panel">

                    <h2>Dashboard data unavailable</h2>

                    <p>
                        Restore the backend connection and use Retry.
                    </p>

                </div>

            </div>

        );

    }


    return (

        <div className="premium-dashboard">

            {/* WELCOME BANNER */}

            <section className="df-hero">

                <svg className="df-landscape" viewBox="0 0 640 180" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
                    <circle cx="365" cy="77" r="47" fill="#ffdfb9" />
                    <path fill="#e6c4ff" opacity=".42" d="M0 160L160 103 227 119 315 68 390 115 478 59 540 75 640 16V180H0Z"/>
                    <path fill="var(--hero-ring)" d="M0 165Q130 92 252 129T460 101T640 70V180H0Z"/>
                    <path fill="#171331" opacity=".38" d="M0 148Q139 104 265 151T518 129T640 104V180H0Z"/>
                    <path fill="#12152c" opacity=".44" d="M130 180Q230 146 382 162T640 120V180Z"/>
                    <path stroke="white" strokeWidth="1.8" fill="none" d="M260 46q6 -1 10 5q4 -6 10 -6m-44 16q5 0 8 4q3 -5 8 -5m30 -29q4 0 7 4q2 -4 7 -5"/>
                </svg>
                <div className="df-hero-content">

                    <div className="df-hero-badge">

                        <Sparkles size={15} />

                        {formatDate(selectedDate)}

                    </div>


                    <h1>

                        {greeting}, {firstName}!

                    </h1>


                    <p>

                        {total === 0
                            ? "A fresh start. Plan something meaningful."
                            : completed === total
                            ? "Everything is complete. Enjoy your progress!"
                            : `${remaining} of ${total} ${total === 1 ? "task" : "tasks"} left to finish.`}

                    </p>


                    <div className="df-hero-actions">

                        <button
                            className="df-primary-action"
                            onClick={() =>
                                openCreateModal(selectedDate)
                            }
                        >

                            <Plus size={18} />

                            Add Task

                        </button>


                        <button
                            className="df-secondary-action"
                            onClick={() => navigate("/focus")}
                        >

                            <Brain size={18} />

                            Start Focus

                        </button>

                    </div>

                </div>


                {/* PROGRESS RING */}

                <div className="df-hero-progress">

                    <div
                        className="df-large-ring"
                        style={{
                            background: `conic-gradient(
                                #ffffff ${progress}%,
                                #ffffff25 0%
                            )`
                        }}
                    >

                        <div className="df-large-ring-inner">

                            <strong>{progress}%</strong>

                            <span>Completed</span>

                        </div>

                    </div>

                    <p>
                        {completed} of {total} tasks
                    </p>

                </div>

            </section>


            {/* SELECTED DAY */}

            <div className="df-overview-title">
                <h2>{selectedDate === today ? "Today" : "Daily overview"}</h2>
                <div className="df-date-tools">
                    <button onClick={() => shiftDate(-1)} aria-label="Previous day"><ChevronLeft size={17} /></button>
                    <input type="date" aria-label="Select date" value={selectedDate}
                        onChange={e => e.target.value && chooseDate(new Date(e.target.value + "T00:00:00"))} />
                    <button onClick={() => shiftDate(1)} aria-label="Next day"><ChevronRight size={17} /></button>
                    {selectedDate !== today && <button onClick={goToday}>Today</button>}
                </div>
            </div>

            {/* STATISTICS CARDS */}

            <section className="df-stat-grid">

                {statistics.map(item => {

                    const Icon = item.icon;

                    return (

                        <button
                            className="df-stat-card"
                            key={item.label}
                            title={item.description}
                            aria-pressed={item.label === "Completion" ? undefined : item.filter === filter}
                            style={{
                                "--stat-color": item.color
                            }}
                            onClick={() =>
                                item.label === "Completion" ? navigate("/analytics") : setFilter(item.filter)
                            }
                        >

                            <div className="df-stat-icon"><Icon size={20} /></div>
                            <strong>{item.label}</strong>
                            <h3>{item.value}</h3>

                        </button>

                    );

                })}

            </section>


            {/* MAIN DASHBOARD GRID */}

            <div className="df-dashboard-grid">

                {/* LEFT SIDE */}

                <div className="df-left-column">

                    {/* OVERDUE ALERT */}

                    {overdue.length > 0 && (

                        <button
                            className="df-overdue"
                            onClick={() =>
                                chooseDate(
                                    new Date(
                                        taskDate(overdue[0].due_date)
                                        + "T00:00:00"
                                    )
                                )
                            }
                        >

                            <AlertCircle size={21} />

                            <span>

                                {overdue.length} overdue tasks.
                                Review an overdue day.

                            </span>

                            <ChevronRight size={18} />

                        </button>

                    )}


                    {/* TASK LIST */}

                    <section className="df-panel">

                        <div className="df-section-heading">

                            <div>

                                <h2>My Tasks</h2>

                                <p>
                                    {completed} completed out of {total}
                                </p>

                            </div>

                            <button
                                className="df-icon-button"
                                onClick={() =>
                                    openCreateModal(selectedDate)
                                }
                                aria-label="Add task"
                            >
                                <Plus size={21} />
                            </button>

                        </div>


                        <div className="df-task-tabs">

                            {[
                                ["all", "All"],
                                ["remaining", "Pending"],
                                ["completed", "Completed"]
                            ].map(([id, label]) => (

                                <button
                                    key={id}
                                    aria-pressed={filter === id}
                                    className={
                                        filter === id
                                            ? "df-tab-active"
                                            : ""
                                    }
                                    onClick={() => setFilter(id)}
                                >

                                    {label}

                                </button>

                            ))}

                        </div>


                        {filteredTasks.length === 0 && total > 0 ? (

                            <div className="empty">

                                <CheckCircle2 size={35} />

                                <p>
                                    No tasks match this filter.
                                </p>

                            </div>

                        ) : (

                            renderTasks(filteredTasks)

                        )}


                        <button
                            className="df-view-all"
                            onClick={() => navigate("/tasks")}
                        >

                            View all tasks

                            <ArrowRight size={17} />

                        </button>

                    </section>


                    {/* DAILY GOAL */}

                    <section className="df-panel">

                        <div className="df-section-heading">

                            <div>

                                <h2>Daily Task Goal</h2>

                                <p>
                                    Keep building your consistency.
                                </p>

                            </div>

                            <Target
                                size={25}
                                color="var(--accent)"
                            />

                        </div>


                        <div className="df-goal-info">

                            <strong>

                                {completed} / {goal} tasks

                            </strong>

                            <span>

                                {Math.round(
                                    completed / goal * 100
                                )}%

                            </span>

                        </div>


                        <div className="df-goal-track">

                            <div
                                style={{
                                    width: `${Math.min(
                                        100,
                                        completed / goal * 100
                                    )}%`
                                }}
                            />

                        </div>


                        <p className="df-goal-message">

                            {completed >= goal

                                ? "Daily target achieved. Great work!"

                                : `${goal - completed} more tasks to reach your goal.`}

                        </p>

                    </section>

                </div>


                {/* RIGHT SIDE */}

                <aside className="df-right-column">

                    {/* MONTHLY CALENDAR */}

                    <section className="df-panel">

                        <div className="df-calendar-header">

                            <h3>

                                {month.toLocaleDateString("en-IN", {

                                    month: "long",

                                    year: "numeric"

                                })}

                            </h3>


                            <div>

                                <button
                                    onClick={() => changeMonth(-1)}
                                    aria-label="Previous month"
                                >
                                    <ChevronLeft size={19} />
                                </button>


                                <button
                                    onClick={() => changeMonth(1)}
                                    aria-label="Next month"
                                >
                                    <ChevronRight size={19} />
                                </button>

                            </div>

                        </div>


                        <div className="df-calendar">

                            {[
                                "Mo", "Tu", "We", "Th",
                                "Fr", "Sa", "Su"
                            ].map(day => (

                                <span
                                    className="df-weekday"
                                    key={day}
                                >

                                    {day}

                                </span>

                            ))}


                            {calendarDays.map(date => {

                                const key = dateKey(date);

                                return (

                                    <button
                                        key={key}
                                        className={`df-calendar-day
                                            ${date.getMonth() !== monthIndex
                                                ? "df-other-month"
                                                : ""}
                                            ${key === today
                                                ? "df-today"
                                                : ""}
                                            ${key === selectedDate
                                                ? "df-selected"
                                                : ""}
                                        `}
                                        onClick={() => chooseDate(date)}
                                        aria-label={formatDate(key)}
                                        aria-pressed={key === selectedDate}
                                    >

                                        {date.getDate()}

                                        {taskDates.has(key) && <i />}

                                    </button>

                                );

                            })}

                        </div>

                    </section>


                    {/* QUICK ACTIONS */}

                    <section className="df-panel">

                        <div className="df-section-heading">

                            <h2>Quick Actions</h2>

                        </div>


                        <div className="df-quick-actions">

                            <button
                                onClick={() => navigate("/focus")}
                            >

                                <Brain size={23} />

                                Focus Room

                            </button>


                            <button
                                onClick={() => navigate("/habits")}
                            >

                                <Flame size={23} />

                                Habits

                            </button>


                            <button
                                onClick={() => navigate("/planner")}
                            >

                                <CalendarDays size={23} />

                                Planner

                            </button>


                            <button
                                onClick={() => navigate("/analytics")}
                            >

                                <TrendingUp size={23} />

                                Analytics

                            </button>

                        </div>

                    </section>


                    {/* UPCOMING DEADLINES */}

                    <section className="df-panel">

                        <div className="df-section-heading">

                            <h2>Upcoming Deadlines</h2>

                        </div>


                        {upcoming.length === 0 ? (

                            <p>No upcoming deadlines.</p>

                        ) : (

                            upcoming.map(task => (

                                <button
                                    key={task.id}
                                    className="df-deadline"
                                    onClick={() => openEditModal(task)}
                                >

                                    <Circle
                                        size={11}
                                        fill={
                                            task.priority === "high"
                                                ? "#ef4444"
                                                : task.priority === "medium"
                                                ? "#f59e0b"
                                                : "#10b981"
                                        }
                                        stroke="none"
                                    />

                                    <div>

                                        <h4>{task.title}</h4>

                                        <p>

                                            {taskDate(task.due_date) === today

                                                ? "Today"

                                                : new Date(
                                                    taskDate(task.due_date)
                                                    + "T00:00:00"
                                                ).toLocaleDateString(
                                                    "en-IN",
                                                    {
                                                        day: "numeric",
                                                        month: "short"
                                                    }
                                                )}

                                            {task.scheduled_time &&
                                                ` · ${task.scheduled_time.slice(0, 5)}`}

                                        </p>

                                    </div>

                                    <ChevronRight size={16} />

                                </button>

                            ))

                        )}

                    </section>

                </aside>

            </div>

        </div>

    );

}

export default PremiumDashboard;