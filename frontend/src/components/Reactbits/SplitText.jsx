import { useRef, useEffect } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText as GSAPSplitText } from "gsap/SplitText";

gsap.registerPlugin(ScrollTrigger, GSAPSplitText);

const SplitText = ({
    text,
    className = "",
    delay = 100,
    duration = 0.6,
    ease = "power3.out",
    splitType = "chars",
    from = { opacity: 0, y: 40 },
    to = { opacity: 1, y: 0 },
    textAlign = "center",
    onLetterAnimationComplete,
}) => {
    const ref = useRef(null);
    const splitterRef = useRef(null);

    useEffect(() => {
        if (!ref.current || typeof window === "undefined") return;

        const el = ref.current;
        el.innerText = text;
        el.style.opacity = 0;

        const animate = () => {
            // Revert previous split if any
            if (splitterRef.current) {
                splitterRef.current.revert();
            }

            let splitter;
            try {
                splitter = new GSAPSplitText(el, {
                    type: splitType,
                    linesClass: "split-line",
                });
                splitterRef.current = splitter;
            } catch (e) {
                console.error("GSAP SplitText error:", e);
                return;
            }

            const targets =
                splitType === "lines"
                    ? splitter.lines
                    : splitType === "words"
                        ? splitter.words
                        : splitter.chars;

            gsap.set(targets, from);

            gsap.to(targets, {
                ...to,
                delay: 0.1,
                duration,
                ease,
                stagger: delay / 1000,
                onStart: () => {
                    el.style.opacity = 1;
                },
                onComplete: () => {
                    splitter.revert(); // revert only after animation if needed
                    splitterRef.current = null;
                    onLetterAnimationComplete?.();
                },
            });
        };

        const st = ScrollTrigger.create({
            trigger: el,
            start: "top 80%",
            onEnter: animate,
            onEnterBack: animate,
            toggleActions: "play none none none",
        });

        return () => {
            st.kill();
            if (splitterRef.current) splitterRef.current.revert();
        };
    }, [text]);

    return (
        <p
            ref={ref}
            className={className}
            style={{
                opacity: 0,
                textAlign,
                overflow: "hidden",
                display: "inline-block",
                whiteSpace: "normal",
                wordWrap: "break-word",
                willChange: "opacity, transform", // extra smoothness
            }}
        />
    );
};

export default SplitText;
