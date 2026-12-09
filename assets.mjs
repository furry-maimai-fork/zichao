// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 furry-maimai-fork
// mods/zichao/assets.mjs
// 字潮自带字体（Muci 的 youyou-yisong.ttf）：开发时直接取同目录的 woff2，
// 发布版从 fontdata.mjs 内嵌的 base64 解出来，注册成 FontFace。

let fontPromise = null;
let installedFamily = null;

const BASE64 = /^[A-Za-z0-9+/=\s]+$/;

const decodeBase64 = (value) => {
    const clean = value.replace(/\s+/g, '');
    const binary = atob(clean);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return bytes;
};

const registerBytes = async (bytes, family) => {
    const blob = new Blob([bytes], { type: 'font/woff2' });
    const url = URL.createObjectURL(blob);
    try {
        const face = new FontFace(family, `url(${url})`, { display: 'block' });
        await face.load();
        document.fonts.add(face);
        installedFamily = family;
        return family;
    } finally {
        // 字体已装进 document.fonts，blob URL 可以立刻放掉。
        URL.revokeObjectURL(url);
    }
};

/**
 * 取到可用的字体族名。内嵌数据优先；开发环境（没有 fontdata.mjs）取同目录的
 * font.woff2（harness 与本地服务器能直接发这个文件）。
 */
export const loadSkinFont = async () => {
    if (fontPromise) return fontPromise;
    fontPromise = (async () => {
        try {
            const module = await import('./fontdata.mjs');
            const data = module?.default ?? module?.FONT_BASE64;
            if (typeof data === 'string' && data.length > 1000 && BASE64.test(data.slice(0, 64))) {
                return await registerBytes(decodeBase64(data), 'ZichaoYisong');
            }
        } catch {
            // 没有内嵌字体：走开发路径。
        }
        const url = new URL('./font.woff2', import.meta.url);
        const response = await fetch(url);
        if (!response.ok) throw new Error(`字潮字体加载失败：${response.status}`);
        const bytes = new Uint8Array(await response.arrayBuffer());
        return await registerBytes(bytes, 'ZichaoYisong');
    })().catch((error) => {
        console.warn('[字潮] 字体加载失败，改用系统宋体', error);
        installedFamily = null;
        return null;
    });
    return fontPromise;
};

export const skinFontFamily = () => installedFamily || 'ZichaoYisong';
