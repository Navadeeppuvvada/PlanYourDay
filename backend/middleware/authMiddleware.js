const jwt = require("jsonwebtoken");

const db = require("../config/db");


// ---------------- AUTHENTICATION MIDDLEWARE ----------------

async function authenticateUser(req, res, next) {

    try {

        // Get JWT from cookies

        const token = req.cookies.dayflow_token;


        // Check whether token exists

        if (!token) {

            return res.status(401).json({

                message: "Please login to continue"

            });

        }


        // Verify JWT token

        const decoded = jwt.verify(

            token,

            process.env.JWT_SECRET,

            {
                algorithms: ["HS256"]
            }

        );


        // Fetch authenticated user

        const [users] = await db.execute(

            `SELECT
                id,
                name,
                email,
                session_version
             FROM users
             WHERE id = ?`,

            [decoded.id]

        );


        // Check whether user exists

        if (users.length === 0) {

            return res.status(401).json({

                message: "User not found"

            });

        }


        // Verify session version

        if (users[0].session_version !== decoded.version) {

            return res.status(401).json({

                message: "Session expired. Please login again."

            });

        }


        // Check account consistency when header is supplied

        const expectedUserId = req.get(
            "X-DayFlow-Account"
        );

        if (

            expectedUserId !== undefined &&

            expectedUserId !== String(users[0].id)

        ) {

            return res.status(409).json({

                message: "Account changed. Please refresh DayFlow."

            });

        }


        // Attach authenticated user to request

        req.user = users[0];


        // Continue to the requested API

        next();

    } catch (error) {

        if (error instanceof jwt.TokenExpiredError) {

            return res.status(401).json({

                message: "Session expired. Please login again."

            });

        }


        if (error instanceof jwt.JsonWebTokenError) {

            return res.status(401).json({

                message: "Invalid authentication token"

            });

        }


        console.error(
            "Authentication error:",
            error.message
        );


        return res.status(500).json({

            message: "Unable to verify session"

        });

    }

}


module.exports = authenticateUser;