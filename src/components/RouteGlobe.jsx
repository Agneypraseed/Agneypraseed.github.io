/* eslint-disable react/prop-types */
import { useEffect, useMemo, useRef, useState } from "react";
import { geoCentroid, geoDistance, geoInterpolate } from "d3-geo";
import RouteSurface from "./RouteSurface";
import GlobePlaceReadout from "./GlobePlaceReadout";
import { createRouteProjection, rotateRouteView, routeRadiusRatio, zoomRouteView } from "./routeGlobeView";

const degreesPerRadian = 180 / Math.PI;
const resumeDelayMs = 800;

function centerOnCities(cities) {
    if (!cities.length) return [10, 35];
    const coordinates = cities.map((city) => city.coordinates);
    const centroid = geoCentroid({ type: "MultiPoint", coordinates });
    return centroid.every(Number.isFinite) ? centroid : coordinates[0];
}

function localPoint(element, event) {
    const bounds = element.getBoundingClientRect();
    return [event.clientX - bounds.left, event.clientY - bounds.top];
}

const distanceBetween = ([x, y], [otherX, otherY]) => Math.hypot(x - otherX, y - otherY);
const midpoint = ([x, y], [otherX, otherY]) => [(x + otherX) / 2, (y + otherY) / 2];

function RouteGlobe({ darkMode, locations, routes, onLocationClick, onClearLocation, selectedLocation }) {
    const data = useMemo(() => {
        const cities = locations.map(({ lat, lng, ...location }) => ({ ...location, coordinates: [lng, lat] }));
        const byName = new Map(cities.map((city) => [city.location, city]));
        const visitedCountries = new Set(cities.map((city) => city.country));
        return {
            cities,
            visitedCountries,
            routes: routes.map(([from, to]) => {
                const origin = byName.get(from);
                const destination = byName.get(to);
                return {
                    id: from + to,
                    curve: geoInterpolate(origin.coordinates, destination.coordinates),
                    international: origin.country !== destination.country,
                };
            }),
            world: { center: centerOnCities(cities), zoom: 1 },
        };
    }, [locations, routes]);

    const [view, setView] = useState(data.world);
    const [size, setSize] = useState(0);
    const [hoveredLocation, setHoveredLocation] = useState(null);
    const [focusedLocation, setFocusedLocation] = useState(null);
    const stage = useRef(null);
    const resumeAfter = useRef(0);
    const [visible, setVisible] = useState(false);
    const [reducedMotion, setReducedMotion] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
    const dotted = view.zoom < 2.6;
    const pointers = useRef(new Map());
    const gesture = useRef(null);
    const radius = size * routeRadiusRatio;
    const theme = darkMode ? "dark" : "light";

    useEffect(() => {
        const observer = new ResizeObserver(([entry]) => {
            setSize(Math.round(entry.contentRect.width));
        });
        observer.observe(stage.current);
        return () => observer.disconnect();
    }, []);

    const projection = useMemo(() => createRouteProjection(view, size), [size, view]);
    const center = useMemo(() => [size / 2, size / 2], [size]);
    const visibleCities = useMemo(() => size ? data.cities.flatMap((city) => {
        if (geoDistance(view.center, city.coordinates) >= Math.PI / 2) return [];
        const position = projection(city.coordinates);
        return distanceBetween(position, center) < radius - 2 ? [{ ...city, position }] : [];
    }) : [], [center, data, projection, radius, size, view.center]);
    const previewedLocation = hoveredLocation ??
        (visibleCities.some((city) => city.location === focusedLocation) ? focusedLocation : null);

    useEffect(() => {
        const motion = matchMedia("(prefers-reduced-motion: reduce)");
        const updateMotion = () => setReducedMotion(motion.matches);
        motion.addEventListener("change", updateMotion);
        const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
        observer.observe(stage.current);
        return () => {
            observer.disconnect();
            motion.removeEventListener("change", updateMotion);
        };
    }, []);

    useEffect(() => {
        if (reducedMotion || !visible || focusedLocation) return;
        // Orbit in longitude and gently vary latitude around the starting tilt.
        let frame;
        let last = 0;
        let elapsed = 0;
        const tick = (now) => {
            if (last && now - last >= 32) {
                const previous = elapsed;
                const seconds = Math.min(now - last, 80) / 1000;
                if (!gesture.current && now >= resumeAfter.current) {
                    elapsed += seconds;
                    const tilt = 9 * (Math.sin(elapsed / 13) - Math.sin(previous / 13));
                    setHoveredLocation(null);
                    setView(current => rotateRouteView(current, seconds * 4 / current.zoom, tilt / current.zoom));
                }
                last = now;
            }
            if (!last) last = now;
            frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
    }, [reducedMotion, focusedLocation, visible]);

    useEffect(() => {
        const element = stage.current;
        const zoomWithWheel = (event) => {
            if (!event.deltaY || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
            const anchor = localPoint(element, event);
            if (distanceBetween(anchor, center) >= radius) return;
            if (view.zoom === 1 && event.deltaY > 0 && !event.ctrlKey) return;

            event.preventDefault();
            resumeAfter.current = performance.now() + resumeDelayMs;
            const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? size : 1;
            const delta = Math.max(-400, Math.min(400, event.deltaY * unit));
            const factor = Math.exp(-delta * 0.002);
            setHoveredLocation(null);
            setView((current) => zoomRouteView(current, size, current.zoom * factor, anchor));
        };
        element.addEventListener("wheel", zoomWithWheel, { passive: false });
        return () => element.removeEventListener("wheel", zoomWithWheel);
    }, [center, radius, size, view.zoom]);

    // At world scale nearby markers can overlap. Pick the closest location to the pointer.
    const cityAt = (point) => {
        if (distanceBetween(point, center) >= radius) return null;
        let closest = null;
        let nearestDistance = 15;
        for (const city of visibleCities) {
            const distance = distanceBetween(point, city.position);
            if (distance < nearestDistance) {
                closest = city.location;
                nearestDistance = distance;
            }
        }
        return closest;
    };

    const startGesture = (currentView, moved) => {
        const [first, second] = pointers.current.values();
        if (!first) {
            gesture.current = null;
            return;
        }
        gesture.current = {
            view: currentView,
            latest: currentView,
            first,
            moved,
            pinch: second ? {
                distance: Math.max(1, distanceBetween(first, second)),
                anchor: midpoint(first, second),
            } : null,
        };
    };

    const handlePointerDown = (event) => {
        if (event.button !== 0 || pointers.current.size >= 2) return;
        const point = localPoint(event.currentTarget, event);
        if (distanceBetween(point, center) >= radius) return;
        pointers.current.set(event.pointerId, point);
        startGesture(gesture.current?.latest ?? view, pointers.current.size > 1);
        event.currentTarget.setPointerCapture(event.pointerId);
    };

    const handlePointerMove = (event) => {
        const point = localPoint(event.currentTarget, event);
        resumeAfter.current = performance.now() + resumeDelayMs;
        if (!pointers.current.has(event.pointerId)) {
            if (!gesture.current && event.pointerType !== "touch") setHoveredLocation(cityAt(point));
            return;
        }

        pointers.current.set(event.pointerId, point);
        const active = gesture.current;
        if (!active.moved && distanceBetween(point, active.first) < 4) return;
        active.moved = true;
        setHoveredLocation(null);

        if (active.pinch) {
            const [first, second] = pointers.current.values();
            const scale = distanceBetween(first, second) / active.pinch.distance;
            active.latest = zoomRouteView(active.view, size, active.view.zoom * scale, active.pinch.anchor);
        } else {
            const degreesPerPixel = degreesPerRadian / (radius * active.view.zoom);
            const longitudeScale = Math.max(0.2, Math.cos(active.view.center[1] / degreesPerRadian));
            active.latest = rotateRouteView(active.view,
                (active.first[0] - point[0]) * degreesPerPixel / longitudeScale,
                (point[1] - active.first[1]) * degreesPerPixel);
        }
        setView(active.latest);
    };

    const finishPointer = (event, select) => {
        if (!pointers.current.delete(event.pointerId)) return;
        resumeAfter.current = performance.now() + resumeDelayMs;
        const active = gesture.current;
        startGesture(active.latest, true);
        if (pointers.current.size) return;

        const location = select ? cityAt(localPoint(event.currentTarget, event)) : null;
        setHoveredLocation(event.pointerType === "touch" ? null : location);
        if (location && !active.moved) onLocationClick(location);
    };

    const handleKeyDown = (event) => {
        if (event.target !== event.currentTarget || event.ctrlKey || event.metaKey) return;
        const direction = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[event.key];
        if (direction) {
            event.preventDefault();
            resumeAfter.current = performance.now() + resumeDelayMs;
            setView((current) => rotateRouteView(current, direction[0] * 12 / current.zoom, direction[1] * 12 / current.zoom));
        } else if (event.key === "+" || event.key === "=" || event.key === "-") {
            event.preventDefault();
            resumeAfter.current = performance.now() + resumeDelayMs;
            setView((current) => zoomRouteView(current, size, current.zoom * (event.key === "-" ? 0.8 : 1.25)));
        }
    };

    return (
        <section className="footprints-route-map" data-theme={theme} aria-label="Routes globe">
            <div
                ref={stage}
                className="footprints-route-stage"
                data-overview={view.zoom < 4}
                data-hovering-city={Boolean(hoveredLocation)}
                role="group"
                aria-label="Drag or use arrow keys to rotate. Scroll, pinch, or use Plus and Minus to zoom."
                tabIndex={0}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={(event) => finishPointer(event, true)}
                onPointerCancel={(event) => finishPointer(event, false)}
                onLostPointerCapture={(event) => finishPointer(event, false)}
                onPointerLeave={() => setHoveredLocation(null)}
                onKeyDown={handleKeyDown}
            >
                {size > 0 && (
                    <RouteSurface size={size} radius={radius} projection={projection} view={view}
                        data={data} theme={theme} dotted={dotted}
                        animate={visible && !reducedMotion} />
                )}
                {visibleCities.map(({ location, hasPhotos, position: [left, top] }) => (
                    <button
                        key={location}
                        type="button"
                        className="footprints-route-dot"
                        style={{ left, top }}
                        data-previewed={previewedLocation === location}
                        aria-label={`${hasPhotos ? "Show photos from" : "Select"} ${location}`}
                        aria-pressed={selectedLocation === location}
                        onClick={() => onLocationClick(location)}
                        onFocus={() => setFocusedLocation(location)}
                        onBlur={() => setFocusedLocation(null)}
                    />
                ))}
            </div>
            <GlobePlaceReadout
                darkMode={darkMode}
                location={previewedLocation ?? selectedLocation}
                onClear={selectedLocation ? onClearLocation : undefined}
            />
        </section>
    );
}

export default RouteGlobe;
