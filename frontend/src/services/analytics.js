export function day(value) {

    if (
        typeof value === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(value)
    ) {
        return value;
    }

    const date = new Date(value);

    const year = date.getFullYear();

    const month = String(
        date.getMonth() + 1
    ).padStart(2, "0");

    const currentDay = String(
        date.getDate()
    ).padStart(2, "0");

    return `${year}-${month}-${currentDay}`;
}


export function summarize(
    tasks,
    habits,
    sessions,
    count,
    now = new Date()
) {

    // Generate the selected date range

    const rows = Array.from(
        { length: count },
        (_, index) => {

            const date = new Date(
                now.getFullYear(),
                now.getMonth(),
                now.getDate() - count + 1 + index
            );

            return {

                date: day(date),

                label: date.toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short"
                }),

                done: 0,
                open: 0,
                minutes: 0,
                hits: 0,
                possible: 0

            };

        }
    );


    const dates = new Map(
        rows.map(row => [row.date, row])
    );

    const categories = new Map();


    // Calculate task statistics

    for (const task of tasks) {

        const row = task.due_date &&
            dates.get(day(task.due_date));

        if (!row) continue;

        if (task.status === "completed") {

            row.done++;

        } else {

            row.open++;

        }

        const category =
            task.category?.trim() || "General";

        categories.set(
            category,
            (categories.get(category) || 0) + 1
        );

    }


    // Calculate habit consistency

    for (const habit of habits) {

        const checked = new Set(
            habit.completedDates
        );

        for (const row of rows) {

            if (row.date < habit.started_on) {
                continue;
            }

            row.possible++;

            if (checked.has(row.date)) {

                row.hits++;

            }

        }

    }


    // Calculate focus duration

    for (const session of sessions) {

        const row = dates.get(
            day(Number(session.finished_ms))
        );

        if (row) {

            row.minutes += Number(
                session.duration_minutes
            );

        }

    }


    // Calculate totals

    const sum = key =>
        rows.reduce(
            (total, row) => total + row[key],
            0
        );


    return {

        rows,

        categories: [...categories].sort(
            (a, b) => b[1] - a[1]
        ),

        done: sum("done"),

        total: sum("done") + sum("open"),

        minutes: sum("minutes"),

        hits: sum("hits"),

        possible: sum("possible")

    };

}