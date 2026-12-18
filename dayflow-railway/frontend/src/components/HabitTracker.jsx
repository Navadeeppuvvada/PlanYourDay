import { useEffect, useState } from "react";

import {
    Flame,
    Trophy,
    Plus,
    Trash2,
    Circle,
    CheckCircle2,
    Target,
    ChevronLeft,
    ChevronRight,
    CalendarDays
} from "lucide-react";

import {
    getHabits,
    createHabit,
    updateHabit,
    deleteHabit
} from "../services/habitApi";

import "./HabitTracker.css";


function HabitTracker() {

    const [habits, setHabits] = useState([]);

    const [name, setName] = useState("");

    const [today, setToday] = useState("");

    const [loading, setLoading] = useState(true);

    const [busy, setBusy] = useState(false);

    const [error, setError] = useState("");

    const [selectedHabit, setSelectedHabit] = useState(null);

    const [month, setMonth] = useState(
        () => new Date()
    );


    // ---------------- FETCH HABITS ----------------

    async function loadHabits() {

        try {

            setError("");

            const data = await getHabits();

            setHabits(data.habits);

            setToday(data.today);

            setSelectedHabit(previous => {

                const exists = data.habits.some(
                    habit => habit.id === previous
                );

                return exists
                    ? previous
                    : data.habits[0]?.id ?? null;

            });

        } catch (err) {

            setError(err.message);

        } finally {

            setLoading(false);

        }
    }


    useEffect(() => {

        loadHabits();

        const handleFocus = () => loadHabits();

        window.addEventListener("focus", handleFocus);

        return () => {

            window.removeEventListener(
                "focus",
                handleFocus
            );

        };

    }, []);


    // ---------------- API ACTION ----------------

    async function performAction(action) {

        if (busy) return;

        try {

            setBusy(true);

            setError("");

            await action();

            await loadHabits();

        } catch (err) {

            setError(err.message);

        } finally {

            setBusy(false);

        }
    }


    // ---------------- CREATE HABIT ----------------

    function handleCreate(event) {

        event.preventDefault();

        if (!name.trim()) return;

        performAction(async () => {

            const result = await createHabit(name.trim());

            setName("");

            setSelectedHabit(result.habitId);

            setMonth(new Date());

        });

    }


    // ---------------- TOGGLE HABIT ----------------

    function handleToggle(habit) {

        performAction(() =>
            updateHabit(
                habit.id,
                !habit.completedToday
            )
        );

    }


    // ---------------- DELETE HABIT ----------------

    function handleDelete(id) {

        const confirmed = window.confirm(
            "Delete this habit and its entire completion history?"
        );

        if (confirmed) {

            performAction(() => deleteHabit(id));

        }
    }


    // ---------------- STATISTICS ----------------

    const total = habits.length;

    const completed = habits.filter(
        habit => habit.completedToday
    ).length;

    const progress = total
        ? Math.round((completed / total) * 100)
        : 0;

    const bestStreak = habits.reduce(
        (best, habit) =>
            Math.max(best, habit.longestStreak),
        0
    );


    // ---------------- CALENDAR ----------------

    const activeHabit = habits.find(
        habit => habit.id === selectedHabit
    );

    const year = month.getFullYear();

    const monthIndex = month.getMonth();

    const firstDay = new Date(
        year,
        monthIndex,
        1
    ).getDay();

    const daysInMonth = new Date(
        year,
        monthIndex + 1,
        0
    ).getDate();

    const weekdays = [
        "Sun", "Mon", "Tue", "Wed",
        "Thu", "Fri", "Sat"
    ];


    function changeMonth(amount) {

        setMonth(
            new Date(year, monthIndex + amount, 1)
        );

    }


    function getDateString(day) {

        return `${year}-${String(
            monthIndex + 1
        ).padStart(2, "0")}-${String(
            day
        ).padStart(2, "0")}`;

    }


    const completedDates = new Set(
        activeHabit?.completedDates || []
    );


    const monthlyCompleted = Array.from(
        { length: daysInMonth },
        (_, index) => getDateString(index + 1)
    ).filter(date => completedDates.has(date)).length;


    // ---------------- UI ----------------

    return (

        <div className="page-content">


            {/* STATISTICS */}

            <section className="stats">

                <div className="card">

                    <Target
                        color="#9985ff"
                        size={26}
                    />

                    <h2>{total}</h2>

                    <p>Active Habits</p>

                </div>


                <div className="card">

                    <CheckCircle2
                        color="#34d399"
                        size={26}
                    />

                    <h2>{completed}</h2>

                    <p>Completed Today</p>

                </div>


                <div className="card">

                    <Flame
                        color="#f97316"
                        size={26}
                    />

                    <h2>{bestStreak}</h2>

                    <p>Best Streak</p>

                </div>


                <div className="card progress-card">

                    <div
                        className="ring"
                        style={{
                            background: `conic-gradient(
                                #10b981 ${progress}%,
                                var(--border) 0%
                            )`
                        }}
                    >

                        <div>{progress}%</div>

                    </div>

                    <p>Today's Progress</p>

                </div>

            </section>


            {/* CREATE HABIT */}

            <section className="task-panel">

                <div className="panel-heading">

                    <h2>My Habits</h2>

                    <span>
                        {completed} of {total} completed
                    </span>

                </div>


                <form
                    className="habit-form"
                    onSubmit={handleCreate}
                >

                    <input
                        type="text"
                        placeholder="Enter a new habit..."
                        value={name}
                        onChange={event =>
                            setName(event.target.value)
                        }
                        maxLength={100}
                        disabled={busy}
                        required
                    />

                    <button
                        className="add-button"
                        disabled={busy}
                    >

                        <Plus size={20} />

                        Add Habit

                    </button>

                </form>


                {error && (

                    <div className="error" role="alert">

                        {error}

                        <button onClick={loadHabits}>
                            Retry
                        </button>

                    </div>

                )}


                {loading ? (

                    <div className="empty">
                        Loading habits...
                    </div>

                ) : habits.length === 0 && !error ? (

                    <div className="empty">

                        <Target
                            size={48}
                            color="#8875ff"
                        />

                        <h3>Start your first habit</h3>

                        <p>
                            Choose something you want to practice daily.
                        </p>

                    </div>

                ) : (

                    habits.map(habit => (

                        <div
                            className={`habit-row ${
                                habit.completedToday
                                    ? "habit-completed"
                                    : ""
                            }`}
                            key={habit.id}
                        >

                            <button
                                className="habit-check"
                                disabled={busy}
                                onClick={() =>
                                    handleToggle(habit)
                                }
                                aria-label={`Toggle ${habit.name}`}
                                aria-pressed={habit.completedToday}
                            >

                                {habit.completedToday ? (

                                    <CheckCircle2
                                        size={26}
                                        color="#10b981"
                                    />

                                ) : (

                                    <Circle size={26} />

                                )}

                            </button>


                            <div className="habit-information">

                                <h3>{habit.name}</h3>

                                <div className="habit-details">

                                    <span>

                                        <Flame
                                            size={16}
                                            color="#f97316"
                                        />

                                        {habit.currentStreak} days

                                    </span>


                                    <span>

                                        <Trophy
                                            size={16}
                                            color="#eab308"
                                        />

                                        Best {habit.longestStreak}

                                    </span>


                                    <span>

                                        <CalendarDays size={15} />

                                        {habit.totalCompleted} total

                                    </span>

                                </div>

                            </div>


                            <button
                                className="habit-history-button"
                                onClick={() => {

                                    setSelectedHabit(habit.id);

                                    setMonth(new Date());

                                }}
                                aria-label={`Show history for ${habit.name}`}
                            >

                                <CalendarDays size={18} />

                                <span>History</span>

                            </button>


                            <button
                                className="delete"
                                onClick={() =>
                                    handleDelete(habit.id)
                                }
                                disabled={busy}
                                aria-label="Delete habit"
                            >

                                <Trash2 size={18} />

                            </button>

                        </div>

                    ))

                )}


                {total > 0 && total === completed && (

                    <div className="success-banner">

                        <Trophy size={34} />

                        <h3>Perfect day!</h3>

                        <p>
                            You've completed all your habits today.
                        </p>

                    </div>

                )}

            </section>


            {/* MONTHLY HEATMAP */}

            {activeHabit && (

                <section className="task-panel habit-calendar">

                    <div className="panel-heading">

                        <h2>Consistency Calendar</h2>

                        <select
                            className="filter-select"
                            value={selectedHabit}
                            aria-label="Select habit history"
                            onChange={event =>
                                setSelectedHabit(
                                    Number(event.target.value)
                                )
                            }
                        >

                            {habits.map(habit => (

                                <option
                                    key={habit.id}
                                    value={habit.id}
                                >

                                    {habit.name}

                                </option>

                            ))}

                        </select>

                    </div>


                    <div className="calendar-navigation">

                        <button
                            className="theme-button"
                            onClick={() => changeMonth(-1)}
                            aria-label="Previous month"
                        >
                            <ChevronLeft size={20} />
                        </button>


                        <h3>

                            {month.toLocaleDateString(
                                "en-IN",
                                {
                                    month: "long",
                                    year: "numeric"
                                }
                            )}

                        </h3>


                        <button
                            className="theme-button"
                            onClick={() => changeMonth(1)}
                            aria-label="Next month"
                        >
                            <ChevronRight size={20} />
                        </button>

                    </div>


                    <p className="monthly-summary">

                        {monthlyCompleted} days completed this month

                    </p>


                    <div className="habit-calendar-grid">

                        {weekdays.map(day => (

                            <div
                                className="weekday-label"
                                key={day}
                            >
                                {day}
                            </div>

                        ))}


                        {Array.from(
                            { length: firstDay },
                            (_, index) => (
                                <div key={`empty-${index}`} />
                            )
                        )}


                        {Array.from(
                            { length: daysInMonth },
                            (_, index) => {

                                const day = index + 1;

                                const date = getDateString(day);

                                const isCompleted =
                                    completedDates.has(date);

                                const isToday = date === today;

                                const unavailable =
                                    date > today ||
                                    date < activeHabit.started_on;

                                const missed =
                                    !unavailable &&
                                    !isCompleted &&
                                    date < today;

                                return (

                                    <div
                                        key={date}
                                        className={`habit-day
                                            ${isCompleted ? "day-completed" : ""}
                                            ${isToday ? "day-today" : ""}
                                            ${unavailable ? "day-unavailable" : ""}
                                            ${missed ? "day-missed" : ""}
                                        `}
                                        title={`${date} - ${
                                            isCompleted
                                                ? "Completed"
                                                : missed
                                                ? "Missed"
                                                : unavailable
                                                ? "Unavailable"
                                                : "Pending"
                                        }`}
                                    >

                                        {day}

                                    </div>

                                );

                            }
                        )}

                    </div>


                    <div className="calendar-legend">

                        <span>
                            <i className="legend-completed" />
                            Completed
                        </span>

                        <span>
                            <i className="legend-missed" />
                            Missed
                        </span>

                        <span>
                            <i className="legend-today" />
                            Today
                        </span>

                    </div>

                </section>

            )}

        </div>

    );
}

export default HabitTracker;