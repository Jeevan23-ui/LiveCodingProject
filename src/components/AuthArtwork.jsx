import { useEffect, useState } from "react";
import light from "../assets/auth-workstation-light.webp";
import lightSmall from "../assets/auth-workstation-light-small.webp";
import dark from "../assets/auth-workstation-dark.webp";
import darkSmall from "../assets/auth-workstation-dark-small.webp";
import { useTheme } from "../theme";

const workstation = [
    { theme: "light", image: light, small: lightSmall },
    { theme: "dark", image: dark, small: darkSmall },
];

export default function AuthArtwork() {
    const theme = useTheme();
    const [initialTheme] = useState(theme);
    const [visibleTheme, setVisibleTheme] = useState(theme);
    const [loaded, setLoaded] = useState({});

    useEffect(() => {
        if (loaded[theme]) setVisibleTheme(theme);
    }, [loaded, theme]);

    const images = workstation.filter(item => item.theme === initialTheme || item.theme === theme || loaded[initialTheme]);

    return (
        <div
            className="auth-artwork"
            data-visible-theme={visibleTheme}
            role="img"
            aria-label="A student uses a keyboard while a tutor guides them on screen"
        >
            {images.map(({ theme: imageTheme, image, small }) => (
                <img
                    key={imageTheme}
                    className={`auth-artwork-${imageTheme}`}
                    src={image}
                    srcSet={`${small} 720w, ${image} 1440w`}
                    sizes="(max-width: 760px) min(calc(100vw - 64px), 568px), (max-width: 1280px) 48vw, 610px"
                    width="1440"
                    height="1080"
                    loading={imageTheme === initialTheme || imageTheme === theme ? "eager" : "lazy"}
                    fetchPriority={imageTheme === initialTheme ? "high" : theme === imageTheme ? "auto" : "low"}
                    onLoad={() => setLoaded(previous => previous[imageTheme] ? previous : { ...previous, [imageTheme]: true })}
                    alt=""
                />
            ))}
        </div>
    );
}
