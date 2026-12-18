const express = require("express");

const router = express.Router();

const db = require("../config/db");


// Get personal focus history

router.get("/", async (req, res) => {

    try {

        const [sessions] = await db.execute(

            `SELECT
                f.id,
                f.task_id,
                f.duration_minutes,
                f.finished_ms,
                t.title AS task_title
             FROM focus_sessions f
             LEFT JOIN tasks t
                ON f.task_id = t.id
                AND t.user_id = f.user_id
             WHERE f.user_id = ?
             ORDER BY f.finished_ms DESC`,

            [req.user.id]

        );

        res.json(sessions);

    } catch {

        res.status(500).json({
            message: "Unable to load focus sessions"
        });

    }

});


// Save personal focus session

router.post("/", async (req, res) => {

    try {

        const {
            id,
            task_id,
            duration_minutes,
            finished_ms
        } = req.body;

        if (

            typeof id !== "string" ||

            !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id) ||

            !Number.isInteger(duration_minutes) ||

            duration_minutes < 1 ||

            duration_minutes > 180 ||

            !Number.isSafeInteger(finished_ms) ||

            finished_ms <= 0 ||

            finished_ms > Date.now() + 60000 ||

            (
                task_id != null &&
                (!Number.isInteger(task_id) || task_id < 1)
            )

        ) {

            return res.status(400).json({
                message: "Invalid session details"
            });

        }

        await db.execute(

            `INSERT INTO focus_sessions
             (
                id,
                task_id,
                duration_minutes,
                finished_ms,
                user_id
             )
             VALUES (
                ?,
                (
                    SELECT id FROM tasks
                    WHERE id = ? AND user_id = ?
                ),
                ?,
                ?,
                ?
             )
             ON DUPLICATE KEY UPDATE
                finished_ms = focus_sessions.finished_ms`,

            [
                id,
                task_id ?? null,
                req.user.id,
                duration_minutes,
                finished_ms,
                req.user.id
            ]

        );

        res.json({
            message: "Session saved"
        });

    } catch (error) {

        console.error(error.message);

        res.status(500).json({
            message: "Unable to save session"
        });

    }

});


module.exports = router;