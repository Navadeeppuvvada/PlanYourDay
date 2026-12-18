const BASE_URL = "http://localhost:5000/api";


const tests = [

    {
        name: "Database health",
        endpoint: "/health",
        expected: 200
    },

    {
        name: "Authentication protection",
        endpoint: "/auth/me",
        expected: 401
    },

    {
        name: "Tasks protection",
        endpoint: "/tasks",
        expected: 401
    },

    {
        name: "Today's tasks protection",
        endpoint: "/tasks/today",
        expected: 401
    },

    {
        name: "Habit Tracker protection",
        endpoint: "/habits",
        expected: 401
    },

    {
        name: "Focus Room protection",
        endpoint: "/focus",
        expected: 401
    },

    {
        name: "Settings protection",
        endpoint: "/settings",
        expected: 401
    },

    {
        name: "Notifications protection",
        endpoint: "/notifications",
        expected: 401
    }

];


async function runTests() {

    let passed = 0;

    let failed = 0;

    console.log("\nDAYFLOW API TEST REPORT\n");


    for (const test of tests) {

        try {

            const response = await fetch(

                BASE_URL + test.endpoint,

                {
                    signal: AbortSignal.timeout(5000)
                }

            );

            const contentType =
                response.headers.get("content-type") || "";

            let valid =
                response.status === test.expected &&
                contentType.includes("application/json");


            if (test.endpoint === "/health" && valid) {

                const data = await response.json();

                valid = data.database === "Connected";

            }


            if (valid) {

                console.log(
                    `[PASS] ${test.name}`
                );

                passed++;

            } else {

                console.log(
                    `[FAIL] ${test.name}`
                );

                console.log(
                    `Expected: ${test.expected}`
                );

                console.log(
                    `Received: ${response.status}`
                );

                failed++;

            }

        } catch (error) {

            console.log(
                `[FAIL] ${test.name}`
            );

            console.log(error.message);

            failed++;

        }

    }


    console.log("\n--------------------------");

    console.log("Total Tests:", tests.length);

    console.log("Passed:", passed);

    console.log("Failed:", failed);

    console.log("--------------------------");


    if (failed > 0) {

        process.exitCode = 1;

    }

}


runTests();