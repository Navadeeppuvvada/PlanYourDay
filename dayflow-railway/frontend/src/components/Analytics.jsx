import {
    useEffect,
    useMemo,
    useState
} from "react";

import {
    BarChart,
    Bar,
    AreaChart,
    Area,
    PieChart,
    Pie,
    Cell,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    Legend
} from "recharts";

import {
    CheckCircle2,
    Clock3,
    Target,
    TrendingUp,
    RefreshCw,
    Brain,
    ChartPie,
    CalendarDays,
    Lightbulb
} from "lucide-react";

import { getTasks } from "../services/api";

import { getHabits } from "../services/habitApi";

import {
    getFocusSessions
} from "../services/focusApi";

import { summarize } from "../services/analytics";

import "./Analytics.css";


// ---------------- CHART COLORS ----------------

const COLORS = [
    "#9178ff",
    "#10b981",
    "#38bdf8",
    "#f59e0b",
    "#f472b6",
    "#a78bfa",
    "#fb7185",
    "#2dd4bf"
];


// ---------------- FORMAT DURATION ----------------

function formatDuration(minutes) {

    const hours = Math.floor(minutes / 60);

    const remaining = minutes % 60;

    return hours > 0
        ? `${hours}h ${remaining}m`
        : `${remaining}m`;

}


// ---------------- CUSTOM TOOLTIP ----------------

function ChartTooltip({ active, payload, label }) {

    if (!active || !payload?.length) {
        return null;
    }

    return (

        <div className="analytics-tooltip">

            <h4>{label}</h4>

            {payload.map((item, index) => (

                <p key={index}>

                    <span
                        style={{
                            background: item.color || "#9178ff"
                        }}
                    />

                    {item.name}: {item.value}

                </p>

            ))}

        </div>

    );
}


// ---------------- EMPTY CHART ----------------

function EmptyChart({ message }) {

    return (

        <div className="analytics-empty">

            <TrendingUp size={38} />

            <p>{message}</p>

        </div>

    );
}


// ---------------- ANALYTICS ----------------

function Analytics() {

    const [tasks, setTasks] = useState([]);

    const [habits, setHabits] = useState([]);

    const [sessions, setSessions] = useState([]);

    const [range, setRange] = useState(7);

    const [loading, setLoading] = useState(true);

    const [errors, setErrors] = useState([]);

    const [updatedAt, setUpdatedAt] = useState(
        () => new Date()
    );


    // ---------------- FETCH DATA ----------------

    async function loadAnalytics() {

        setLoading(true);

        const results = await Promise.allSettled([

            getTasks(),

            getHabits(),

            getFocusSessions()

        ]);

        const failed = [];


        if (results[0].status === "fulfilled") {

            setTasks(results[0].value);

        } else {

            failed.push("Tasks");

            setTasks([]);

        }


        if (results[1].status === "fulfilled") {

            setHabits(results[1].value.habits);

        } else {

            failed.push("Habits");

            setHabits([]);

        }


        if (results[2].status === "fulfilled") {

            setSessions(results[2].value);

        } else {

            failed.push("Focus");

            setSessions([]);

        }


        setErrors(failed);

        setUpdatedAt(new Date());

        setLoading(false);

    }


    useEffect(() => {

        loadAnalytics();

    }, []);


    // ---------------- CALCULATE DATA ----------------

    const summary = useMemo(() => {

        return summarize(
            tasks,
            habits,
            sessions,
            range,
            updatedAt
        );

    }, [
        tasks,
        habits,
        sessions,
        range,
        updatedAt
    ]);


    const taskAvailable = !errors.includes("Tasks");

    const habitsAvailable = !errors.includes("Habits");

    const focusAvailable = !errors.includes("Focus");


    const completionRate = summary.total
        ? Math.round(
            (summary.done / summary.total) * 100
        )
        : 0;


    const habitRate = summary.possible
        ? Math.round(
            (summary.hits / summary.possible) * 100
        )
        : 0;


    const averageFocus = Math.round(
        summary.minutes / range
    );


    const pending = summary.total - summary.done;


    const categoryData = summary.categories.map(
        ([name, value]) => ({

            name,

            value

        })
    );


    const mostProductiveDay = summary.rows.reduce(
        (best, current) =>
            current.done > best.done
                ? current
                : best,
        summary.rows[0]
    );


    const mostFocusedDay = summary.rows.reduce(
        (best, current) =>
            current.minutes > best.minutes
                ? current
                : best,
        summary.rows[0]
    );


    // ---------------- LOADING ----------------

    if (loading) {

        return (

            <div className="analytics-loading">

                <RefreshCw
                    size={32}
                    className="analytics-spinner"
                />

                <p>Preparing your analytics...</p>

            </div>

        );

    }


    return (

        <div className="page-content">

            {/* HEADER */}

            <section className="analytics-heading">


                <div className="analytics-controls">

                    <div className="range-switch">

                        <button
                            className={
                                range === 7 ? "range-active" : ""
                            }
                            onClick={() => setRange(7)}
                        >
                            7 Days
                        </button>


                        <button
                            className={
                                range === 30 ? "range-active" : ""
                            }
                            onClick={() => setRange(30)}
                        >
                            30 Days
                        </button>

                    </div>


                    <button
                        className="theme-button"
                        onClick={loadAnalytics}
                        aria-label="Refresh analytics"
                        title="Refresh analytics"
                    >

                        <RefreshCw size={19} />

                    </button>

                </div>

            </section>


            {/* API ERROR */}

            {errors.length > 0 && (

                <div className="error analytics-error">

                    <span>

                        Unavailable data: {errors.join(", ")}

                    </span>

                    <button onClick={loadAnalytics}>

                        Retry

                    </button>

                </div>

            )}


            {/* STATISTICS */}

            <section className="stats">

                <div className="card analytics-stat">

                    <div className="analytics-stat-header">

                        <CheckCircle2
                            size={25}
                            color="#10b981"
                        />

                        <span>Tasks</span>

                    </div>


                    <h2>

                        {taskAvailable
                            ? summary.done
                            : "—"}

                    </h2>


                    <p>

                        {taskAvailable
                            ? `Completed out of ${summary.total}`
                            : "Data unavailable"}

                    </p>

                </div>


                <div className="card analytics-stat">

                    <div className="analytics-stat-header">

                        <TrendingUp
                            size={25}
                            color="#9178ff"
                        />

                        <span>Completion</span>

                    </div>


                    <h2>

                        {taskAvailable && summary.total
                            ? `${completionRate}%`
                            : "—"}

                    </h2>


                    <p>

                        {taskAvailable
                            ? `${pending} remaining tasks`
                            : "Data unavailable"}

                    </p>

                </div>


                <div className="card analytics-stat">

                    <div className="analytics-stat-header">

                        <Clock3
                            size={25}
                            color="#38bdf8"
                        />

                        <span>Focus</span>

                    </div>


                    <h2>

                        {focusAvailable
                            ? formatDuration(summary.minutes)
                            : "—"}

                    </h2>


                    <p>

                        {focusAvailable
                            ? `${averageFocus} min daily average`
                            : "Data unavailable"}

                    </p>

                </div>


                <div className="card analytics-stat">

                    <div className="analytics-stat-header">

                        <Target
                            size={25}
                            color="#f59e0b"
                        />

                        <span>Habits</span>

                    </div>


                    <h2>

                        {habitsAvailable && summary.possible
                            ? `${habitRate}%`
                            : "—"}

                    </h2>


                    <p>

                        {habitsAvailable
                            ? `${summary.hits} successful check-ins`
                            : "Data unavailable"}

                    </p>

                </div>

            </section>


            {/* TASK PRODUCTIVITY CHART */}

            <section className="analytics-panel">

                <div className="chart-heading">

                    <div>

                        <h2>Task Productivity</h2>

                        <p>
                            Completion status grouped by task due date
                        </p>

                    </div>

                    <CalendarDays
                        size={23}
                        color="#9178ff"
                    />

                </div>


                {taskAvailable && summary.total > 0 ? (

                    <div className="chart-container">

                        <ResponsiveContainer
                            width="100%"
                            height="100%"
                        >

                            <BarChart
                                data={summary.rows}
                                margin={{
                                    top: 15,
                                    right: 10,
                                    left: -20,
                                    bottom: 5
                                }}
                            >

                                <CartesianGrid
                                    strokeDasharray="4 4"
                                    vertical={false}
                                    stroke="var(--border)"
                                />

                                <XAxis
                                    dataKey="label"
                                    tick={{
                                        fill: "var(--muted)",
                                        fontSize: 12
                                    }}
                                    axisLine={false}
                                    tickLine={false}
                                    minTickGap={15}
                                />

                                <YAxis
                                    allowDecimals={false}
                                    tick={{
                                        fill: "var(--muted)",
                                        fontSize: 12
                                    }}
                                    axisLine={false}
                                    tickLine={false}
                                />

                                <Tooltip
                                    content={<ChartTooltip />}
                                    cursor={{
                                        fill: "#9178ff10"
                                    }}
                                />

                                <Legend />

                                <Bar
                                    dataKey="done"
                                    name="Completed"
                                    stackId="tasks"
                                    fill="#9178ff"
                                    maxBarSize={42}
                                />

                                <Bar
                                    dataKey="open"
                                    name="Remaining"
                                    stackId="tasks"
                                    fill="#f59e0b"
                                    radius={[6, 6, 0, 0]}
                                    maxBarSize={42}
                                />

                            </BarChart>

                        </ResponsiveContainer>

                    </div>

                ) : (

                    <EmptyChart
                        message={
                            taskAvailable
                                ? "No tasks scheduled during this period."
                                : "Task data unavailable."
                        }
                    />

                )}

            </section>


            {/* SECOND ROW */}

            <div className="analytics-grid">


                {/* FOCUS AREA CHART */}

                <section className="analytics-panel">

                    <div className="chart-heading">

                        <div>

                            <h2>Focus Activity</h2>

                            <p>Daily focused minutes</p>

                        </div>

                        <Brain
                            size={24}
                            color="#38bdf8"
                        />

                    </div>


                    {focusAvailable && summary.minutes > 0 ? (

                        <div className="chart-container">

                            <ResponsiveContainer
                                width="100%"
                                height="100%"
                            >

                                <AreaChart
                                    data={summary.rows}
                                    margin={{
                                        left: -15,
                                        right: 10,
                                        top: 15
                                    }}
                                >

                                    <defs>

                                        <linearGradient
                                            id="focusGradient"
                                            x1="0"
                                            y1="0"
                                            x2="0"
                                            y2="1"
                                        >

                                            <stop
                                                offset="0%"
                                                stopColor="#38bdf8"
                                                stopOpacity={0.4}
                                            />

                                            <stop
                                                offset="100%"
                                                stopColor="#38bdf8"
                                                stopOpacity={0.01}
                                            />

                                        </linearGradient>

                                    </defs>


                                    <CartesianGrid
                                        strokeDasharray="4 4"
                                        vertical={false}
                                        stroke="var(--border)"
                                    />


                                    <XAxis
                                        dataKey="label"
                                        axisLine={false}
                                        tickLine={false}
                                        minTickGap={15}
                                        tick={{
                                            fill: "var(--muted)",
                                            fontSize: 11
                                        }}
                                    />


                                    <YAxis
                                        axisLine={false}
                                        tickLine={false}
                                        tick={{
                                            fill: "var(--muted)",
                                            fontSize: 11
                                        }}
                                    />


                                    <Tooltip
                                        content={<ChartTooltip />}
                                    />


                                    <Area
                                        type="monotone"
                                        dataKey="minutes"
                                        name="Minutes"
                                        stroke="#38bdf8"
                                        strokeWidth={3}
                                        fill="url(#focusGradient)"
                                    />

                                </AreaChart>

                            </ResponsiveContainer>

                        </div>

                    ) : (

                        <EmptyChart
                            message={
                                focusAvailable
                                    ? "Complete a focus session to view activity."
                                    : "Focus data unavailable."
                            }
                        />

                    )}

                </section>


                {/* CATEGORY DONUT CHART */}

                <section className="analytics-panel">

                    <div className="chart-heading">

                        <div>

                            <h2>Task Distribution</h2>

                            <p>Tasks grouped by category</p>

                        </div>

                        <ChartPie
                            size={23}
                            color="#f472b6"
                        />

                    </div>


                    {taskAvailable && categoryData.length > 0 ? (

                        <>

                            <div className="donut-chart">

                                <ResponsiveContainer
                                    width="100%"
                                    height="100%"
                                >

                                    <PieChart>

                                        <Pie
                                            data={categoryData}
                                            dataKey="value"
                                            nameKey="name"
                                            innerRadius="62%"
                                            outerRadius="88%"
                                            paddingAngle={3}
                                            stroke="none"
                                        >

                                            {categoryData.map(
                                                (item, index) => (

                                                    <Cell
                                                        key={item.name}
                                                        fill={
                                                            COLORS[
                                                                index %
                                                                COLORS.length
                                                            ]
                                                        }
                                                    />

                                                )
                                            )}

                                        </Pie>

                                        <Tooltip
                                            content={<ChartTooltip />}
                                        />

                                    </PieChart>

                                </ResponsiveContainer>


                                <div className="donut-center">

                                    <h2>{summary.total}</h2>

                                    <p>Tasks</p>

                                </div>

                            </div>


                            <div className="category-list">

                                {categoryData.map(
                                    (item, index) => (

                                        <div
                                            key={item.name}
                                            className="category-entry"
                                        >

                                            <div>

                                                <span
                                                    className="category-dot"
                                                    style={{
                                                        background:
                                                            COLORS[
                                                                index %
                                                                COLORS.length
                                                            ]
                                                    }}
                                                />

                                                {item.name}

                                            </div>


                                            <strong>

                                                {Math.round(
                                                    item.value /
                                                    summary.total *
                                                    100
                                                )}%

                                            </strong>

                                        </div>

                                    )
                                )}

                            </div>

                        </>

                    ) : (

                        <EmptyChart
                            message={
                                taskAvailable
                                    ? "No category data in this period."
                                    : "Task data unavailable."
                            }
                        />

                    )}

                </section>

            </div>


            {/* HABIT CONSISTENCY */}

            <section className="analytics-panel">

                <div className="chart-heading">

                    <div>

                        <h2>Habit Consistency</h2>

                        <p>
                            Daily completion across active habits
                        </p>

                    </div>

                    <Target
                        size={24}
                        color="#10b981"
                    />

                </div>


                {habitsAvailable && summary.possible > 0 ? (

                    <>

                        <div className="habit-rate-header">

                            <h2>{habitRate}%</h2>

                            <p>

                                {summary.hits} of {summary.possible}
                                {" "}habit check-ins

                            </p>

                        </div>


                        <div className="analytics-progress">

                            <div
                                style={{
                                    width: `${habitRate}%`
                                }}
                            />

                        </div>


                        <div className="analytics-heatmap">

                            {summary.rows.map(row => {

                                const rate = row.possible
                                    ? row.hits / row.possible
                                    : 0;

                                return (

                                    <div
                                        key={row.date}
                                        className="analytics-heat-day"
                                        title={`${row.label}: ${
                                            row.hits
                                        }/${row.possible}`}
                                    >

                                        <div
                                            style={{
                                                background:
                                                    row.possible === 0
                                                        ? "var(--border)"
                                                        : rate === 0
                                                        ? "#ef444430"
                                                        : `rgba(
                                                            16,
                                                            185,
                                                            129,
                                                            ${0.2 + rate * 0.8}
                                                        )`
                                            }}
                                        />

                                        <span>

                                            {Number(
                                                row.date.slice(-2)
                                            )}

                                        </span>

                                    </div>

                                );

                            })}

                        </div>

                    </>

                ) : (

                    <EmptyChart
                        message={
                            habitsAvailable
                                ? "Create habits to track consistency."
                                : "Habit data unavailable."
                        }
                    />

                )}

            </section>


            {/* PRODUCTIVITY INSIGHTS */}

            <section className="analytics-panel">

                <div className="chart-heading">

                    <div>

                        <h2>Personal Insights</h2>

                        <p>
                            Based on your last {range} days
                        </p>

                    </div>

                    <Lightbulb
                        size={25}
                        color="#f59e0b"
                    />

                </div>


                <div className="analytics-insights">

                    {taskAvailable && summary.done > 0 && (

                        <div className="insight-item">

                            <CheckCircle2
                                size={22}
                                color="#10b981"
                            />

                            <p>

                                <strong>
                                    {mostProductiveDay.label}
                                </strong>

                                {" "}had the most completed tasks
                                by due date, with{" "}

                                <strong>
                                    {mostProductiveDay.done}
                                </strong>

                                {" "}completed.

                            </p>

                        </div>

                    )}


                    {focusAvailable && summary.minutes > 0 && (

                        <div className="insight-item">

                            <Brain
                                size={22}
                                color="#38bdf8"
                            />

                            <p>

                                Your longest daily focus time was{" "}

                                <strong>

                                    {formatDuration(
                                        mostFocusedDay.minutes
                                    )}

                                </strong>

                                {" "}on {mostFocusedDay.label}.

                            </p>

                        </div>

                    )}


                    {taskAvailable && categoryData.length > 0 && (

                        <div className="insight-item">

                            <ChartPie
                                size={22}
                                color="#9178ff"
                            />

                            <p>

                                Your most frequent task category is{" "}

                                <strong>

                                    {categoryData[0].name}

                                </strong>

                                {" "}with {categoryData[0].value} tasks.

                            </p>

                        </div>

                    )}


                    {habitsAvailable && summary.possible > 0 && (

                        <div className="insight-item">

                            <Target
                                size={22}
                                color="#f59e0b"
                            />

                            <p>

                                Your habit consistency is{" "}

                                <strong>{habitRate}%.</strong>

                                {" "}

                                {habitRate >= 80
                                    ? "Keep maintaining your routine."
                                    : "Try completing one small habit consistently."}

                            </p>

                        </div>

                    )}


                    {!summary.total &&
                        !summary.minutes &&
                        !summary.possible && (

                            <p>
                                Record some activity to unlock insights.
                            </p>

                        )}

                </div>

            </section>

        </div>

    );

}

export default Analytics;