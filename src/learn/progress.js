import api from "../api/api";

const endpoint = "/user/lesson-progress";
const pending = new Set();

export function recordActivity(id, activity) {
    return trackProgressRequest(api.put(`${endpoint}/${id}/${activity}`));
}

export function trackProgressRequest(request) {
    pending.add(request);
    return request.finally(() => pending.delete(request));
}

export async function loadProgress(signal) {
    // A fast return from a lesson must include the write it just initiated.
    await Promise.allSettled([...pending]);
    const { data } = await api.get(endpoint, { signal });
    if (!Array.isArray(data)) throw new Error("Invalid progress response");
    return data;
}
