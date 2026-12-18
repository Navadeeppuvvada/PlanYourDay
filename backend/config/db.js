const mysql = require("mysql2/promise");
require("dotenv").config();

const db = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: Number(process.env.DB_PORT),
    // Use the configured MySQL RSA key when full authentication is required.
    serverPublicKey: process.env.DB_SERVER_PUBLIC_KEY,
    waitForConnections: true,
    connectionLimit: 10
});

module.exports = db;
