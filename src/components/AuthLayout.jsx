import { Link } from "react-router-dom";
import AuthScene from "./AuthScene";
import Brand from "./Brand";
import ThemeToggle from "./ThemeToggle";
import "../auth.css";

export function AuthField({ name, label, ...inputProps }) {
    return (
        <div className="auth-field">
            <label htmlFor={name}>{label}</label>
            <input id={name} name={name} className="inp" required {...inputProps} />
        </div>
    );
}

export function AuthSubmit({ children, submitting }) {
    return (
        <button type="submit" className="btn btn-primary auth-submit" disabled={submitting}>
            {children}
            {!submitting && (
                <svg aria-hidden="true" viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 10h12m-5-5 5 5-5 5" />
                </svg>
            )}
        </button>
    );
}

export default function AuthLayout({ title, description, alternate, children }) {
    return (
        <div className="entry-shell registration-page">
            <header className="entry-header">
                <Brand to="/" />
                <ThemeToggle />
            </header>
            <main className="entry-main">
                <section aria-labelledby="auth-title" className="auth-region">
                    <div className="auth-panel">
                        <h1 id="auth-title">{title}</h1>
                        <p className="auth-description">{description}</p>
                        {children}
                        <p className="auth-alternate">{alternate.prompt} <Link to={alternate.to}>{alternate.label}</Link></p>
                    </div>
                </section>
                <AuthScene />
            </main>
        </div>
    );
}
