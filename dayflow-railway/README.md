# DayFlow on Railway

This standalone deployment uses the React build, Express API and an empty MySQL database. The local MySQL server, development environment files, backup scripts and other hosted projects are excluded.

## Production setup

1. Create a Railway project containing a MySQL service named MySQL and a web service named dayflow. Keep MySQL on private networking.
2. Generate a Railway domain for dayflow. Use port 8080 and set PORT to 8080.
3. In the web service, set these Railway variable references.

```
DB_HOST=${{MySQL.RAILWAY_PRIVATE_DOMAIN}}
DB_PORT=3306
DB_USER=${{MySQL.MYSQLUSER}}
DB_PASSWORD=${{MySQL.MYSQLPASSWORD}}
DB_NAME=${{MySQL.MYSQLDATABASE}}
```

4. Generate a fresh random JWT_SECRET with at least 32 bytes of randomness in the hosting environment. Do not put its value in the source tree. FRONTEND_URL defaults to the Railway HTTPS URL. If using a custom domain, supply its full HTTPS origin without a trailing slash.
5. Deploy this directory as the root with the Dockerfile. The server creates missing tables from backend/schema.sql on startup. The health check at /api/health must report Connected. Use a dedicated new database. Existing schemas are not migrated.
6. Check registration and sign-in on the HTTPS URL. Local accounts and the previous cloud database are separate. The server uses India time for reminders.

Keep the old deployment available until the new URL is tested. Do not store secrets in this folder.
