import { useState, useEffect, useRef } from "react";
import Footer from "../components/Footer";
import EventPhotoDialog from "../components/EventPhotoDialog";
import useIsMobile from "../hooks/useIsMobile";
import psyduckImg from "../assets/psyduck.png";
import handoverResults from "../assets/clinical-handover-results.svg";
import nanoCuratorDemo from "../assets/nano-curator-demo.mp4";
import neuralCanvasDemo from "../assets/neural-canvas-demo.mp4";
import nemodocDemo from "../assets/nemodoc-demo.mp4";
import devdayPhoto1 from "../assets/onstage/devday1.jpeg";
import devdayPhoto2 from "../assets/onstage/devday2.jpeg";
import devdayPhoto3 from "../assets/onstage/devday3.jpeg";
import devdayPhoto4 from "../assets/onstage/devday4.jpeg";

// Project data
const projects = [
    {
        id: 10,
        title: "Post-Training Qwen with GLM 5.3 as the Teacher",
        description: "Fine-tuned four Qwen models to turn clinical notes into shift handovers using examples written by GLM 5.3. The 4B model trained on 18,319 pairs runs offline on a laptop CPU.",
        tags: ["LLM", "Post-Training", "Distillation", "GLM", "QWEN"],
        github: "https://github.com/Agneypraseed/distilLLM",
        image: {
            title: "Qwen fine-tuning results",
            src: handoverResults,
            alt: "Fine-tuning gains on 300 held-out clinical notes. Qwen3.5-4B gained 33.6 percentage points, 2B gained 48.0, 0.8B gained 48.8 and Qwen3-0.6B gained 38.0.",
        },
    },
    {
        id: 11,
        title: "LaLiga + UCL Predictor",
        description: "Forecasts LaLiga and Champions League matches using Elo ratings, Poisson modelling and logistic regression, then simulates league standings and knockout rounds.",
        tags: ["Python", "Scikit-learn", "Pandas", "NumPy", "Streamlit"],
        liveUrl: "https://laliga-ucl-simulator.streamlit.app/",
    },
    {
        id: 9,
        title: "TabPilot",
        description: "A local-first browser agent for your existing Chrome tabs. It can read pages and work through tasks across tabs while keeping tab access and consequential actions under your control.",
        tags: ["JavaScript", "Chrome Extension", "OpenAI Agents SDK", "MCP", "Node.js"],
        github: "https://github.com/Agneypraseed/TabPilot",
    },
    {
        id: 8,
        title: "NemoDoc",
        description: "AI document assistant with agent-powered cited retrieval, source permissions, and workflows for research and analysis, scheduled tasks, validated citations, and persisted run traces.",
        tags: ["TypeScript", "React", "Node.js", "Express.js", "OpenAI Agents SDK", "PostgreSQL", "Zod"],
        github: "https://github.com/Agneypraseed/NemoDoc",
        video: nemodocDemo,
        event: {
            title: "OpenAI DevDay Hackathon",
            eyebrow: "NemoDoc · On stage",
            photos: [
                { src: devdayPhoto1, alt: "Introducing NemoDoc on stage" },
                { src: devdayPhoto2, alt: "Sharing the demo with fellow builders" },
                { src: devdayPhoto3, alt: "Walking through the research workflow" },
                { src: devdayPhoto4, alt: "Presenting the personal notebook experience" },
            ],
        },
    },
    {
        id: 6,
        title: "Nano Curator",
        description: "An AI-powered personal stylist. Upload your photo and get curated outfit makeovers, haircut suggestions, and a sustainable fashion report.",
        tags: ["React", "TypeScript", "Gemini"],
        github: "https://github.com/Agneypraseed/Nano-Curator",
        video: nanoCuratorDemo,
    },
    {
        id: 1,
        title: "Neural Canvas",
        description: "Optimization-based neural style transfer that preserves a content image's structure while borrowing texture from a style reference. A frozen VGG-19 guides pixel optimization through content, style, and total-variation losses.",
        tags: ["Python", "PyTorch", "VGG-19", "Gradio", "Computer Vision"],
        github: "https://github.com/Agneypraseed/neural-canvas",
        video: neuralCanvasDemo,
    },
];

// Clean video player — click to play/pause, no native controls
const VideoPlayer = ({ src, darkMode }) => {
    const videoRef = useRef(null);
    const [isPlaying, setIsPlaying] = useState(false);

    return (
        <div
            style={{
                position: "relative",
                cursor: "pointer",
                borderRadius: "10px",
                overflow: "hidden",
                marginBottom: "0.75rem",
                backgroundColor: darkMode ? "#111" : "#000",
            }}
            onClick={() => {
                const v = videoRef.current;
                if (!v) return;
                if (v.paused) { v.play(); setIsPlaying(true); }
                else { v.pause(); setIsPlaying(false); }
            }}
        >
            <video
                ref={videoRef}
                preload="metadata"
                playsInline
                muted
                loop
                onEnded={() => setIsPlaying(false)}
                style={{
                    width: "100%",
                    display: "block",
                    borderRadius: "10px",
                }}
            >
                <source src={src} type="video/mp4" />
            </video>
            {/* Play/Pause overlay */}
            <div style={{
                position: "absolute",
                inset: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: isPlaying ? "transparent" : "rgba(0,0,0,0.2)",
                opacity: isPlaying ? 0 : 1,
                transition: "opacity 0.3s ease",
                pointerEvents: "none",
            }}>
                <div style={{
                    width: "44px",
                    height: "44px",
                    borderRadius: "50%",
                    background: "rgba(255,255,255,0.9)",
                    backdropFilter: "blur(8px)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    boxShadow: "0 4px 16px rgba(0,0,0,0.15)",
                }}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="#1a1a1a">
                        <path d="M8 5v14l11-7z"/>
                    </svg>
                </div>
            </div>
        </div>
    );
};

const ProjectsPage = ({ darkMode }) => {
    const { isMobile } = useIsMobile();
    const prevDarkMode = useRef(darkMode);
    const [showPsyduck, setShowPsyduck] = useState(false);
    const [psyduckPos, setPsyduckPos] = useState({ top: "50%", left: "50%" });
    const [activeGallery, setActiveGallery] = useState(null);

    useEffect(() => {
        // Trigger on transition from Dark (true) to Light (false)
        if (prevDarkMode.current === true && darkMode === false) {
            // Pick a random spot that stays mostly visible on-screen
            const randomTop = Math.floor(Math.random() * 70 + 15) + "%";
            const randomLeft = Math.floor(Math.random() * 70 + 15) + "%";
            setPsyduckPos({ top: randomTop, left: randomLeft });
            
            setShowPsyduck(true);
            setTimeout(() => {
                setShowPsyduck(false);
            }, 2500); // Shows for 2.5 seconds
        }
        prevDarkMode.current = darkMode;
    }, [darkMode]);

    return (
        <div
            style={{
                minHeight: "100vh",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                padding: isMobile ? "80px 12px 16px" : "100px 20px 20px",
                backgroundColor: darkMode ? "#1a1a1a" : "#F5F0E8",
                transition: "background-color 0.3s ease",
            }}
        >
            {/* Title */}
            <h1 style={{ 
                position: 'absolute',
                width: '1px',
                height: '1px',
                padding: '0',
                margin: '-1px',
                overflow: 'hidden',
                clip: 'rect(0, 0, 0, 0)',
                whiteSpace: 'nowrap',
                borderWidth: '0'
            }}>
                Projects
            </h1>
            <span style={{
                display: "inline-block",
                background: darkMode ? "rgba(255, 193, 7, 0.2)" : "rgba(255, 193, 7, 0.15)",
                color: darkMode ? "#ffc107" : "#b8860b",
                fontSize: "0.75rem",
                fontWeight: "600",
                padding: "4px 12px",
                borderRadius: "12px",
                marginBottom: "2rem",
                border: darkMode ? "1px solid rgba(255, 193, 7, 0.3)" : "1px solid rgba(255, 193, 7, 0.4)",
            }}>
                🚧 Work in Progress
            </span>

            {/* Project Cards Grid */}
            <div style={{
                display: "grid",
                gridTemplateColumns: isMobile ? "1fr" : "repeat(auto-fill, minmax(320px, 1fr))",
                gap: isMobile ? "1rem" : "1.5rem",
                maxWidth: "1100px",
                margin: "0 auto",
                padding: isMobile ? "0" : "0 1rem",
                width: "100%",
            }}>
                {projects.map((project) => (
                    <div
                        key={project.id}
                        style={{
                            background: darkMode ? "rgba(30, 30, 30, 0.7)" : "#ffffff",
                            backdropFilter: darkMode ? "blur(12px)" : "none",
                            WebkitBackdropFilter: darkMode ? "blur(12px)" : "none",
                            borderRadius: "16px",
                            border: darkMode ? "1px solid rgba(255, 255, 255, 0.1)" : "1px solid #e5e7eb",
                            boxShadow: darkMode ? "0 8px 32px rgba(0, 0, 0, 0.15)" : "0 1px 3px rgba(0, 0, 0, 0.08), 0 4px 16px rgba(0, 0, 0, 0.04)",
                            padding: isMobile ? "1.25rem" : "1.5rem",
                            display: "flex",
                            alignSelf: project.image ? "start" : undefined,
                            flexDirection: "column",
                            transition: "transform 0.3s ease, box-shadow 0.3s ease",
                        }}
                        onMouseEnter={(e) => {
                            e.currentTarget.style.transform = "translateY(-4px)";
                            e.currentTarget.style.boxShadow = darkMode 
                                ? "0 12px 40px rgba(0, 0, 0, 0.25)" 
                                : "0 4px 12px rgba(0, 0, 0, 0.1), 0 8px 32px rgba(0, 0, 0, 0.06)";
                        }}
                        onMouseLeave={(e) => {
                            e.currentTarget.style.transform = "translateY(0)";
                            e.currentTarget.style.boxShadow = darkMode 
                                ? "0 8px 32px rgba(0, 0, 0, 0.15)" 
                                : "0 1px 3px rgba(0, 0, 0, 0.08), 0 4px 16px rgba(0, 0, 0, 0.04)";
                        }}
                    >
                        {/* Title */}
                        <h3 style={{
                            color: darkMode ? "#ffffff" : "#1a1a1a",
                            margin: "0 0 0.75rem 0",
                            fontSize: isMobile ? "1.1rem" : "1.25rem",
                            fontWeight: "600",
                        }}>
                            {project.title}
                        </h3>

                        {project.image && (
                            <button
                                type="button"
                                className="project-image-trigger"
                                aria-haspopup="dialog"
                                aria-label={`Open ${project.image.title}`}
                                onClick={() => setActiveGallery({ title: project.image.title, photos: [project.image] })}
                            >
                                <img
                                    src={project.image.src}
                                    alt={project.image.alt}
                                    width="883"
                                    height="413"
                                    style={{
                                        display: "block",
                                        width: "100%",
                                        height: "auto",
                                        padding: darkMode ? "0.5rem" : 0,
                                        background: "#fff",
                                        borderRadius: darkMode ? "10px" : 0,
                                    }}
                                />
                            </button>
                        )}
                        {project.video && (
                            <VideoPlayer src={project.video} darkMode={darkMode} />
                        )}

                        {/* Course badge if applicable */}
                        {project.course && (
                            <span style={{
                                display: "inline-block",
                                background: darkMode ? "rgba(139, 92, 246, 0.3)" : "rgba(139, 92, 246, 0.1)",
                                color: darkMode ? "#c4b5fd" : "#7c3aed",
                                fontSize: "0.7rem",
                                padding: "4px 10px",
                                borderRadius: "12px",
                                marginBottom: "0.75rem",
                                alignSelf: "flex-start",
                            }}>
                                📜 {project.course}
                            </span>
                        )}

                        {project.description && (
                            <p style={{
                                color: darkMode ? "rgba(255, 255, 255, 0.7)" : "#4b5563",
                                fontSize: isMobile ? "0.85rem" : "0.9rem",
                                lineHeight: "1.5",
                                margin: "0 0 1rem 0",
                                flex: "1",
                                whiteSpace: "pre-line",
                            }}>
                                {project.description}
                            </p>
                        )}

                        {project.tags && (
                            <div style={{
                                display: "flex",
                                flexWrap: "wrap",
                                gap: "0.5rem",
                                marginBottom: project.github || project.liveUrl ? "1rem" : 0,
                            }}>
                                {project.tags.map((tag, idx) => (
                                    <span
                                        key={idx}
                                        style={{
                                            background: darkMode ? "rgba(255, 255, 255, 0.1)" : "#f3f4f6",
                                            color: darkMode ? "rgba(255, 255, 255, 0.8)" : "#374151",
                                            fontSize: "0.75rem",
                                            padding: "4px 10px",
                                            borderRadius: "8px",
                                        }}
                                    >
                                        {tag}
                                    </span>
                                ))}
                                {project.event && (
                                    <button
                                        type="button"
                                        className={`event-photo-tag${darkMode ? " event-photo-tag--dark" : ""}`}
                                        aria-haspopup="dialog"
                                        onClick={() => setActiveGallery(project.event)}
                                    >
                                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                                            <rect x="3" y="5" width="18" height="15" rx="3" />
                                            <circle cx="12" cy="12.5" r="3.5" />
                                            <path d="m8 5 1-2h6l1 2" />
                                        </svg>
                                        {project.event.title}
                                    </button>
                                )}
                            </div>
                        )}

                        {(project.github || project.liveUrl) && (
                            <a
                                href={project.liveUrl || project.github}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    gap: "0.5rem",
                                    background: darkMode ? "rgba(255, 255, 255, 0.1)" : "#1a1a1a",
                                    color: "#ffffff",
                                    textDecoration: "none",
                                    padding: "10px 20px",
                                    borderRadius: "8px",
                                    fontSize: "0.9rem",
                                    fontWeight: "500",
                                    transition: "background 0.2s ease",
                                }}
                                onMouseEnter={(e) => {
                                    e.currentTarget.style.background = darkMode ? "rgba(255, 255, 255, 0.2)" : "#333";
                                }}
                                onMouseLeave={(e) => {
                                    e.currentTarget.style.background = darkMode ? "rgba(255, 255, 255, 0.1)" : "#1a1a1a";
                                }}
                            >
                                {!project.liveUrl && <svg height="18" width="18" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                                    <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/>
                                </svg>}
                                {project.liveUrl ? "Open predictor" : "View on GitHub"}
                            </a>
                        )}
                    </div>
                ))}
            </div>

            {activeGallery && (
                <EventPhotoDialog gallery={activeGallery} darkMode={darkMode} onClose={() => setActiveGallery(null)} />
            )}

            {/* Psyduck Easter Egg Animation */}
            <div style={{
                position: "fixed",
                top: psyduckPos.top,
                left: psyduckPos.left,
                transform: "translate(-50%, -50%)",
                zIndex: 9999,
                pointerEvents: "none",
                opacity: showPsyduck ? 1 : 0,
                visibility: showPsyduck ? "visible" : "hidden",
                transition: "opacity 0.4s ease-in-out, visibility 0.4s",
                // A small rounded box like a sticker popping up
                backgroundColor: "#dbe8d6", // Match the pale gameboy green background
                padding: "8px",
                borderRadius: "12px",
                boxShadow: "0 8px 30px rgba(0,0,0,0.15)",
                width: isMobile ? "140px" : "220px",
            }}>
                <img 
                    src={psyduckImg} 
                    alt="Psyduck" 
                    style={{
                        width: "100%",
                        height: "auto",
                        borderRadius: "8px",
                        objectFit: "contain",
                        transform: showPsyduck ? "rotate(3deg) scale(1)" : "rotate(-10deg) scale(0.8)",
                        transition: "transform 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275)"
                    }}
                />
            </div>

            <div style={{ marginTop: "auto", paddingTop: "2rem" }}>
                <Footer darkMode={darkMode} isHomePage={false} />
            </div>
        </div>
    );
};

export default ProjectsPage;
