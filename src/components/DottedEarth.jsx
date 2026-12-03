/* eslint-disable react/prop-types */
import { useLayoutEffect, useRef } from "react";
import { geoEquirectangular, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import land from "world-atlas/land-110m.json";
import { routeRadiusRatio } from "./routeGlobeView";

const radians = Math.PI / 180;
let landDots;

function sampleLand() {
    // Sample a rectangular land mask once, then rotate the same points with the camera.
    const mask = document.createElement("canvas");
    mask.width = 720;
    mask.height = 360;
    const ctx = mask.getContext("2d");
    const map = geoEquirectangular().scale(360 / Math.PI).translate([360, 180]);
    geoPath(map, ctx)(feature(land, land.objects.land));
    ctx.fill();
    const pixels = ctx.getImageData(0, 0, mask.width, mask.height).data;
    const points = [];
    const count = 24000;
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < count; i++) {
        const north = 1 - 2 * (i + 0.5) / count;
        const longitude = (i * goldenAngle) % (2 * Math.PI) - Math.PI;
        const x = Math.floor(360 + longitude * 360 / Math.PI);
        const y = Math.floor(180 - Math.asin(north) * 360 / Math.PI);
        if (pixels[(y * mask.width + x) * 4 + 3] < 128) continue;
        const horizontal = Math.sqrt(1 - north * north);
        points.push([horizontal * Math.cos(longitude), horizontal * Math.sin(longitude), north]);
    }
    return points;
}

export default function DottedEarth({ size, view, theme }) {
    const canvas = useRef(null);
    useLayoutEffect(() => {
        landDots ??= sampleLand();
        const el = canvas.current;
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        const pixels = Math.round(size * ratio);
        if (el.width !== pixels || el.height !== pixels) el.width = el.height = pixels;
        const ctx = el.getContext("2d");
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        ctx.clearRect(0, 0, size, size);
        const mid = size / 2;
        const r = size * routeRadiusRatio * view.zoom;
        const dark = theme === "dark";
        const water = ctx.createRadialGradient(mid-r*0.3, mid-r*0.34, r*0.08, mid, mid, r);
        water.addColorStop(0, dark ? "#354052" : "#ffffff");
        water.addColorStop(0.82, dark ? "#263343" : "#f4f3f0");
        water.addColorStop(1, dark ? "#192430" : "#e4e6e8");
        ctx.fillStyle = water;
        ctx.beginPath();
        ctx.arc(mid, mid, r, 0, 2 * Math.PI);
        ctx.fill();

        const [lng, lat] = view.center.map(degrees => degrees * radians);
        const cl = Math.cos(lng), sl = Math.sin(lng), ct = Math.cos(lat), st = Math.sin(lat);
        ctx.fillStyle = dark ? "#96a9b9" : "#74818c";
        ctx.beginPath();
        for (const [x, y, z] of landDots) {
            const forward = cl*x + sl*y;
            const depth = ct*forward + st*z;
            if (depth <= 0) continue;
            const px = mid + r * (cl*y - sl*x);
            const py = mid - r * (ct*z - st*forward);
            const dot = r * 0.0048 * Math.sqrt(depth);
            ctx.moveTo(px + dot, py);
            ctx.arc(px, py, dot, 0, 2 * Math.PI);
        }
        ctx.fill();
    }, [size, view, theme]);
    return <canvas ref={canvas} aria-hidden="true" />;
}
