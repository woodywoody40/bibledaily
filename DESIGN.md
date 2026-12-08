---
name: BibleDaily
description: 暖白、黑白與柔和深色的低飽和每日讀經介面
colors:
  primary: "#526B5B"
  primary-muted: "#7B8A75"
  primary-tint: "#EDF1E9"
  paper: "#FAF7F2"
  surface: "#FFFFFF"
  text: "#3D3A34"
  subtext: "#625F56"
  muted: "#6D6B60"
  border: "#E3DDD2"
  outer-canvas: "#F0EBE2"
  share-canvas: "#F0EBE2"
  share-paper: "#FFFFFF"
  white: "#FFFFFF"
  success: "#6B8067"
  idle: "#B7B8AA"
  danger: "#A34435"
  modal-scrim: "rgba(29,33,28,0.46)"
typography:
  headline:
    fontSize: "25px"
    fontWeight: 600
  welcome:
    fontSize: "25px"
    fontWeight: 600
    lineHeight: "36px"
    letterSpacing: "0.2px"
  title:
    fontSize: "15px"
    fontWeight: 600
    lineHeight: "23px"
  body:
    fontSize: "18px"
    fontWeight: 400
    lineHeight: "33px"
    letterSpacing: "0.3px"
  support:
    fontSize: "14px"
    lineHeight: "22px"
  label:
    fontSize: "12px"
    lineHeight: "19px"
  button:
    fontSize: "15px"
    fontWeight: 600
  reader-title:
    fontSize: "19px"
    fontWeight: 600
    lineHeight: "27px"
  reader-body:
    fontSize: "18px"
    fontWeight: 400
    lineHeight: "1.85"
    letterSpacing: "0.3px"
  reader-small:
    fontSize: "16px"
    lineHeight: "1.85"
  reader-large:
    fontSize: "22px"
    lineHeight: "1.85"
  reader-font-toggle:
    fontSize: "17px"
  caption:
    fontSize: "11px"
  compact-control:
    fontSize: "13px"
  easy-ui-floor:
    fontSize: "18px"
    lineHeight: "1.5"
  easy-button:
    fontSize: "18px"
    fontWeight: 600
    lineHeight: "27px"
  easy-reader-title:
    fontSize: "23px"
    fontWeight: 600
    lineHeight: "1.5"
  easy-reader-body:
    fontSize: "24px"
    fontWeight: 400
    lineHeight: "1.85"
    letterSpacing: "0.3px"
  easy-navigation:
    fontSize: "18px"
    fontWeight: 500
    lineHeight: "26px"
rounded:
  progress: "2px"
  skeleton: "4px"
  panel: "12px"
  form: "16px"
  segment: "9px"
  badge: "8px"
  share: "0px"
spacing:
  tight: "4px"
  compact: "8px"
  control: "12px"
  content: "16px"
  section: "20px"
  page: "24px"
  spacious: "28px"
  opening: "32px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.white}"
    typography: "{typography.button}"
    rounded: "{rounded.panel}"
    padding: "14px 18px"
  button-next:
    backgroundColor: "{colors.border}"
    textColor: "{colors.primary}"
    rounded: "{rounded.panel}"
    padding: "12px 0px"
  button-primary-easy:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.white}"
    typography: "{typography.easy-button}"
    rounded: "{rounded.panel}"
    padding: "14px 18px"
  input-search:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.form}"
    padding: "12px 16px"
  navigation-bottom:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.muted}"
  navigation-bottom-easy:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.muted}"
    typography: "{typography.easy-navigation}"
  reminder-controls-easy:
    textColor: "{colors.text}"
    typography: "{typography.easy-ui-floor}"
    padding: "24px 0px"
  chip-invite:
    backgroundColor: "{colors.primary-tint}"
    textColor: "{colors.primary}"
    rounded: "{rounded.panel}"
    padding: "10px 12px"
  card-reading:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.text}"
    typography: "{typography.body}"
    rounded: "{rounded.panel}"
    padding: "16px"
  card-reading-easy:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.text}"
    typography: "{typography.easy-reader-body}"
  card-share:
    backgroundColor: "{colors.share-paper}"
    textColor: "{colors.text}"
    rounded: "{rounded.share}"
    padding: "14px"
---

# Design System: BibleDaily

## Overview

**Creative North Star: "暖白與草木"**

安靜、留白、低飽和自然色。介面像每天能重新翻開的一頁：暖紙白、灰鼠尾草綠與暖灰文字讓經文和當日閱讀行動清楚可見，數據與設定以較低的視覺音量陪伴。保留使用者認可的乾淨版面；攝影回到使用者重新選定的原始晨光書本圖，以暖象牙白、亞麻、低飽和橄欖綠、柔和窗影與充足留白形成安靜的閱讀材質。

本文件記錄 Expo / React Native App 與其網頁 PWA 的實作，涵蓋首頁、閱讀、小隊、查經、設定、介紹與完成／經文卡流程；獨立的 `landing/` 不在此系統範圍。主題僅有暖白（`gray`，預設）、黑白（`mono`）、深色（`dark`）；完整角色值以 `src/constants/themes.ts` 為準。暖白沿用 `gray` 識別值，主題儲存鍵 `bible-theme-storage` 與版本 1 保留；本次配色調整不新增偏好或讀經資料移轉。

**Key Characteristics:**

- 暖紙白底、灰鼠尾草綠主行動與暖灰文字；深色以綠炭底延續柔和色相。
- 系統字體、平面材質、細分隔線與充裕段落間距。
- 日、週、年度進度保留，完成狀態同時使用文字或勾選符號。
- 晨光、靜水與橄欖恢復原始素材；夜讀與共讀依晨光原圖的暖象牙白、亞麻、細微橄欖色、柔和窗影及充足留白延伸。深色首頁使用夜讀素材，黑白首頁使用靜水，新手介紹與共讀流程依內容選圖。照片在所有主題保留原有低飽和自然色，不加黑白或亮度濾鏡，圖片與閱讀正文分離。

## Colors

預設介面使用暖紙白、灰鼠尾草綠與暖灰，保持低飽和度。黑白維持白底與近黑重點，深色使用柔和綠炭底、淺灰綠重點與暖白文字。`ON_ACC` 是按鈕與完成標記上的文字／圖示色，深色主題必須反轉為深綠炭色。瀏覽器外框使用各主題 `CANVAS`，日期輸入使用對應 `SCHEME`。本節 frontmatter 記錄暖白預設值；黑白與深色角色以 `src/constants/themes.ts` 為準。

### Primary

- **灰鼠尾草綠**（`primary` / `ACC`）：閱讀、登入及分享主按鈕、選中導覽、已完成進度。
- **霧草綠**（`primary-muted` / `ACCM`）：次級進度與待補提示。
- **淺草木底**（`primary-tint` / `ACCL`）：小標籤、圖示底、未完成週日期與文字選取，隨主題切換。

### Neutral

- **暖白紙底**（`paper` / `BG`）：頁面與閱讀卡；三段 `GRAD` 都是相同紙底，視覺上為純色。
- **淺紙白**（`surface` / `CARD`）：輸入框、設定群組、日曆與底部導覽。
- **暖灰文字、次級暖灰、輔助灰**（`text`、`subtext`、`muted`）：分別用於主要內容、解說與日期／頁碼。
- **暖灰分隔**（`border`）：細線、進度軌道與次級按鈕。
- **燕麥紙底**（`outer-canvas`）：寬螢幕 App 欄外背景。
- **分享畫布、分享表面**（`CANVAS`、`CARD`）：經文卡跟隨目前主題，字色使用 `TEXT`／`MUTED`。保留 9:16 匯出尺寸與真實文字。
- **完成草綠、待讀暖灰、陶土紅**（`success`、`idle`、`DANGER`）：小隊狀態與危險／錯誤動作；錯誤色不作裝飾，深色主題提高亮度以維持對比。小隊狀態色來自 `src/utils/ui.ts`。

**The Semantic Theme Rule.** 新增 App 介面與經文分享卡應使用 `useTheme()` 的語意色；照片保留低飽和自然色，不因主題轉為灰階。

## Typography

**字體：** 使用平台系統字體；App 未載入或指定自訂字族。側錄 HTML 以 `system-ui, sans-serif` 表達相同意圖。

**Character:** 字重多為常規與中等，不以大字重或裝飾字體製造層級。閱讀文字的行距比操作介面更寬。

- **Headline / welcome：** 頁面標題與首頁問候；首頁使用較寬行高。
- **Title：** 區段標題；小隊名稱使用（20px / 600），閱讀章節使用（18px / 700）。
- **Body：** 每日閱讀正文。查經正文的既有變體為（18px / 34px，字距 0.2px）。
- **Support / label：** 解說、日期與進度；底部導覽標籤為（11px / 15px / 500）。
- **分享經文：** 基準字級（17px），超過 54 字改用（15px），再依畫布寬度相對 300px 縮放；行高為字級的 1.8 倍。參照與品牌維持低調，正文不覆蓋照片。

**The Reading Rhythm Rule.** 經文維持常規字重與寬行距；節號與頁碼降低視覺份量。

好讀模式由共用 `ReadableText` 將一般介面字級換算為 `max(18, round(原字級 × 1.12))`，行高保留原比例並至少為 1.5 倍；巢狀文字沒有獨立字級時繼承父層，並解除單行截斷。`easy-ui-floor` 是此規則的下限，不是將所有文字固定為同一字級。PWA 閱讀正文使用 `easy-reader-body` 下限，章節／頁面標題使用 `easy-reader-title`；輔助資料仍為（16px），節號為（15px）。設定中的小／標準／大經文字級會保留，好讀模式關閉後恢復。

## Layout

App 在網頁以置中單欄呈現，最大寬度（640px）；較窄視窗和原生裝置使用可用寬度。寬度計算共用 `src/utils/layout.ts`，不另加桌面多欄。頁面主要左右留白為（20–24px），介紹頁為（28px）；區段以間距與分隔線建立秩序。主行動置於當日書卷資訊下方。

底部有首頁、閱讀、小隊、查經、設定五項導覽；閱讀階段隱藏導覽。導覽高度為（64px）加底部安全區，iOS 底部留白（24px），其他平台至少（8px）。完成對話框最大寬（380px）、最大高（90%），內容可捲動；抽卡內容最大寬（520px），分享預覽使用（9:16）畫布。

好讀模式的底部導覽改為（80px）加相同安全區，標籤套用 `easy-navigation`。首頁移除照片，閱讀與聽經操作置於每日金句前，閱讀紀錄預設收合；這是好讀首頁的內容順序變體，不改變其他頁面的攝影系統。PWA 好讀閱讀頁左右留白為（20px），文字量依實際高度重新分頁。

首頁保留一週七日與可展開的年度足跡，日曆仍可選取今日或補讀日期。優先以彈性列、換行和捲動容納文字與內容。

## Elevation & Depth

平面為預設。共用 `getLiftedStyle` 及導覽、選卡、分享卡中的陰影透明度與 elevation 都為零；深度由紙色差、邊界與留白形成。完成提示使用 `modal-scrim` 遮罩。不要從仍保留的 shadowOffset / shadowRadius 屬性推論出可見陰影。

**The Flat Paper Rule.** 以背景階差和分隔線區分內容；不為日常面板增加浮起陰影。

## Shapes

主要面板和按鈕使用柔和轉角（12px），搜尋與表單容器、完成提示和選卡列使用（16px）。小型分段與徽章保留（8–9px），圓形只用於日期、狀態點、頭像與圖示底。匯出的紙卡外框為直角，照片自身轉角（11px）；不將預覽容器的轉角視為紙卡樣式。

## Components

### Buttons

主按鈕採主題主色底、`ON_ACC` 文字與細線圖示；首頁閱讀／聽經、PWA 聽經／速度／翻頁及提醒操作至少高（56px）。好讀模式的按鈕與輸入控制套用相同最小高度，文字可換行並讓控制隨內容增高；不把 56px 寫成固定高度。觸按以透明度回饋，首頁閱讀 activeOpacity 為（0.82）。聽今天的經文使用主色邊框與頁面底色，讀經器的聽經／翻頁使用主題淡色底與文字色；略過／返回使用純文字。保留操作名稱與必要的 disabled、selected 或 expanded 可及狀態。

### Listening / Reminder Controls

聽經列以既有圓端線條圖示配文字呈現開始、暫停、接續和慢速，朗讀中的經節使用主題淡色底；保存位置與錯誤以狀態文字呈現。背景暫停與裝置語音限制留在靠近操作的說明，不用播放動畫或完成標記代替實際狀態。

每日提醒延續開放區段與細分隔線，包含具名時間輸入、主色開關按鈕、次級測試／重試操作及 `role="status"` 訊息。控制可換行，啟用／關閉／儲存／等待連線／封鎖／不支援／需安裝／錯誤以文字區分。iOS 主畫面安裝條件在該處呈現，啟用由使用者操作觸發。

### Inputs / Fields

搜尋使用淺紙白容器、搜尋圖示與常規文字；輸入框（15px），有內容時顯示清除按鈕。小隊表單有獨立標籤與錯誤文字。網頁游標沿用主色，全域 `:focus-visible` 為主色（2px）外框、偏移（4px），不可移除。

### Navigation

五個底部目的地均有圖示與繁體中文標籤；選中狀態以主色及較粗圖示筆畫表達，未選中使用輔助灰。功能圖示採共用 `AppIcon` 的圓端細線 SVG，不混用 emoji。品牌標誌為「晨光聖經」：實心經頁配上留白拉丁十字的晨光圓形，主圖示灰鼠尾草綠底配暖白，幾何保持一致；App 內 `BrandMark` 跟隨主題文字色。幾何與品牌色原稿在 `src/constants/brand.ts`，由 `npm run build:brand` 輸出 `assets/brand-mark.svg` 及 PNG；favicon 使用放大光學版本。

### Chips

邀請碼使用淺草木底、主色文字與複製圖示，輕觸後出現「已複製」。讀經頁碼標籤使用分隔灰底。狀態需保留文字或符號，不能只靠色相表達。

### Cards / Containers

日曆、設定和小隊面板採低密度紙白容器；正文閱讀卡與頁面共享米白底，以細線分隔書卷、經文與頁面操作。首頁多數內容採開放區段，不為每組文字新增卡片。

### Scripture Cards

`src/constants/editorial.ts` 的 `EDITORIAL` 是照片唯一對應表：`assets/editorial/quiet-morning.jpg`、`still-water.jpg`、`olive-study.jpg`、`quiet-night.jpg`、`quiet-shared.jpg` 分別對應晨光、靜水、橄欖、夜讀、共讀。前三張直接恢復原始 JPEG；後兩張由內建 imagegen 以 `quiet-morning.jpg` 為風格參照生成，延續暖象牙白、亞麻、低飽和橄欖色、柔和窗影與充足留白。`ScriptureCardDraw` 共用此對應表；首頁依主題使用晨光、靜水或夜讀，介紹與共讀流程依內容選圖。照片保留原有低飽和自然色，不套用灰階或亮度濾鏡；確切提示詞與來源見 `assets/editorial/QUIET_PROMPTS.json`，素材摘要見 `QUIET_SOURCES.md`，提示詞亦嵌入各 JPEG。前一版生活場景素材的生成紀錄保留於 `COLOR_PROMPTS.json`，不作現行素材指引。選卡列顯示小幅照片，選中後才展示經文。匯出是隨主題切換的畫布中央直角紙卡，照片在上、正文與參照在下，再以細線接品牌與天數。圖片載入失敗時已有純文字卡分享退路。

### Motion & Accessibility

任務頁直接呈現，`FadeUp` 不再做入場動畫。PWA 閱讀由瀏覽器原生水平捲動與 CSS scroll snap 翻頁；不使用 JavaScript 彈簧把卡片移出畫面，也不逐頁重建捲動容器。經文依實際文字量與可用高度分頁，一般手機不需上下捲動；長節文完整續到下一頁。上下安全區使用 `env(safe-area-inset-*)`，上一頁／下一頁固定於底部。點按翻頁在 reduced-motion 下立即定位，並保留原生雙指縮放。

保留的原生 App 閱讀路徑仍使用（220ms）移動與彈簧。抽卡的錯開入場／選取、完成提示 fade 透過 `useReducedMotion` 尊重瀏覽器即時偏好及原生 AccessibilityInfo 設定。網頁另有全域 reduced-motion CSS，停用 CSS 動畫／過渡與平滑捲動。

設定列的按壓縮放與成就徽章入場亦使用 reduced-motion 設定；小隊全員完成徽章保持靜止。語意標題、按鈕名稱、選中／展開／停用狀態及裝飾照片的無障礙隱藏已在主要流程使用。這些是實作行為紀錄，不代表完整可及性認證；本輪未執行原生模擬器 QA。

## Do's and Don'ts

### Do:

- **Do** 延續暖白、灰鼠尾草綠、暖灰文字與低飽和度，使用語意主題色與平台系統字體。
- **Do** 讓當日經文與一個清楚的閱讀主行動先被看見。
- **Do** 保留日、週、年度進度，以及讀經完成的文字或勾選回饋。
- **Do** 在新元件保留可見鍵盤焦點、具名操作與 reduced-motion 行為。
- **Do** 延續好讀模式的全介面放大、56px 主要操作下限與閱讀器獨立分頁；保留輔助資料的已實作字級變體。
- **Do** 延續原始晨光素材的暖象牙白、亞麻、低飽和橄欖色、柔和窗影與留白，維持經文與照片分區。

### Don't:

- **Don't** 用高飽和色、大面積彩色漸層、浮起陰影或裝飾字體取代已確認的乾淨柔和風格。
- **Don't** 把每一段內容都包成卡片，或用純色差作唯一狀態提示。
- **Don't** 因黑白或深色主題將照片強制灰階、壓暗或加上濃重橘黃色調。
- **Don't** 把本 App 設計文件套用到獨立 `landing/`，或宣稱完成了未執行的原生／可及性驗證。

<!-- Extracted 2026-10-28; daily-access extension refreshed 2026-10-29 from src/utils/{readability,tabBar}.ts, src/components/{ReadableText,ListenTodayButton.web,ListeningControls.web,PwaReadingSession.web,ReminderSettings.web}.tsx, app/_layout.tsx and app/(tabs)/{index,profile,_layout}.tsx. Authorized soft-color refinement recorded 2026-10-29 from src/constants/{themes,editorial,brand}.ts, src/components/{EditorialImage,ScriptureCardDraw}.tsx and src/utils/ui.ts. Original photographic direction restored 2026-10-29 per user reference, src/constants/editorial.ts and assets/editorial/QUIET_PROMPTS.json; see .impeccable/review/quiet-original/documentation.md. Pre-existing 52px sidecar preview sizing and QuarterProgress hardcoded color drift remain recorded in .impeccable/review/soft-color/documentation.md, not canonized or repaired in this photographic pass. -->

