/**
 * 365 天讀完全本聖經計畫產生器
 * 策略：全部 1189 章按正典順序排列後，用比例均分到 365 天
 * → 每天 3 章（271天）或 4 章（94天），不打亂書卷順序
 */

const fs = require('fs');
const path = require('path');

// ── 全本聖經（66卷，正典順序）────────────────────────────────────────────────
const ALL_BOOKS = [
    // ── 舊約 ──────────────────────────────────────────────────────────────────
    // 摩西五經
    ['創世記', 50], ['出埃及記', 40], ['利未記', 27],
    ['民數記', 36], ['申命記', 34],
    // 歷史書
    ['約書亞記', 24], ['士師記', 21], ['路得記', 4],
    ['撒母耳記上', 31], ['撒母耳記下', 24],
    ['列王紀上', 22], ['列王紀下', 25],
    ['歷代志上', 29], ['歷代志下', 36],
    ['以斯拉記', 10], ['尼希米記', 13], ['以斯帖記', 10],
    // 詩歌智慧書
    ['約伯記', 42], ['詩篇', 150], ['箴言', 31],
    ['傳道書', 12], ['雅歌', 8],
    // 大先知書
    ['以賽亞書', 66], ['耶利米書', 52], ['哀歌', 5],
    ['以西結書', 48], ['但以理書', 12],
    // 小先知書
    ['何西阿書', 14], ['約珥書', 3], ['阿摩司書', 9],
    ['俄巴底亞書', 1], ['約拿書', 4], ['彌迦書', 7],
    ['那鴻書', 3], ['哈巴谷書', 3], ['西番雅書', 3],
    ['哈該書', 2], ['撒迦利亞書', 14], ['瑪拉基書', 4],
    // ── 新約 ──────────────────────────────────────────────────────────────────
    // 福音書
    ['馬太福音', 28], ['馬可福音', 16], ['路加福音', 24], ['約翰福音', 21],
    // 歷史書
    ['使徒行傳', 28],
    // 保羅書信
    ['羅馬書', 16], ['哥林多前書', 16], ['哥林多後書', 13],
    ['加拉太書', 6], ['以弗所書', 6], ['腓立比書', 4], ['歌羅西書', 4],
    ['帖撒羅尼迦前書', 5], ['帖撒羅尼迦後書', 3],
    ['提摩太前書', 6], ['提摩太後書', 4], ['提多書', 3], ['腓利門書', 1],
    // 普通書信
    ['希伯來書', 13], ['雅各書', 5],
    ['彼得前書', 5], ['彼得後書', 3],
    ['約翰一書', 5], ['約翰二書', 1], ['約翰三書', 1],
    ['猶大書', 1],
    // 預言書
    ['啟示錄', 22],
];

// ── 展開所有章節為一維陣列 ────────────────────────────────────────────────────
const ALL_CHAPTERS = [];
for (const [book, count] of ALL_BOOKS) {
    for (let ch = 1; ch <= count; ch++) {
        ALL_CHAPTERS.push({ book, chapter: ch });
    }
}

const TOTAL = ALL_CHAPTERS.length;
const DAYS = 365;
console.log(`📚 全本聖經共 ${TOTAL} 章`);
console.log(`📅 每天平均 ${(TOTAL / DAYS).toFixed(2)} 章`);

// ── 分組：將同書卷的連續章節合併為更易讀的 ref ────────────────────────────────
function buildRef(passages) {
    if (!passages.length) return '';
    const groups = [];
    let g = { book: passages[0].book, start: passages[0].chapter, end: passages[0].chapter };
    for (let i = 1; i < passages.length; i++) {
        const { book, chapter } = passages[i];
        if (book === g.book && chapter === g.end + 1) {
            g.end = chapter;
        } else {
            groups.push(g);
            g = { book, start: chapter, end: chapter };
        }
    }
    groups.push(g);
    return groups.map(({ book, start, end }) =>
        start === end ? `${book} ${start}章` : `${book} ${start}-${end}章`
    ).join('、');
}

// ── 均分 1189 章到 365 天（按比例）───────────────────────────────────────────
const data = [];
for (let day = 1; day <= DAYS; day++) {
    const startIdx = Math.round((day - 1) / DAYS * TOTAL);
    const endIdx = Math.round(day / DAYS * TOTAL);

    const rawPassages = ALL_CHAPTERS.slice(startIdx, endIdx);
    const passages = rawPassages.map(({ book, chapter }) => ({
        book,
        chapter,
        ref: `${book} ${chapter}章`,
    }));

    data.push({
        day,
        references: buildRef(rawPassages),
        passages,
    });
}

// ── 輸出 ──────────────────────────────────────────────────────────────────────
const out = path.join(__dirname, 'src', 'constants', 'biblePlan.json');
fs.writeFileSync(out, JSON.stringify(data, null, 2), 'utf-8');

const counts = data.map(d => d.passages.length);
const min = Math.min(...counts);
const max = Math.max(...counts);
const threeChDays = counts.filter(c => c === 3).length;
const fourChDays = counts.filter(c => c === 4).length;

console.log(`\n✅ 已產生 ${data.length} 天讀經計畫`);
console.log(`📖 每天章數：最少 ${min}，最多 ${max}`);
console.log(`   ・ ${threeChDays} 天：3 章  |  ${fourChDays} 天：4 章`);
console.log(`\n第   1 天：${data[0].references}`);
console.log(`第  30 天：${data[29].references}`);
console.log(`第 100 天：${data[99].references}`);
console.log(`第 183 天：${data[182].references}  ← 約讀到哪裡`);
console.log(`第 365 天：${data[364].references}`);
