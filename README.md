# 腳背上的冬天 — Warm Feet

帝企鵝寶寶的 3D 瀏覽器體驗（手機與桌機皆可玩）。

## 需求

- Node 24 與 npm 12（執行 `nvm use` 切換，見 `.nvmrc`）

## 指令

- `npm install`：安裝相依套件
- `npm run dev`：啟動開發伺服器
- `npm run build`：型別檢查並打包到 `dist/`
- `npm run preview`：預覽打包結果
- `npm run typecheck`：型別檢查
- `npm run lint`：ESLint 檢查
- `npm run format`：Prettier 格式化

## 用手機開啟開發伺服器

1. 手機與電腦連到同一個區域網路（Wi-Fi）。
2. 執行 `npm run dev`，終端機會顯示 `Network:` 網址（例如 `http://192.168.x.x:5173/`）。
3. 在手機瀏覽器輸入該網址即可。
