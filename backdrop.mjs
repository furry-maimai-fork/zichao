// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 furry-maimai-fork
// mods/zichao/backdrop.mjs
// 字潮自带背景：底色 + 两团流体雾（主题色斑）+ 暗角 + 热浪 + LUT + 颗粒。
// 对应 Muci `components/backdrop.json` 的 base / fluid / ribbons / vignette 与滤镜链。

import { createProgram } from './post.mjs';
import { cssColor } from './expr.mjs';

const VERTEX = `#version 300 es
precision highp float;
out vec2 vUv;
void main() {
    vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
    vUv = p;
    gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}
`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;

uniform vec2 uRes;
uniform float uTime;
uniform vec3 uBase;
uniform vec3 uAccent;
uniform vec3 uZone0;
uniform vec3 uZone1;
uniform vec3 uZone2;
uniform vec3 uZone3;
uniform vec3 uZone4;
uniform vec3 uZone5;
uniform float uZoneCount;
uniform float uSize;
uniform float uShare;
uniform float uGain;
uniform float uZoom;
uniform vec2 uScroll;
uniform float uVignette;
uniform vec3 uVignetteColor;
uniform float uGrain;
uniform float uGrainRate;
uniform highp sampler3D uLut;
uniform float uLutOn;
uniform float uLutAmount;
uniform float uHeat;
uniform float uHeatDistortion;
uniform float uHeatSize;
uniform float uHeatRise;

float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
}

float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
               mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}

float fbm(vec2 p) {
    float value = 0.0;
    float amplitude = 0.5;
    for (int i = 0; i < 4; i++) {
        value += amplitude * noise(p);
        p *= 2.07;
        amplitude *= 0.5;
    }
    return value;
}

vec3 fogZone(vec2 p, float seed, vec3 color, float weight, float sizeK) {
    vec2 center = vec2(
        sin(uTime * (0.031 + 0.017 * seed) + seed * 6.28),
        cos(uTime * (0.027 + 0.013 * seed) + seed * 4.71)
    ) * 0.42;
    vec2 q = p - center;
    q.x *= 0.82 + 0.3 * seed;
    float d = length(q) / max(0.05, uSize * sizeK);
    float blob = exp(-d * d * 2.4) * weight;
    return color * blob;
}

void main() {
    vec2 uv = vUv;
    vec2 aspect = vec2(uRes.x / max(1.0, uRes.y), 1.0);
    vec2 p = (uv - 0.5) * aspect * 1.35 / max(0.2, uZoom) + uScroll;

    vec3 color = uBase;

    // 色斑：六个慢速移动的雾团，颜色取自主题色板。
    float field = 0.0;
    vec3 zoneColor = vec3(0.0);
    vec3 zones[6];
    zones[0] = uZone0; zones[1] = uZone1; zones[2] = uZone2;
    zones[3] = uZone3; zones[4] = uZone4; zones[5] = uZone5;
    for (int i = 0; i < 6; i++) {
        if (float(i) >= uZoneCount) break;
        float seed = float(i) * 1.37 + 0.2;
        vec3 contribution = fogZone(p, seed, zones[i], 1.0, 0.75 + 0.55 * hash(vec2(seed, 3.7)));
        zoneColor += contribution;
        field += dot(contribution, vec3(0.333));
    }
    color += zoneColor * uGain * (0.55 + 0.75 * uShare);

    // 丝带：两条更细更亮、迎向强调色的雾。
    vec2 ribbonP = p * vec2(1.5, 0.7) + vec2(uTime * 0.012, -uTime * 0.008);
    float ribbon = fbm(ribbonP * 1.3 + 4.0) * fbm(ribbonP * 2.1 - 2.0);
    float ribbonMask = smoothstep(0.18, 0.62, ribbon);
    color += uAccent * ribbonMask * uGain * 0.12;

    // 整体流动的细雾，避免色块边界太整齐。
    float drift = fbm(p * 2.6 + vec2(uTime * 0.015, uTime * 0.006));
    color += (drift - 0.5) * 0.035;

    // 热浪：背景也被扭曲。
    if (uHeat > 0.001) {
        vec2 heatUv = uv * uRes / max(1.0, uHeatSize);
        float rise = uTime * uHeatRise / max(1.0, uHeatSize);
        float n = fbm(heatUv + vec2(0.0, -rise));
        color += (n - 0.5) * uHeat * 0.06;
    }

    // 暗角
    float radius = length((uv - 0.5) * aspect) / 0.565;
    float vignette = smoothstep(0.42, 1.0, radius) * uVignette;
    color = mix(color, uVignetteColor, clamp(vignette, 0.0, 0.95));

    if (uLutOn > 0.5 && uLutAmount > 0.001) {
        vec3 graded = texture(uLut, clamp(color, 0.0, 1.0)).rgb;
        color = mix(color, graded, uLutAmount);
    }
    float grain = hash(gl_FragCoord.xy + floor(uTime * max(1.0, uGrainRate)) * 19.0) - 0.5;
    color += grain * uGrain;

    outColor = vec4(color, 1.0);
}
`;

export const createBackdrop = (canvas) => {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, premultipliedAlpha: false });
    if (!gl) return { setSize() {}, render() {} };
    const program = createProgram(gl, FRAGMENT);
    const locations = {};
    const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < count; i += 1) {
        const info = gl.getActiveUniform(program, i);
        if (info) locations[info.name] = gl.getUniformLocation(program, info.name);
    }
    let lutTexture = null;
    let lutSize = 0;
    const fallbackLut = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_3D, fallbackLut);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGB8, 1, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255]));
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    const setLut = (data) => {
        if (!data || (lutTexture && lutSize === data.size)) return;
        if (lutTexture) gl.deleteTexture(lutTexture);
        const texture = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_3D, texture);
        gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
        gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGB8, data.size, data.size, data.size, 0, gl.RGB, gl.UNSIGNED_BYTE, data.bytes);
        gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE);
        lutTexture = texture;
        lutSize = data.size;
    };

    const colorToRgb = (color) => {
        const match = /rgba?\(([^)]+)\)/.exec(cssColor(color));
        if (!match) return [0, 0, 0];
        const parts = match[1].split(',').map(Number);
        return [parts[0] / 255, parts[1] / 255, parts[2] / 255];
    };

    return {
        setSize(w, h) {
            canvas.width = Math.max(2, Math.round(w));
            canvas.height = Math.max(2, Math.round(h));
            gl.viewport(0, 0, canvas.width, canvas.height);
        },
        render({ runtime, bag, theme, params, width, height, stageW, stageH, stageMin, time, dt, lut }) {
            const set = (name, value) => {
                const location = locations[name];
                if (location === undefined || location === null) return;
                if (typeof value === 'number') gl.uniform1f(location, value);
                else if (Array.isArray(value) && value.length === 2) gl.uniform2f(location, value[0], value[1]);
                else if (Array.isArray(value) && value.length === 3) gl.uniform3f(location, value[0], value[1], value[2]);
            };
            gl.viewport(0, 0, canvas.width, canvas.height);
            gl.useProgram(program);
            if (lut) setLut(lut);

            const bgK = clampNumber(Number(params.bgBrightness) || 1.2, 0.1, 4);
            const baseColor = theme.artBackgroundPrimary;
            set('uRes', [canvas.width, canvas.height]);
            set('uTime', time);
            set('uBase', colorToRgb(adjustLightness(baseColor, clampNumber(0.035 * bgK, 0, 0.35))));
            const accent = theme.accent;
            const accentColor = colorToRgb({ ...accent, lightness: clampNumber(0.25 * bgK, 0, 0.8) });
            set('uAccent', colorToRgb({ ...accent, lightness: clampNumber(0.5 * bgK, 0, 0.95) }));

            const swatches = (theme.artSwatches || []).slice(0, 6);
            const mixToward = (color, target, amount) => ({
                lightness: color.lightness + (target.lightness - color.lightness) * amount,
                chroma: color.chroma + (target.chroma - color.chroma) * amount,
                hue: color.hue,
                alpha: 1,
            });
            const baseDark = adjustLightness(baseColor, 0.04);
            for (let i = 0; i < 6; i += 1) {
                const swatch = swatches[i % Math.max(1, swatches.length)] || accent;
                const muted = mixToward({ ...swatch, lightness: clampNumber(0.16 * bgK, 0, 0.5) }, baseDark, 0.35);
                set(`uZone${i}`, colorToRgb(muted));
            }
            set('uZoneCount', Math.max(1, Math.min(6, Number(params.bgColors) || 6)));
            set('uSize', Math.max(0.12, (Number(params.bgZoneSize) || 0.75) * 0.75));
            set('uShare', clampNumber(Number(params.bgZoneShare) || 0.5, 0, 1));
            set('uGain', 1.05 * clampNumber(bgK, 0.3, 2.5));
            set('uZoom', bgZoomFactor(bag));
            set('uScroll', [scrollX(bag, stageMin), scrollY(bag, stageMin)]);
            set('uVignette', clampNumber(0.9 * (Number(params.vignette) || 0) / Math.max(0.5, bgK), 0, 1));
            set('uVignetteColor', colorToRgb(adjustLightness(baseColor, 0.02)));
            set('uGrain', clampNumber((bag.get('grain') ?? 0) * 1.0, 0, 0.2));
            set('uGrainRate', clampNumber(Number(params.grainRate) || 6, 1, 24));
            set('uLutOn', lut ? 1 : 0);
            set('uLutAmount', clampNumber((Number(params.lutAmount) || 0) * (Number(params.bgLUTAmount) ?? 0.8), 0, 1));
            const heat = bag.get('heat') ?? 0;
            set('uHeat', heat > 0 ? 1 : 0);
            set('uHeatDistortion', clampNumber(Number(params.heatDistortion) || 0, 0, 40) * (stageMin / 900));
            set('uHeatSize', Math.max(1, (Number(params.heatSize) || 100) * (stageMin / 900)));
            set('uHeatRise', (Number(params.heatRise) || 80) * (stageMin / 900));
            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_3D, lutTexture || fallbackLut);
            const lutLocation = locations.uLut;
            if (lutLocation) gl.uniform1i(lutLocation, 0);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
        },
    };
};

const clampNumber = (value, lo, hi) => Math.min(hi, Math.max(lo, Number.isFinite(value) ? value : lo));

const adjustLightness = (color, lightness) => ({ ...color, lightness });

const bgZoomFactor = (bag) => {
    const zoom = bag.get('bgZoom') ?? 1;
    const breath = bag.get('gapBreathZoom') ?? 1;
    return Math.max(0.2, zoom * (1 + 0.6 * (breath - 1)));
};

const scrollX = (bag, stageMin) => ((bag.get('scrollX') ?? 0) * 0.6) / Math.max(1, stageMin);
const scrollY = (bag, stageMin) => ((bag.get('bgScrollY') ?? 0) * 0.6) / Math.max(1, stageMin);
