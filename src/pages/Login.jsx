import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/api";
import AuthLayout, { AuthField, AuthSubmit } from "../components/AuthLayout";

function Login() {
    const [form, setForm] = useState({ email: "", password: "" });
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const navigate = useNavigate();

    const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (submitting) return;
        setError("");
        setSubmitting(true);
        try {
            const res = await api.post("/auth/login", form);
            localStorage.setItem("token", res.data.token);
            localStorage.setItem("practiceAccount", form.email.trim().toLowerCase());
            navigate("/dashboard");
        } catch (err) {
            const status = err.response?.status;
            setError(status === 401 || status === 403
                ? "Invalid email or password."
                : "We couldn’t sign you in right now. Please try again.");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <AuthLayout
            title="Sign in"
            description="Continue your coding and interview practice."
            alternate={{ prompt: "New to LiveCodingTutor?", to: "/register", label: "Create an account" }}
        >
            <form onSubmit={handleSubmit} className="auth-form">
                <AuthField name="email" label="Email address" type="email" autoComplete="username" placeholder="you@college.edu" onChange={handleChange} />
                <AuthField name="password" label="Password" type="password" autoComplete="current-password" onChange={handleChange} />
                {error && <p role="alert" className="auth-error">{error}</p>}
                <AuthSubmit submitting={submitting}>{submitting ? "Signing in…" : "Sign in"}</AuthSubmit>
                <span className="sr-only" role="status">{submitting ? "Signing in" : ""}</span>
            </form>
        </AuthLayout>
    );
}

export default Login;
