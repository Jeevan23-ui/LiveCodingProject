import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import api from "../api/api";
import Navbar from "./Navbar";

export default function AuthenticatedLayout() {
    const [profileState, setProfileState] = useState({ status: "loading" });
    const [profileAttempt, setProfileAttempt] = useState(0);

    useEffect(() => {
        const controller = new AbortController();
        const token = localStorage.getItem("token");
        api.get("/user/profile", { signal: controller.signal })
            .then(({ data }) => setProfileState({ status: "ready", profile: data }))
            .catch(error => {
                if (!controller.signal.aborted) {
                    const unauthorized = [401, 403].includes(error.response?.status);
                    if (unauthorized && localStorage.getItem("token") === token) {
                        localStorage.removeItem("token");
                    }
                    setProfileState({ status: "error", unauthorized });
                }
            });
        return () => controller.abort();
    }, [profileAttempt]);

    function retryProfile() {
        setProfileState({ status: "loading" });
        setProfileAttempt(attempt => attempt + 1);
    }

    if (profileState.unauthorized) return <Navigate to="/login" replace />;
    if (profileState.status === "loading") return <main className="phase-page"><p role="status">Checking your session…</p></main>;
    if (profileState.status === "error") return (
        <main className="phase-page">
            <p role="alert">Could not verify your session. Please try again.</p>
            <button type="button" className="btn" onClick={retryProfile}>Try again</button>
        </main>
    );

    return (
        <div className="portal-shell">
            <a className="skip-link" href="#portal-content">Skip to content</a>
            <Navbar isAdmin={profileState.profile?.role === "ADMIN"} />
            <div className="portal-content" id="portal-content" tabIndex={-1}>
                <Outlet context={{ profileState, retryProfile }} />
            </div>
        </div>
    );
}
