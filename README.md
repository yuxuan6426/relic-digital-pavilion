# 吉金 · 窑火 · 瑞兽 —— 3D 数字文物在线展台

面向**博物馆线下横屏触控大屏（Kiosk）**与**手机在线云展馆（Mobile H5）**构建的双端自适应三维文物数字雅集。

[访问完整在线展台](https://relic.yuxuan.wiki/) · [展品素材许可与署名](THIRD_PARTY_ASSETS.md)

## 核心亮点

- **五件馆藏遗珍学术正名与人文导赏**：彻底告别生硬机翻与百科套话，基于巴黎赛努奇亚洲艺术博物馆（Musée Cernuschi）与美国明尼阿波利斯艺术博物馆（Mia）馆藏档案撰写有温度的策展手记、器物档案与 15 处微观看点。
- **物理级 PBR 渲染与消光聚光美学**：完整启用 4K/8K 金属度、粗糙度、环境光遮蔽与法线贴图（含凹凸高度图离线转法线与卡隆窑雨云青釉清漆层 `clearcoat`），配合程序化博物馆柔光箱 IBL 与玄石泥金底座。
- **特色策展交互**：
  - **M.C. 440 西周青铜罍「器盖合璧」**：支持将原本分离的 17 号器盖与 20 号尊身同台精准扣合，并支持 0%–100% 无级拆解观察子母止口。
  - **「观物侧光手电」（Raking Light）**：实时调节低角度斜射聚光方位与仰角（或开启随指探照），凸显饕餮臣字目与团龙铲地浮雕的刀路层次。
  - **3D 表面微观看点锚点**：基于真实网格表面法线采样定位，背面自动半透明消隐，点选平滑推镜特写。
  - **展馆大屏无人值守自动巡展（Attract Mode）**：闲置 60 秒或手动开启后自动环绕巡礼五件文物与核心细节，任意触控即刻恢复自由把玩。
- **双精度压缩 GLB + 展馆大屏「8K 原片无损」三档体系**：
  - **展馆大屏「8K 原片无损」档（Kiosk Raw Original）**：在桌面或展馆大屏按需加载未减面的 **60 万三角面原始 `.obj` + `8192×8192` 全通道无损贴图**，开启 16× 各向异性过滤与超近微距镜头下限，并内置 LRU 显存常驻缓存，二次切换瞬时响应。
  - **展馆标准高清档（`*-hd.glb`）**与**手机秒开轻量档（`*-mobile.glb`）**：仓库内附五件展品的两套 GLB。手机端默认加载轻量档。

## 快速运行与部署

使用 Node.js 22 或更新版本。克隆后可直接预览五件展品。

```bash
npm ci
npm run dev
```

使用 `npm run build` 将网页、高清和移动端模型构建到 `dist/`，再用 `npm run preview` 预览。

## 8K 原片与素材重建

```bash
npm run fetch:assets
npm run build:kiosk
npm run preview
```

`fetch:assets` 从 [v1.0.0 Release](https://github.com/yuxuan6426/relic-digital-pavilion/releases/tag/v1.0.0) 下载约 630 MB 文件，按项目目录还原并逐个校验 SHA-256。已校验的本地文件可直接复用。

`build:kiosk` 默认用目录链接将原片挂载到 `dist/`。若部署工具只上传实际文件，可在 `npm run build -- --mode kiosk` 后运行 `node scripts/link-raw-kiosk.mjs --copy`，再部署 `dist/`。

开发时若要从原片重新生成 GLB，请在 Python 3 环境中安装 Pillow 和 NumPy，然后运行 `npm run build:assets`。可用环境变量 `RELIC_PYTHON` 指定解释器。

## 许可

项目代码使用 [Apache License 2.0](LICENSE)。展品扫描、纹理和衍生模型使用各自的 CC0 1.0 或 CC BY 4.0 许可。来源、署名和处理说明见 [展品素材许可](THIRD_PARTY_ASSETS.md)。
