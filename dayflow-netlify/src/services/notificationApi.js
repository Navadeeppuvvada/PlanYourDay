import API_URL from "./config";

import {
    authenticatedFetch
} from "./authenticatedFetch";


const BASE_URL =
    API_URL + "/notifications";


async function request(path, method = "GET") {

    const response = await authenticatedFetch(

        BASE_URL + path,

        {
            method,

            headers: {
                "Content-Type": "application/json"
            }
        }

    );

    const data = await response.json();

    if (!response.ok) {

        throw new Error(
            data.message || "Notification request failed"
        );

    }

    return data;

}


// Fetch notifications

export function getNotifications() {

    return request("");

}


// Generate reminders

export function syncNotifications() {

    return request("/sync", "POST");

}


// Mark individual notification as read

export function markNotificationRead(id) {

    return request(`/${id}/read`, "PATCH");

}


// Mark all notifications as read

export function markAllNotificationsRead() {

    return request("/read-all", "PATCH");

}