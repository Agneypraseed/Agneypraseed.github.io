import { useRef, useEffect } from "react";
import Typed from "typed.js";
import "./TypedText.css";

const TypedText = ({ strings, startDelay, typeSpeed, backSpeed, backDelay, loop, cursorChar }) => {
    const typedRef = useRef(null);

    useEffect(() => {
        const element = typedRef.current;
        // Typed automatically includes the element's initial text in its rotation.
        const [initialText, ...remaining] = strings;
        const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
        let typed;
        const syncMotion = () => {
            typed?.destroy();
            typed = null;
            element.textContent = initialText;
            if (motion.matches || !remaining.length) return;

            typed = new Typed(element, {
                strings: remaining,
                startDelay,
                typeSpeed,
                backSpeed,
                backDelay,
                loop,
                cursorChar,
                showCursor: Boolean(cursorChar),
            });
        };

        syncMotion();
        motion.addEventListener("change", syncMotion);
        return () => {
            motion.removeEventListener("change", syncMotion);
            typed?.destroy();
        };
    }, [strings, startDelay, typeSpeed, backSpeed, backDelay, loop, cursorChar]);

    return <span ref={typedRef}>{strings[0]}</span>;
};

export default TypedText;
