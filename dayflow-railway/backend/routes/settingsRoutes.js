const express = require("express");

const bcrypt = require("bcrypt");

const { rateLimit } = require("express-rate-limit");

const db = require("../config/db");

const router = express.Router();


const passwordLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        message: "Too many attempts. Try again later."
    }
});


const defaults = {

    bio: "",

    avatar: "initials",

    theme: "dark",

    daily_task_goal: 5,

    daily_focus_goal: 120,

    focus_duration: 25,

    short_break: 5,

    long_break: 15

};


// ---------------- GET SETTINGS ----------------

router.get("/", async (req, res) => {

    try {

        const [rows] = await db.execute(

            `SELECT
                bio,
                avatar,
                theme,
                daily_task_goal,
                daily_focus_goal,
                focus_duration,
                short_break,
                long_break
             FROM user_settings
             WHERE user_id = ?`,

            [req.user.id]

        );

        res.json({

            name: req.user.name,

            email: req.user.email,

            ...defaults,

            ...rows[0]

        });

    } catch (error) {

        console.error(error.message);

        res.status(500).json({
            message: "Unable to load settings"
        });

    }

});


// ---------------- UPDATE SETTINGS ----------------

router.put("/", async (req, res) => {

    const {

        name,

        bio,

        avatar,

        theme,

        daily_task_goal,

        daily_focus_goal,

        focus_duration,

        short_break,

        long_break

    } = req.body || {};


    const validThemes = [
        "dark",
        "light",
        "forest",
        "paper"
    ];


    const validAvatars = [
        "initials",
        "🚀",
        "💻",
        "🎯",
        "📚",
        "🏏",
        "⚡"
    ];


    function validNumber(value, min, max) {

        return Number.isInteger(value) &&
            value >= min &&
            value <= max;

    }


    if (

        typeof name !== "string" ||

        name.trim().length < 2 ||

        name.trim().length > 100 ||

        typeof bio !== "string" ||

        bio.length > 250 ||

        !validThemes.includes(theme) ||

        !validAvatars.includes(avatar) ||

        !validNumber(daily_task_goal, 1, 100) ||

        !validNumber(daily_focus_goal, 1, 1440) ||

        !validNumber(focus_duration, 1, 180) ||

        !validNumber(short_break, 1, 60) ||

        !validNumber(long_break, 1, 120)

    ) {

        return res.status(400).json({
            message: "Please enter valid profile settings"
        });

    }


    let connection;

    try {

        connection = await db.getConnection();

        await connection.beginTransaction();


        await connection.execute(

            `UPDATE users
             SET name = ?
             WHERE id = ?`,

            [name.trim(), req.user.id]

        );


        const values = [

            bio.trim(),

            avatar,

            theme,

            daily_task_goal,

            daily_focus_goal,

            focus_duration,

            short_break,

            long_break

        ];


        await connection.execute(

            `INSERT INTO user_settings
             (
                user_id,
                bio,
                avatar,
                theme,
                daily_task_goal,
                daily_focus_goal,
                focus_duration,
                short_break,
                long_break
             )
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
                bio = ?,
                avatar = ?,
                theme = ?,
                daily_task_goal = ?,
                daily_focus_goal = ?,
                focus_duration = ?,
                short_break = ?,
                long_break = ?`,

            [
                req.user.id,
                ...values,
                ...values
            ]

        );


        await connection.commit();

        res.json({

            message: "Settings saved successfully"

        });

    } catch (error) {

        if (connection) {

            await connection.rollback();

        }

        console.error(error.message);

        res.status(500).json({
            message: "Unable to save settings"
        });

    } finally {

        if (connection) {

            connection.release();

        }

    }

});


// ---------------- CHANGE PASSWORD ----------------

router.put(
    "/password",
    passwordLimiter,
    async (req, res) => {

        try {

            const {

                currentPassword,

                newPassword

            } = req.body || {};


            if (

                typeof currentPassword !== "string" ||

                typeof newPassword !== "string" ||

                !currentPassword ||

                Buffer.byteLength(currentPassword) > 72 ||

                newPassword.length < 12 ||

                Buffer.byteLength(newPassword) > 72

            ) {

                return res.status(400).json({

                    message:
                        "Enter your current password and a new password of at least 12 characters within 72 bytes."

                });

            }


            if (currentPassword === newPassword) {

                return res.status(400).json({
                    message: "Choose a different password"
                });

            }


            const [users] = await db.execute(

                `SELECT password_hash, session_version
                 FROM users
                 WHERE id = ?`,

                [req.user.id]

            );


            if (!users.length) {

                return res.status(404).json({
                    message: "User not found"
                });

            }


            const validPassword = await bcrypt.compare(

                currentPassword,

                users[0].password_hash

            );


            if (!validPassword) {

                return res.status(400).json({
                    message: "Current password is incorrect"
                });

            }


            const hash = await bcrypt.hash(
                newPassword,
                12
            );


            const [result] = await db.execute(

                `UPDATE users
                 SET password_hash = ?,
                     session_version = session_version + 1
                 WHERE id = ?
                 AND session_version = ?`,

                [
                    hash,
                    req.user.id,
                    req.user.session_version
                ]

            );


            if (!result.affectedRows) {

                return res.status(401).json({
                    message: "Session expired. Sign in again."
                });

            }


            res.clearCookie("dayflow_token", {

                httpOnly: true,

                secure:
                    process.env.NODE_ENV === "production",

                sameSite: "strict",

                path: "/api"

            });


            res.json({

                message:
                    "Password changed successfully. Please sign in again."

            });

        } catch (error) {

            console.error(error.message);

            res.status(500).json({
                message: "Unable to change password"
            });

        }

    }
);


module.exports = router;