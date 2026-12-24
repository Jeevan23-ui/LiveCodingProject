import coding from "../assets/register-coding.webp";
import codingSmall from "../assets/register-coding-small.webp";

export default function AuthScene() {
    return (
        <section className="entry-scene" aria-labelledby="entry-promise">
            <div className="entry-scene-copy">
                <h2 id="entry-promise">Walk in ready</h2>
                <p>Practice coding and rehearse for placement interviews with an AI tutor by your side.</p>
            </div>
            <img className="registration-study" src={coding} srcSet={`${codingSmall} 720w, ${coding} 1440w`}
                sizes="(max-width: 760px) min(90vw, 568px), (max-width: 2400px) 55vw, 1320px"
                width="1440" height="1080" alt="A student practicing programming at her desk" />
        </section>
    );
}
