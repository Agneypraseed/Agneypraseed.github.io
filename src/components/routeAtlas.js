import { geoGraticule, geoPath } from "d3-geo";
import { feature, mesh } from "topojson-client";
import world from "world-atlas/countries-50m.json";
const land = feature(world, world.objects.land);
const borders = mesh(world, world.objects.countries, (a, b) => a !== b);
const countries = feature(world, world.objects.countries).features;
const worldGrid = geoGraticule()();
const localGrid = geoGraticule().step([2, 2])();
const palette = {
    light: {
        water: "#fafbfc", land: "#ebedef", visited: "#cfdae5", border: "#ffffff",
        grid: "#a6b7c42b", outline: "#ccd5dd", route: "#5b82a5",
    },
    dark: {
        water: "#202730", land: "#353e4a", visited: "#495e74", border: "#738497",
        grid: "#98adc630", outline: "#59697a", route: "#a0c0db",
    },
};

export function drawAtlas(canvas, size, radius, projection, view, visitedCountries, theme) {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const pixels = Math.round(size * ratio);
    if (canvas.width !== pixels || canvas.height !== pixels) {
        canvas.width = pixels;
        canvas.height = pixels;
    }
    const context = canvas.getContext("2d");
    if (!context) return;

    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, size, size);
    const path = geoPath(projection, context);
    const colors = palette[theme];
    const center = size / 2;
    context.save();
    context.beginPath();
    context.arc(center, center, radius, 0, Math.PI * 2);
    context.clip();
    context.fillStyle = colors.water;
    context.fillRect(0, 0, size, size);

    const highlights = {
        type: "FeatureCollection",
        features: countries.filter(country => visitedCountries.has(country.properties.name)),
    };
    for (const [geometry, fill] of [[land, colors.land], [highlights, colors.visited]]) {
        context.beginPath();
        path(geometry);
        context.fillStyle = fill;
        context.fill();
    }

    for (const [geometry, stroke, width] of [
        [borders, colors.border, 0.8],
        [view.zoom > 4 ? localGrid : worldGrid, colors.grid, 0.75],
    ]) {
        context.beginPath();
        path(geometry);
        context.strokeStyle = stroke;
        context.lineWidth = width;
        context.stroke();
    }

    context.restore();

    context.beginPath();
    context.arc(center, center, radius, 0, Math.PI * 2);
    context.strokeStyle = colors.outline;
    context.lineWidth = 1;
    context.stroke();
}
