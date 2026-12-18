const express = require("express");

const router = express.Router();

const db = require("../config/db");


function today() {

    const date = new Date();

    return [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, "0"),
        String(date.getDate()).padStart(2, "0")
    ].join("-");

}


function calculateStreak(days, currentDate) {

    let current = 0;

    let longest = 0;

    let previous = -Infinity;

    for (const date of days) {

        const number = Date.parse(date) / 86400000;

        current = number === previous + 1
            ? current + 1
            : 1;

        longest = Math.max(longest, current);

        previous = number;

    }

    if (previous < Date.parse(currentDate) / 86400000 - 1) {

        current = 0;

    }

    return {

        currentStreak: current,

        longestStreak: longest

    };

}


// Get user's habits

router.get("/", async (req, res) => {

    try {

        const currentDate = today();

        const [habits] = await db.execute(

            `SELECT
                id,
                name,
                DATE_FORMAT(started_on, '%Y-%m-%d')
                    AS started_on
             FROM habits
             WHERE user_id = ?
             ORDER BY id DESC`,

            [req.user.id]

        );

        const [logs] = await db.execute(

            `SELECT
                l.habit_id,
                DATE_FORMAT(l.log_date, '%Y-%m-%d')
                    AS log_date
             FROM habit_logs l
             JOIN habits h ON h.id = l.habit_id
             WHERE h.user_id = ?
             AND l.log_date <= ?
             ORDER BY l.log_date`,

            [req.user.id, currentDate]

        );

        const logsByHabit = new Map();

        for (const log of logs) {

            if (!logsByHabit.has(log.habit_id)) {

                logsByHabit.set(log.habit_id, []);

            }

            logsByHabit.get(log.habit_id).push(
                log.log_date
            );

        }

        const result = habits.map(habit => {

            const completedDates =
                logsByHabit.get(habit.id) || [];

            return {

                ...habit,

                completedDates,

                completedToday:
                    completedDates.includes(currentDate),

                totalCompleted: completedDates.length,

                ...calculateStreak(
                    completedDates,
                    currentDate
                )

            };

        });

        res.json({

            today: currentDate,

            habits: result

        });

    } catch (error) {

        console.error(error.message);

        res.status(500).json({
            message: "Unable to load habits"
        });

    }

});


// Create habit

router.post("/", async (req, res) => {

    try {

        const { name } = req.body;

        if (

            typeof name !== "string" ||

            !name.trim() ||

            name.trim().length > 100

        ) {

            return res.status(400).json({
                message: "Invalid habit name"
            });

        }

        const [result] = await db.execute(

            `INSERT INTO habits
             (name, started_on, user_id)
             VALUES (?, ?, ?)`,

            [
                name.trim(),
                today(),
                req.user.id
            ]

        );

        res.status(201).json({
            habitId: result.insertId
        });

    } catch (error) {

        res.status(
            error.code === "ER_DUP_ENTRY" ? 409 : 500
        ).json({
            message: error.code === "ER_DUP_ENTRY"
                ? "Habit already exists"
                : "Unable to create habit"
        });

    }

});


// Update daily completion

router.put("/:id/today", async (req, res) => {

    try {

        const { completed } = req.body;

        if (typeof completed !== "boolean") {

            return res.status(400).json({
                message: "Invalid completion status"
            });

        }

        const [habits] = await db.execute(

            `SELECT id FROM habits
             WHERE id = ? AND user_id = ?`,

            [req.params.id, req.user.id]

        );

        if (!habits.length) {

            return res.status(404).json({
                message: "Habit not found"
            });

        }

        if (completed) {

            await db.execute(

                `INSERT INTO habit_logs
                 (habit_id, log_date)
                 SELECT id, ?
                 FROM habits
                 WHERE id = ? AND user_id = ?
                 ON DUPLICATE KEY UPDATE
                    log_date = habit_logs.log_date`,

                [
                    today(),
                    req.params.id,
                    req.user.id
                ]

            );

        } else {

            await db.execute(

                `DELETE l
                 FROM habit_logs l
                 JOIN habits h ON h.id = l.habit_id
                 WHERE h.id = ?
                 AND h.user_id = ?
                 AND l.log_date = ?`,

                [
                    req.params.id,
                    req.user.id,
                    today()
                ]

            );

        }

        res.json({ completed });

    } catch (error) {

        console.error(error.message);

        res.status(500).json({
            message: "Unable to update habit"
        });

    }

});


// Delete habit

router.delete("/:id", async (req, res) => {

    try {

        const [result] = await db.execute(

            `DELETE FROM habits
             WHERE id = ? AND user_id = ?`,

            [req.params.id, req.user.id]

        );

        if (!result.affectedRows) {

            return res.status(404).json({
                message: "Habit not found"
            });

        }

        res.json({
            message: "Habit deleted"
        });

    } catch {

        res.status(500).json({
            message: "Unable to delete habit"
        });

    }

});


module.exports = router;