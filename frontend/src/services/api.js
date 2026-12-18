import API_URL from "./config";


import { authenticatedFetch } from "./authenticatedFetch";

const BASE_URL = API_URL + "/tasks";

async function request(url, options = {}) {
    const response = await authenticatedFetch(url, options);

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Request failed");
    }

    return data;
}

// Fetch all tasks
export const getTasks = () => {
    return request(BASE_URL);
};

// Fetch today's tasks
export const getTodayTasks = () => {
    return request(`${BASE_URL}/today`);
};

// Create task
export const createTask = (task) => {
    return request(BASE_URL, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(task)
    });
};

// Update task
export const updateTask = (id, task) => {
    return request(`${BASE_URL}/${id}`, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(task)
    });
};

// Change task status
export const updateTaskStatus = (id, status) => {
    return request(`${BASE_URL}/${id}/status`, {
        method: "PATCH",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({ status })
    });
};

// Delete task
export const deleteTask = (id) => {
    return request(`${BASE_URL}/${id}`, {
        method: "DELETE"
    });
};