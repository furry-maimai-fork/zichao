// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 furry-maimai-fork
// mods/zichao/assets.mjs
// 字潮自带字体（Muci 的 youyou-yisong.ttf）：开发时直接取同目录的 woff2，
// 发布版从 fontdata.mjs 内嵌的 base85 解出来，注册成 FontFace。

let fontPromise = null;
let installedFamily = null;

const buildTable = (alphabet) => {
    const table = new Int16Array(128).fill(-1);
    for (let i = 0; i < alphabet.length; i += 1) {
        const code = alphabet.charCodeAt(i);
        if (code < 128) table[code] = i;
    }
    return table;
};

/** base85：每 5 个字符 4 个字节，末尾不足 5 个字符时按标准补齐（n 字节 → n+1 字符）。 */
const decodeBase85 = (text, alphabet) => {
    const table = buildTable(alphabet);
    const out = new Uint8Array(Math.ceil((text.length / 5) * 4));
    let offset = 0;
    for (let i = 0; i < text.length; i += 5) {
        const end = Math.min(i + 5, text.length);
        let value = 0;
        for (let k = i; k < end; k += 1) {
            const code = text.charCodeAt(k);
            const digit = code < 128 ? table[code] : -1;
            value = value * 85 + (digit >= 0 ? digit : 84);
        }
        for (let k = end; k < i + 5; k += 1) value = value * 85 + 84;
        out[offset] = (value >>> 24) & 0xff;
        out[offset + 1] = (value >>> 16) & 0xff;
        out[offset + 2] = (value >>> 8) & 0xff;
        out[offset + 3] = value & 0xff;
        offset += 4;
    }
    const extra = (5 - (text.length % 5 || 5)) % 5;
    return out.subarray(0, offset - extra);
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
            const data = module?.default ?? module?.FONT_BASE85;
            const alphabet = module?.FONT_ALPHABET;
            if (typeof data === 'string' && data.length > 1000 && typeof alphabet === 'string' && alphabet.length === 85) {
                return await registerBytes(decodeBase85(data, alphabet), 'ZichaoYisong');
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
