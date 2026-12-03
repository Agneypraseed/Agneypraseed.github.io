/* eslint-disable react/prop-types */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { geoDistance } from "d3-geo";
import DottedEarth from "./DottedEarth";

function Atlas({ size, radius, projection, view, data, theme }) {
    const canvas = useRef(null);
    const [atlas, setAtlas] = useState(null);
    useEffect(() => {
        let mounted = true;
        import("./routeAtlas").then(module => { if (mounted) setAtlas(module); });
        return () => { mounted = false; };
    }, []);
    useLayoutEffect(() => {
        atlas?.drawAtlas(canvas.current, size, radius, projection, view, data.visitedCountries, theme);
    }, [atlas, size, radius, projection, view, data, theme]);
    return <canvas ref={canvas} />;
}

function RouteLine({ route, projection, view, size, index, phase }) {
    const { curve, international } = route;
    const segments = international ? 48 : 12;
    const progress = (phase + index * 0.15) % 1;
    const start = phase === null ? 0 : Math.max(0, 2 * progress - 1);
    const end = phase === null ? 1 : Math.min(1, 2 * progress);
    const [startX, startY] = projection(curve(0));
    const [endX, endY] = projection(curve(1));
    const dx = endX - startX;
    const dy = endY - startY;
    const length = Math.hypot(dx, dy) || 1;
    const bend = Math.min(length * 0.18, size * 0.10);
    let path = "";
    let previous;
    let arrow;
    // Clip in geographic route order so rotating past the horizon never reverses the trail.
    for (let i = Math.floor(start * segments); i <= Math.ceil(end * segments); i++) {
        const t = Math.max(start, Math.min(end, i / segments));
        const coordinate = curve(t);
        if (geoDistance(view.center, coordinate) >= Math.PI / 2) {
            previous = null;
            continue;
        }
        const point = projection(coordinate);
        // Lift the middle of the long arc above the surface. Both ends meet their city dots.
        const lift = Math.sin(Math.PI * t) * (international ? 0.2 : curve.distance * 0.14);
        const bow = Math.sin(Math.PI * t) * bend;
        const x = point[0] + (point[0] - size / 2) * lift - dy / length * bow;
        const y = point[1] + (point[1] - size / 2) * lift + dx / length * bow;
        path += `${previous ? "L" : "M"}${x.toFixed(2)},${y.toFixed(2)}`;
        if (previous && t === 0.5) {
            const angle = Math.atan2(y - previous[1], x - previous[0]) * 180 / Math.PI;
            const scale = international || view.zoom > 3 ? 1 : 0.48;
            arrow = `translate(${x} ${y}) rotate(${angle}) scale(${scale})`;
        }
        previous = [x, y];
    }
    return (
        <g className={international ? "route-international" : "route-domestic"}>
            <path d={path} className="route-track" />
            {arrow && <path transform={arrow} d="M-3.6,-2.4 L2,0 L-3.6,2.4" className="route-arrow" />}
        </g>
    );
}

export default function RouteSurface({ size, radius, projection, view, data, theme, dotted, animate }) {
    const [phase, setPhase] = useState(0);
    useEffect(() => {
        if (!animate) return;
        let frame;
        let last = -Infinity;
        function advance(now) {
            if (now - last >= 1000 / 30) {
                last = now;
                setPhase((now % 3000) / 3000);
            }
            frame = requestAnimationFrame(advance);
        }
        frame = requestAnimationFrame(advance);
        return () => cancelAnimationFrame(frame);
    }, [animate]);
    return (
        <div className="footprints-route-surface" aria-hidden="true">
            {dotted
                ? <DottedEarth size={size} view={view} theme={theme} />
                : <Atlas {...{size, radius, projection, view, data, theme}} />}
            <svg viewBox={`0 0 ${size} ${size}`} className="footprints-flow-lines">
                {data.routes.map((route, index) => (
                    <RouteLine key={route.id} {...{ route, index, projection, view, size }} phase={animate ? phase : null} />
                ))}
            </svg>
        </div>
    );
}
