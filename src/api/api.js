
import axios from "axios";

const api = axios.create({
    baseURL: process.env.REACT_APP_USER_API || "http://localhost:8080/api",
});

// Automatically attach the JWT to every request, if one exists
api.interceptors.request.use((config) => {
    const token = localStorage.getItem("token");
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

export default api;
