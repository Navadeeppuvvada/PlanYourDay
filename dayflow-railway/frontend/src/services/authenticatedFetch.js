export async function authenticatedFetch(
    url,
    options = {}
) {

    const response = await fetch(url, {

        ...options,

        credentials: "include",

        headers: {

            ...options.headers,

            "X-DayFlow": "1"

        }

    });

    if (response.status === 401) {

        window.dispatchEvent(
            new Event("dayflow-session-expired")
        );

    }

    return response;

}   