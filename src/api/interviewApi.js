import axios from "axios";

const interviewApi = axios.create({
    baseURL: process.env.REACT_APP_INTERVIEW_API || "http://localhost:8081/api",
});

// Attach the JWT for validation by interview-service.
interviewApi.interceptors.request.use((config) => {
    const token = localStorage.getItem("token");
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

export default interviewApi;
