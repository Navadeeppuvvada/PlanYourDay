import API_URL from "./config";


import { authenticatedFetch } from "./authenticatedFetch";

const BASE_URL = API_URL + "/habits";


async function request(url, options = {}) {

    const response = await authenticatedFetch(url, options);

    const data = await response.json();

    if (!response.ok) {

        throw new Error(
            data.message || "Request failed"
        );

    }

    return data;
}


// Get habits
export function getHabits() {

    return request(BASE_URL);

}


// Create habit
export function createHabit(name) {

    return request(BASE_URL, {

        method: "POST",

        headers: {
            "Content-Type": "application/json"
        },

        body: JSON.stringify({ name })

    });

}


// Update habit
export function updateHabit(id, completed) {

    return request(`${BASE_URL}/${id}/today`, {

        method: "PUT",

        headers: {
            "Content-Type": "application/json"
        },

        body: JSON.stringify({ completed })

    });

}


// Delete habit
export function deleteHabit(id) {

    return request(`${BASE_URL}/${id}`, {

        method: "DELETE"

    });

}