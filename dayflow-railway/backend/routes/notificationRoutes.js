const express = require("express");

const { randomUUID } = require("node:crypto");

const db = require("../config/db");

const router = express.Router();


// ---------------- GENERATE REMINDERS ----------------

router.post("/sync", async (req, res) => {

    let connection;

    try {

        const userId = req.user.id;

        const batchId = randomUUID();

        connection = await db.getConnection();

        await connection.beginTransaction();


        // Use Indian Standard Time

        await connection.query(`
            SET @current_time_ist =
                UTC_TIMESTAMP() + INTERVAL 330 MINUTE
        `);


        // Generate upcoming and overdue reminders

        await connection.execute(

            `INSERT INTO notifications
            (
                user_id,
                task_id,
                title,
                kind,
                due_at,
                batch_id
            )
            SELECT
                scheduled.user_id,
                scheduled.id,
                scheduled.title,

                CASE
                    WHEN scheduled.deadline <= @current_time_ist
                    THEN 'overdue'
                    ELSE 'soon'
                END,

                scheduled.deadline,
                ?

            FROM (

                SELECT
                    id,
                    user_id,
                    title,

                    TIMESTAMP(
                        due_date,
                        COALESCE(
                            scheduled_time,
                            '23:59:59'
                        )
                    ) AS deadline

                FROM tasks

                WHERE user_id = ?

                AND status <> 'completed'

                AND due_date IS NOT NULL

            ) AS scheduled

            WHERE scheduled.deadline <=
                DATE_ADD(
                    @current_time_ist,
                    INTERVAL 30 MINUTE
                )

            ON DUPLICATE KEY UPDATE
                batch_id = notifications.batch_id`,

            [
                batchId,
                userId
            ]

        );


        // Retire outdated reminders

        await connection.execute(

            `UPDATE notifications n

             LEFT JOIN tasks t

                ON t.id = n.task_id
                AND t.user_id = n.user_id

             SET n.is_read = TRUE

             WHERE n.user_id = ?

             AND n.is_read = FALSE

             AND (

                t.id IS NULL

                OR t.status = 'completed'

                OR t.due_date IS NULL

                OR TIMESTAMP(
                    t.due_date,
                    COALESCE(
                        t.scheduled_time,
                        '23:59:59'
                    )
                ) <> n.due_at

                OR (
                    n.kind = 'soon'
                    AND n.due_at <= @current_time_ist
                )

             )`,

            [userId]

        );


        // Retrieve newly generated notifications

        const [newNotifications] =
            await connection.execute(

                `SELECT
                    id,
                    title,
                    kind,
                    task_id

                 FROM notifications

                 WHERE user_id = ?

                 AND batch_id = ?

                 AND is_read = FALSE

                 ORDER BY id DESC`,

                [userId, batchId]

            );


        await connection.commit();

        res.json({

            newNotifications

        });

    } catch (error) {

        if (connection) {

            await connection.rollback();

        }

        console.error(error.message);

        res.status(500).json({

            message: "Unable to synchronize reminders"

        });

    } finally {

        if (connection) {

            connection.release();

        }

    }

});


// ---------------- GET NOTIFICATIONS ----------------

router.get("/", async (req, res) => {

    try {

        const userId = req.user.id;

        const [notifications] = await db.execute(

            `SELECT

                id,

                task_id,

                title,

                kind,

                is_read,

                created_at,

                DATE_FORMAT(
                    due_at,
                    '%d %b %Y, %h:%i %p'
                ) AS deadline

             FROM notifications

             WHERE user_id = ?

             ORDER BY
                is_read ASC,
                created_at DESC,
                id DESC

             LIMIT 50`,

            [userId]

        );


        const [count] = await db.execute(

            `SELECT COUNT(*) AS unread

             FROM notifications

             WHERE user_id = ?

             AND is_read = FALSE`,

            [userId]

        );


        res.json({

            notifications,

            unread: count[0].unread

        });

    } catch (error) {

        console.error(error.message);

        res.status(500).json({

            message: "Unable to retrieve notifications"

        });

    }

});


// ---------------- MARK ALL AS READ ----------------

router.patch("/read-all", async (req, res) => {

    try {

        await db.execute(

            `UPDATE notifications

             SET is_read = TRUE

             WHERE user_id = ?

             AND is_read = FALSE`,

            [req.user.id]

        );

        res.json({

            message: "All notifications marked as read"

        });

    } catch (error) {

        console.error(error.message);

        res.status(500).json({

            message: "Unable to update notifications"

        });

    }

});


// ---------------- MARK ONE AS READ ----------------

router.patch("/:id/read", async (req, res) => {

    try {

        const [result] = await db.execute(

            `UPDATE notifications

             SET is_read = TRUE

             WHERE id = ?

             AND user_id = ?`,

            [
                req.params.id,
                req.user.id
            ]

        );

        if (!result.affectedRows) {

            return res.status(404).json({

                message: "Notification not found"

            });

        }

        res.json({

            message: "Notification marked as read"

        });

    } catch (error) {

        console.error(error.message);

        res.status(500).json({

            message: "Unable to update notification"

        });

    }

});


module.exports = router;