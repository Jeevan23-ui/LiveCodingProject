import mentorLight from "../assets/auth-workstation-light.webp";
import mentorLightSmall from "../assets/auth-workstation-light-small.webp";
import mentorDark from "../assets/auth-workstation-dark.webp";
import mentorDarkSmall from "../assets/auth-workstation-dark-small.webp";
import { useTheme } from "../theme";
import "../mentor-art.css";

function moveArtwork(event) {
    if (event.pointerType !== "mouse" || !window.matchMedia("(prefers-reduced-motion: no-preference)").matches) return;
    const frame = event.currentTarget;
    const bounds = frame.getBoundingClientRect();
    frame.style.setProperty("--art-x", `${((event.clientX - bounds.left) / bounds.width - 0.5) * 12}px`);
    frame.style.setProperty("--art-y", `${((event.clientY - bounds.top) / bounds.height - 0.5) * 12}px`);
}

function resetArtwork(event) {
    event.currentTarget.style.removeProperty("--art-x");
    event.currentTarget.style.removeProperty("--art-y");
}

export default function MentorArtwork({ sizes }) {
    const dark = useTheme() === "dark";
    const image = dark ? mentorDark : mentorLight;
    const small = dark ? mentorDarkSmall : mentorLightSmall;

    return (
        <div className="mentor-art" onPointerMove={moveArtwork} onPointerLeave={resetArtwork}>
            <img
                src={image}
                srcSet={`${small} 720w, ${image} 1440w`}
                sizes={sizes}
                width="1440"
                height="1080"
                fetchPriority="high"
                alt="A student uses a keyboard while a tutor guides them on screen"
            />
        </div>
    );
}
