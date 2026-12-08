# BibleDaily — 晨光聖經標誌

2026-10-29，依照「重新畫一個比較符合這個應用的 logo」重畫的原創向量識別。

展開的實心經頁代表讀經；上方晨光圓形代表每日重新開始；圓形中的留白拉丁十字明確連結基督信仰。保留單色輪廓，縮小時不依賴細線或文字辨識。

2026-10-29 的低飽和配色調整保留上述幾何。主圖示使用灰鼠尾草綠 `#526B5B` 底、暖白 `#FAF7F2` 圖形，由 `BRAND_INK` 與 `BRAND_PAPER` 統一輸出。App 內的透明標誌跟隨目前主題字色，適用暖白、黑白與柔和綠炭深色。功能性的閱讀書本圖示仍屬於導覽圖示系統。

## Sources and exports

- 幾何唯一來源：`src/constants/brand.ts`。
- App 內向量元件：`src/components/BrandMark.tsx`。
- 主圖示 SVG：`assets/brand-mark.svg`。
- 透明標誌 SVG／PNG：`assets/brand-symbol.svg`、`assets/brand-symbol.png`。
- 1024px 主圖示 PNG：`assets/logo.png`、`assets/icon-neutral.png`。
- iOS：`web/icons/apple-touch-icon.png`，180px，完全不透明。
- Android／PWA：192px、512px、maskable 512px，完整圖形位於圓形安全區。
- favicon：`web/icons/favicon-64.png`、`assets/favicon-neutral.png`；使用放大裁切的光學版本。
- 分享預覽：`assets/brand-open-graph.svg` → `web/og.png`，1200 × 630。

使用 `npm run build:brand` 從同一組 SVG 路徑輸出。需要既有的 `sharp`，可用 `SHARP_MODULE_PATH` 指定安裝位置；腳本也支援本機 Codex 附帶的版本，不會下載套件。沒有使用影像生成工具，也沒有點陣描圖或文字轉曲誤差。

PWA 建置會以內容雜湊更新 iOS 圖示、Android manifest 圖示、favicon、manifest 連結與分享圖片網址，避免新 Logo 被舊快取覆蓋；既有 app id、start_url 與進度儲存鍵保持一致。
