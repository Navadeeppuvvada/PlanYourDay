import API_URL from "./config";


import { authenticatedFetch } from "./authenticatedFetch";

const BASE_URL = API_URL + "/focus";


export async function getFocusSessions() {

    const response = await authenticatedFetch(BASE_URL);

    if (!response.ok) {

        throw new Error("Unable to load focus history");

    }

    return response.json();

}


export async function saveFocusSession(session) {

    const response = await authenticatedFetch(BASE_URL, {

        method: "POST",

        headers: {
            "Content-Type": "application/json"
        },

        body: JSON.stringify(session)

    });

    if (!response.ok) {

        throw new Error("Unable to save focus session");

    }

    return response.json();

}