import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/api";
import AuthLayout, { AuthField, AuthSubmit } from "../components/AuthLayout";

function Register() {
    const [form, setForm] = useState({ name: "", email: "", password: "" });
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
            await api.post("/auth/register", form);
            navigate("/login");
        } catch (err) {
            const message = err.response?.data;
            setError(typeof message === "string" && message.trim()
                ? message
                : "We couldn’t create your account right now. Please try again.");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <AuthLayout
            title="Create an account"
            description="Start practicing for your next placement interview."
            alternate={{ prompt: "Already have an account?", to: "/login", label: "Sign in" }}
        >
            <form onSubmit={handleSubmit} className="auth-form">
                <AuthField name="name" label="Name" autoComplete="name" onChange={handleChange} />
                <AuthField name="email" label="Email address" type="email" autoComplete="email" placeholder="you@college.edu" onChange={handleChange} />
                <AuthField name="password" label="Password" type="password" autoComplete="new-password" onChange={handleChange} />
                {error && <p role="alert" className="auth-error">{error}</p>}
                <AuthSubmit submitting={submitting}>{submitting ? "Creating account…" : "Create account"}</AuthSubmit>
                <span className="sr-only" role="status">{submitting ? "Creating account" : ""}</span>
            </form>
        </AuthLayout>
    );
}

export default Register;
