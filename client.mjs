// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 furry-maimai-fork
// mods/zichao/client.mjs
import { mountZichao } from './stage.mjs';

const settings = [
    {
        key: 'complexity',
        type: 'number',
        label: { 'zh-CN': '版式复杂度', en: 'Layout complexity' },
        description: { 'zh-CN': '0 只排横排简单行，1 使用全部 16 种构图。', en: '0 keeps simple horizontal rows; 1 uses all 16 compositions.' },
        min: 0,
        max: 1,
        step: 0.05,
        defaultValue: 1,
    },
    {
        key: 'fontScale',
        type: 'number',
        label: { 'zh-CN': '字号', en: 'Size' },
        description: { 'zh-CN': '整句排版整体缩放。', en: 'Scales the whole line composition.' },
        min: 0.7,
        max: 1.4,
        step: 0.05,
        defaultValue: 1,
    },
    {
        key: 'glow',
        type: 'number',
        label: { 'zh-CN': '光晕', en: 'Glow' },
        description: { 'zh-CN': '当前句的发光强度。', en: 'Glow strength of the active line.' },
        min: 0,
        max: 2,
        step: 0.05,
        defaultValue: 1,
    },
    {
        key: 'camera',
        type: 'boolean',
        label: { 'zh-CN': '镜头漂移', en: 'Camera drift' },
        description: { 'zh-CN': '画面缓慢呼吸式移动。', en: 'Slow breathing camera movement.' },
        defaultValue: true,
    },
    {
        key: 'cinema',
        type: 'boolean',
        label: { 'zh-CN': '电影黑边', en: 'Cinema bars' },
        description: { 'zh-CN': '上下加黑边，模拟宽银幕。', en: 'Add top and bottom bars for a widescreen look.' },
        defaultValue: false,
    },
    {
        key: 'cinemaBars',
        type: 'number',
        label: { 'zh-CN': '黑边高度', en: 'Bar height' },
        description: { 'zh-CN': '黑边占画面高度的百分比。', en: 'Bar height as a percentage of the viewport.' },
        min: 2,
        max: 18,
        step: 1,
        defaultValue: 10,
    },
];

/** @param {import('../../mods/folium').FoliumClientApi} folium */
export default function activate(folium) {
    folium.registries.visualizers.register({
        id: 'zichao',
        label: { 'zh-CN': '字潮', en: 'Word Tide' },
        order: 63,
        mount: (container, ctx) => mountZichao(container, ctx, folium),
        settings,
    });
}
