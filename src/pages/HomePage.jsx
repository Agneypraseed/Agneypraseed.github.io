import myAvatar from "../assets/avatar.webp";
import TypedText from "../components/TypedText";
import Skills from "../components/Skills";
import Footer from "../components/Footer";
import CanvasBackground from "../components/CanvasBackground";
import { homepageIntro } from "../site-seo.js";
import "./HomePage.css";

const names = ["AGNEY", "अग्नेय", "アグネイ", "അഗ്നേയ്"];

const desktopRoles = [
  {
    label: "FULL STACK DEVELOPER",
    className: "home-orbit__slot--developer",
  },
  {
    label: "AI RESEARCHER",
    className: "home-orbit__slot--researcher",
  },
];

const HomePage = ({ darkMode }) => {
  return (
    <>
      <section
        className={`home-hero ${
          darkMode ? "home-hero--dark" : "home-hero--light"
        }`}
        aria-labelledby="home-hero-title"
      >
        <div className="home-hero__content">
          <div className="home-hero__lead">
            <div className="home-hero__landscape">
              <CanvasBackground darkMode={darkMode} />
            </div>
            <div className="home-hero__intro">
              <p className="home-hero__eyebrow">HELLO WORLD! 👋</p>
              <h1 id="home-hero-title" className="home-hero__title" aria-label="I'm Agney Praseed">
                <span>I&apos;m</span>{" "}
                <strong className="home-hero__name">
                  <TypedText
                    strings={names}
                    startDelay={1200}
                    typeSpeed={100}
                    backSpeed={100}
                    backDelay={900}
                    loop={true}
                    cursorChar={""}
                  />
                </strong>
              </h1>
            </div>
          </div>

          <div className="home-portrait-stage">
            <div
              className="home-portrait-stage__glow"
              aria-hidden="true"
            />
            <div
              className="home-portrait-stage__track"
              aria-hidden="true"
            />
            <img
              className="home-portrait-stage__image"
              src={myAvatar}
              alt="Illustrated portrait of Agney"
            />

            <div
              className="home-orbit"
              role="group"
              aria-label="Professional roles"
            >
              {desktopRoles.map(({ label, className }) => (
                <div
                  className={`home-orbit__slot ${className}`}
                  key={label}
                >
                  <div className="home-orbit__anchor">
                    <div className="home-orbit__counter">
                      <span className="home-orbit__card">{label}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <div
        id="skills-section"
        style={{
          position: "relative",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          width: "100%",
          backgroundColor: darkMode ? "#171717" : "#fafaf9",
          transition: "background-color 0.3s ease",
          overflow: "hidden",
        }}
      >
        <Skills darkMode={darkMode} />
        <p className="home-signature" data-theme={darkMode ? "dark" : "light"}>{homepageIntro}</p>
        <Footer darkMode={darkMode} isHomePage={true} />
      </div>
    </>
  );
};

export default HomePage;
