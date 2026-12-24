import { useEffect, useState } from "react";

const KEY = "theme";

function readTheme() {
    try {
        return localStorage.getItem(KEY) === "dark" ? "dark" : "light";
    } catch (e) {
        return "light";
    }
}

let currentTheme = readTheme();

export function getTheme() {
    return currentTheme;
}

export function applyTheme(theme) {
    currentTheme = theme;
    reflectTheme(theme);
    try {
        localStorage.setItem(KEY, theme);
    } catch (e) {
        /* storage blocked: theme just won't persist */
    }
    window.dispatchEvent(new Event("themechange"));
}

export function useTheme() {
    const [theme, setTheme] = useState(getTheme);
    useEffect(() => {
        const sync = () => setTheme(getTheme());
        window.addEventListener("themechange", sync);
        return () => window.removeEventListener("themechange", sync);
    }, []);
    return theme;
}

function reflectTheme(theme) {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#18181b" : "#f8f6f2");
}

reflectTheme(getTheme());
