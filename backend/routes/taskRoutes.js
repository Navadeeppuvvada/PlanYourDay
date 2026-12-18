const express = require("express");

const router = express.Router();

const db = require("../config/db");


function validTask(req, res, next) {

    const { title, priority } = req.body;

    if (

        typeof title !== "string" ||

        !title.trim() ||

        title.trim().length > 200

    ) {

        return res.status(400).json({
            message: "Enter a valid task title"
        });

    }

    if (

        priority &&

        !["low", "medium", "high"].includes(priority)

    ) {

        return res.status(400).json({
            message: "Invalid priority"
        });

    }

    next();

}


function handleError(res, error) {

    console.error(error.message);

    res.status(500).json({
        message: "Unable to process the task"
    });

}


// ---------------- GET ALL TASKS ----------------

router.get("/", async (req, res) => {

    try {

        const [tasks] = await db.execute(

            `SELECT *
             FROM tasks
             WHERE user_id = ?
             ORDER BY due_date, scheduled_time`,

            [req.user.id]

        );

        res.json(tasks);

    } catch (error) {

        handleError(res, error);

    }

});


// ---------------- GET TODAY'S TASKS ----------------

router.get("/today", async (req, res) => {

    try {

        const [tasks] = await db.execute(

            `SELECT *
             FROM tasks
             WHERE user_id = ?
             AND due_date = CURDATE()
             ORDER BY scheduled_time`,

            [req.user.id]

        );

        res.json(tasks);

    } catch (error) {

        handleError(res, error);

    }

});


// ---------------- CREATE TASK ----------------

router.post("/", validTask, async (req, res) => {

    try {

        const {
            title,
            description,
            category,
            priority,
            due_date,
            scheduled_time
        } = req.body;

        const [result] = await db.execute(

            `INSERT INTO tasks
             (
                user_id,
                title,
                description,
                category,
                priority,
                due_date,
                scheduled_time
             )
             VALUES (?, ?, ?, ?, ?, ?, ?)`,

            [
                req.user.id,
                title.trim(),
                description || null,
                category || null,
                priority || "medium",
                due_date || null,
                scheduled_time || null
            ]

        );

        res.status(201).json({

            message: "Task created successfully",

            taskId: result.insertId

        });

    } catch (error) {

        handleError(res, error);

    }

});


// ---------------- EDIT TASK ----------------

router.put("/:id", validTask, async (req, res) => {

    try {

        const {
            title,
            description,
            category,
            priority,
            due_date,
            scheduled_time
        } = req.body;

        const [result] = await db.execute(

            `UPDATE tasks
             SET title = ?,
                 description = ?,
                 category = ?,
                 priority = ?,
                 due_date = ?,
                 scheduled_time = ?
             WHERE id = ?
             AND user_id = ?`,

            [
                title.trim(),
                description || null,
                category || null,
                priority || "medium",
                due_date || null,
                scheduled_time || null,
                req.params.id,
                req.user.id
            ]

        );

        if (!result.affectedRows) {

            return res.status(404).json({
                message: "Task not found"
            });

        }

        res.json({
            message: "Task updated successfully"
        });

    } catch (error) {

        handleError(res, error);

    }

});


// ---------------- UPDATE STATUS ----------------

router.patch("/:id/status", async (req, res) => {

    try {

        const { status } = req.body;

        const allowed = [
            "pending",
            "in_progress",
            "completed"
        ];

        if (!allowed.includes(status)) {

            return res.status(400).json({
                message: "Invalid status"
            });

        }

        const [result] = await db.execute(

            `UPDATE tasks
             SET status = ?,
                 completed_at = IF(
                    ? = 'completed',
                    COALESCE(completed_at, NOW()),
                    NULL
                 )
             WHERE id = ?
             AND user_id = ?`,

            [
                status,
                status,
                req.params.id,
                req.user.id
            ]

        );

        if (!result.affectedRows) {

            return res.status(404).json({
                message: "Task not found"
            });

        }

        res.json({
            message: "Status updated"
        });

    } catch (error) {

        handleError(res, error);

    }

});


// ---------------- DELETE TASK ----------------

router.delete("/:id", async (req, res) => {

    try {

        const [result] = await db.execute(

            `DELETE FROM tasks
             WHERE id = ?
             AND user_id = ?`,

            [
                req.params.id,
                req.user.id
            ]

        );

        if (!result.affectedRows) {

            return res.status(404).json({
                message: "Task not found"
            });

        }

        res.json({
            message: "Task deleted successfully"
        });

    } catch (error) {

        handleError(res, error);

    }

});


module.exports = router;