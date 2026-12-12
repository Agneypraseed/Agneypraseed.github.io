import { useEffect, useRef, useCallback } from "react";
import useIsMobile from "../hooks/useIsMobile";

const TRAIL_COUNT = 8;
const TRAIL_DECAY = 0.7; // opacity multiplier per dot

const CursorTrail = () => {
    const dotsRef = useRef([]);
    const mouseRef = useRef({ x: -100, y: -100 });
    const positionsRef = useRef(
        Array.from({ length: TRAIL_COUNT }, () => ({ x: -100, y: -100 }))
    );
    const rafRef = useRef(null);
    const containerRef = useRef(null);
    const { isMobile } = useIsMobile();

    const animate = useCallback(() => {
        const positions = positionsRef.current;
        const dots = dotsRef.current;

        // Lead dot follows mouse directly
        positions[0].x += (mouseRef.current.x - positions[0].x) * 0.3;
        positions[0].y += (mouseRef.current.y - positions[0].y) * 0.3;

        // Each subsequent dot follows the one ahead of it
        for (let i = 1; i < TRAIL_COUNT; i++) {
            positions[i].x += (positions[i - 1].x - positions[i].x) * 0.2;
            positions[i].y += (positions[i - 1].y - positions[i].y) * 0.2;
        }

        for (let i = 0; i < TRAIL_COUNT; i++) {
            const dot = dots[i];
            if (!dot) continue;
            dot.style.transform = `translate(${positions[i].x}px, ${positions[i].y}px)`;
        }

        const tail = positions[TRAIL_COUNT - 1];
        const distance = Math.hypot(tail.x - mouseRef.current.x, tail.y - mouseRef.current.y);
        rafRef.current = distance > 0.1 ? requestAnimationFrame(animate) : null;
    }, []);

    useEffect(() => {
        if (isMobile) return;
        const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
        const container = containerRef.current;

        const onMouseMove = (e) => {
            mouseRef.current.x = e.clientX;
            mouseRef.current.y = e.clientY;
            if (rafRef.current === null) rafRef.current = requestAnimationFrame(animate);
        };

        const stop = () => {
            window.removeEventListener("mousemove", onMouseMove);
            cancelAnimationFrame(rafRef.current);
            rafRef.current = null;
            container.style.display = "none";
        };
        const syncMotion = () => {
            if (motion.matches) return stop();
            container.style.display = "block";
            window.addEventListener("mousemove", onMouseMove, { passive: true });
        };
        syncMotion();
        motion.addEventListener("change", syncMotion);
        return () => {
            motion.removeEventListener("change", syncMotion);
            stop();
        };
    }, [animate, isMobile]);

    if (isMobile) return null;

    return (
        <div
            ref={containerRef}
            style={{
                position: "fixed",
                top: 0,
                left: 0,
                width: "100%",
                height: "100%",
                pointerEvents: "none",
                zIndex: 9999,
                display: "none",
            }}
            aria-hidden="true"
        >
            {Array.from({ length: TRAIL_COUNT }, (_, i) => {
                const opacity = Math.pow(TRAIL_DECAY, i) * 0.5; // Slightly boosted for visibility
                const size = Math.max(3, 6 - i * 0.4);
                return (
                    <div
                        key={i}
                        ref={(el) => {
                            if (el) dotsRef.current[i] = el;
                        }}
                        style={{
                            position: "absolute",
                            top: 0,
                            left: 0,
                            transform: "translate(-100px, -100px)",
                            width: size,
                            height: size,
                            backgroundColor: "#dc2626",
                            borderRadius: "50%",
                            opacity,
                            marginLeft: -size / 2,
                            marginTop: -size / 2,
                            willChange: "transform",
                        }}
                    />
                );
            })}
        </div>
    );
};

export default CursorTrail;
