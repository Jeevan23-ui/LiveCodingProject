import { Link } from "react-router-dom";

export default function Brand({ to }) {
    return (
        <Link to={to} className="portal-brand">
            <span className="portal-brand-mark" aria-hidden="true">{"</>"}</span>
            <span className="portal-brand-wordmark">LiveCodingTutor</span>
        </Link>
    );
}
