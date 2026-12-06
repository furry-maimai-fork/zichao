# 字潮 Word Tide

Folia / Folium 的「字潮」歌词样式：从 Muci 的 `BundledSkins/zichao/scripts/layout.js` 取排版引擎，在 Folia 里重写渲染层。每句按 16 种构图重新排成一张文字海报，逐词按真实时间涌入，配上光晕、漂移镜头、背景残影和电影黑边。

![字潮](preview.jpg)

- 模组 id：`zichao`
- 版本：1.1.1
- 作者：furry-maimai-fork（https://github.com/furry-maimai-fork）
- 权限：无。纯 client 渲染端，不联网、不读写宿主数据。
- 入口：`client.mjs` + `stage.mjs` + `layout.mjs`
- 依赖：Folium 1，Folia `>= 0.8.0`。

## 功能

- **16 种构图**：横排行、hero 独占行、侧边竖排、立柱、环绕、列阵、瀑布、弧形、单字、波浪、块面、散点、螺旋、斜排、阶梯、平缓行，按句序确定性选版。
- **逐词入场**：每个词按自己的 `start` 从指定方向涌入，hero 词更大、更亮。
- **背景残影**：上一句和下一句以超大模糊字铺在画面上下，像潮水一样在背景里换。
- **彗星与光点**：背景里持续漂过的彗星线和微小光点，可调数量。
- **电影模式**：抽离 6fps / 滞留 15fps / 经典 24fps / 纯净，配合运动模糊和上下黑边。
- **热浪**：背景色斑缓慢呼吸、扭动，像热空气。
- **翻译行**：有翻译时显示在下方。
- **光晕 / 漂移镜头 / 电影黑边**：可调强度或关闭。
- 字体使用 Folia 当前主题字体。

## 设置

- 版式复杂度：0 只排简单横排，1 使用全部 16 种构图。
- 字号、光晕、镜头漂移。
- 翻译轨开关。
- 彗星/光点数量。
- 电影模式（关闭 / 抽离 6fps / 滞留 15fps / 经典 24fps / 纯净）、黑边高度。
- 热浪强度。

## 安装

把模组文件夹 `zichao`（`mod.json` 所在的那一层）整个放进 Folia 的用户模组目录 `mods/`（Windows：`%APPDATA%\Folia\mods\`）。重载后在「设置 → 模组」里启用，再到歌词样式 / 歌词动画里选择「字潮」。

## 来源与许可

| 来源 | 作者 / 维护者 | 许可证 | 地址 |
| --- | --- | --- | --- |
| Muci：`kmgccc_player/Resources/BundledSkins/zichao/scripts/layout.js` 排版引擎 | kmgcc / Muci contributors | AGPL-3.0 | https://github.com/kmgcc/Muci |
| 本模组：Folia 渲染层与歌词适配 | furry-maimai-fork | AGPL-3.0 | https://github.com/furry-maimai-fork/zichao |

本模组整体以 **GNU Affero General Public License v3.0** 发布，许可证全文见 [LICENSE](LICENSE)。原版排版引擎版权归 Muci contributors 所有。

Muci 的完整「字潮」皮肤依赖其自有 `scene@2` 场景运行时、LUT 调色、热浪滤镜和 29MB 内置字体，这些没有搬；本模组只复用独立的排版引擎，并重写了 Folia 的渲染层。
