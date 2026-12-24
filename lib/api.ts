import axios from "axios";

import { authClient } from "./auth-client";

const api = axios.create({
    baseURL: process.env.NEXT_PUBLIC_API_URL,

    headers: {
        "Content-Type": "application/json",
    },
});

// Attach a Better Auth JWT to private API requests
api.interceptors.request.use(async (config) => {
    const { data, error } = await authClient.token();

    if (error || !data?.token) {
        throw new Error("Authentication required. Please log in.");
    }

    config.headers.Authorization = `Bearer ${data.token}`;

    return config;
});

export default api;