import { protect } from "./protect";
import API_URL from "./config";

const BASE_URL = API_URL + "/auth";


async function request(path, method = "GET", body) {

    const response = await fetch(BASE_URL + path, {

        method,

        credentials: "include",

        headers: {
            "Content-Type": "application/json",
            "X-DayFlow": "1"
        },

        body: body ? JSON.stringify(body) : undefined

    });

    const data = await response.json();

    if (!response.ok) {

        const error = new Error(
            data.message || "Authentication failed"
        );

        error.status = response.status;

        throw error;

    }

    return data;

}


export async function registerUser(data) {

    return request("/register", "POST", {...data,password:await protect(data.password,data.email)});

}


export async function loginUser(data) {

    return request("/login", "POST", {...data,password:await protect(data.password,data.email)});

}


export function getCurrentUser() {

    return request("/me");

}


export function logoutUser() {

    return request("/logout", "POST");

}