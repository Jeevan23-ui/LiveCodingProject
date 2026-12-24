import { applyTheme, useTheme } from "../theme";

function ThemeToggle() {
    const isLight = useTheme() === "light";
    return (
        <button
            type="button"
            role="switch"
            aria-checked={isLight}
            aria-label="Light theme"
            onClick={() => applyTheme(isLight ? "dark" : "light")}
            className="theme-control"
        >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
                {isLight ? (
                    <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5" /></>
                ) : (
                    <path d="M20.9 13.2A9 9 0 0 1 10.8 3.1 9 9 0 1 0 20.9 13.2Z" />
                )}
            </svg>
            <span aria-hidden="true">{isLight ? "Light" : "Dark"}</span>
        </button>
    );
}

export default ThemeToggle;
