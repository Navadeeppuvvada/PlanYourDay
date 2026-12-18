import API_URL from "./config";

import {
    authenticatedFetch
} from "./authenticatedFetch";


const BASE_URL =
    API_URL + "/settings";


async function request(path, method, body) {

    const response = await authenticatedFetch(
        BASE_URL + path,
        {
            method,

            headers: {
                "Content-Type": "application/json"
            },

            body: body
                ? JSON.stringify(body)
                : undefined
        }
    );

    const data = await response.json();

    if (!response.ok) {

        throw new Error(
            data.message || "Settings request failed"
        );

    }

    return data;

}


export function getSettings() {

    return request("", "GET");

}


export function saveSettings(data) {

    return request("", "PUT", data);

}


export function changePassword(data) {

    return request("/password", "PUT", data);

}