const mysql = require('mysql2/promise');
const { DB_HOST, DB_USER, DB_PASSWORD, DB_NAME, DB_PORT, DB_SERVER_PUBLIC_KEY } = process.env;
if (!DB_HOST || !DB_USER || !DB_PASSWORD || !DB_NAME) throw new Error('Missing database configuration');
const privateHost = DB_HOST.endsWith('.railway.internal');
module.exports = mysql.createPool({
  host: DB_HOST, user: DB_USER, password: DB_PASSWORD, database: DB_NAME,
  port: Number(DB_PORT || 3306), connectionLimit: 5, waitForConnections: true,
  queueLimit: 40, connectTimeout: 8000,
  serverPublicKey: DB_SERVER_PUBLIC_KEY,
  allowPublicKeyRetrieval: privateHost && !DB_SERVER_PUBLIC_KEY,
  dateStrings: ['DATE']
});
