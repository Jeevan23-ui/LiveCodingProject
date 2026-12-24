import { NavLink } from "react-router-dom";
import Brand from "./Brand";
import ThemeToggle from "./ThemeToggle";
import "../sidebar.css";

const links = [
    { to: "/dashboard", label: "Dashboard", icon: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z" },
    { to: "/problems", label: "Practice", icon: "m8 6-6 6 6 6m8-12 6 6-6 6m-3-15-2 18" },
    { to: "/learn", label: "Learn", icon: "M12 6c-3-2-6-2-10-1v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1v14" },
    { to: "/prep", label: "Interview Studio", icon: "M21 11.5a6.5 6.5 0 0 1-6.5 6.5H8l-5 3V8.5A4.5 4.5 0 0 1 7.5 4h9A4.5 4.5 0 0 1 21 8.5zM8 9h8m-8 4h5" },
];

const admin = { to: "/admin", label: "Admin", icon: "m12 22 6-3.5A4 4 0 0 0 20 15V5l-8-3-8 3v10a4 4 0 0 0 2 3.5zm-3-10 2 2 4-4" };

export default function Navbar({ isAdmin }) {
    const handleLogout = () => {
        localStorage.removeItem("token");
        window.location.href = "/login";
    };

    return (
        <header className="portal-header">
            <div className="portal-header-inner">
                <Brand to="/dashboard" />
                <nav aria-label="Main" className="portal-nav">
                    {(isAdmin ? [...links, admin] : links).map(({ to, label, icon }) => (
                        <NavLink key={to} to={to}>
                            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"><path d={icon} /></svg>
                            <span>{label}</span>
                        </NavLink>
                    ))}
                </nav>
                <div className="portal-header-actions">
                    <ThemeToggle />
                    <button type="button" onClick={handleLogout} className="btn portal-logout">Log out</button>
                </div>
            </div>
        </header>
    );
}
