import biblePlan from '../constants/biblePlan.json';
import { GOLDEN_VERSES } from '../constants/goldenVerses';
import { getChapterVerses, preloadBibleSearch, type Verse } from './bibleApi';

type DailyPassage = { book: string; chapter: number; ref: string };

type RankedVerse = ScriptureCardChoice & {
    passageIndex: number;
    score: number;
};

export interface ScriptureCardChoice {
    id: string;
    text: string;
    reference: string;
}

const BUILDING_SIGNALS: readonly [string, number][] = [
    ['不要害怕', 16], ['不要懼怕', 16], ['不要驚惶', 14], ['我與你同在', 16],
    ['必幫助你', 14], ['必保守', 13], ['必指引', 12], ['剛強壯膽', 14],
    ['平安', 12], ['盼望', 12], ['安慰', 12], ['慈愛', 11], ['恩典', 11],
    ['蒙恩', 11], ['擦去一切眼淚', 14], ['不再有', 10], ['都過去了', 10],
    ['喜樂', 10], ['得力', 10], ['避難所', 12], ['不至缺乏', 13], ['牧者', 10],
    ['愛', 7], ['恩慈', 9], ['憐憫', 9], ['信實', 9], ['良善', 8], ['美好', 7],
    ['同在', 9], ['幫助', 9], ['堅固', 9], ['保守', 9], ['看顧', 9], ['保護', 8],
    ['拯救', 8], ['救恩', 9], ['賜福', 9], ['祝福', 9], ['醫治', 9], ['恢復', 8],
    ['更新', 8], ['成全', 8], ['豐盛', 8], ['生命', 7], ['光', 7], ['道路', 6],
    ['倚靠', 9], ['仰賴', 10], ['仰望', 9], ['等候', 8], ['尋求', 7], ['信靠', 9],
    ['相信', 7], ['應許', 8], ['饒恕', 8], ['自由', 7], ['賞賜', 7], ['永生', 8],
];

const DISCOURAGING_SIGNALS: readonly [string, number][] = [
    ['殺', -13], ['流血', -13], ['屍首', -13], ['刀劍', -11], ['滅絕', -14],
    ['毀滅', -12], ['咒詛', -12], ['刑罰', -11], ['審判', -9], ['忿怒', -10],
    ['烈怒', -11], ['報仇', -10], ['淫亂', -11], ['姦淫', -11], ['羞恥', -8],
    ['災禍', -10], ['哀哭', -8], ['痛苦', -8], ['死亡', -8], ['陰間', -9],
    ['惡人', -6], ['罪孽', -6], ['仇敵', -5], ['懼怕', -3], ['驚惶', -3],
];

const CONTEXT_HEAVY_START = /^(於是|那人|他們|他就|她就|這些人|摩西便|亞伯拉罕就|雅各便|王就|門徒就|耶和華對|耶穌對他)/;
const CONTEXT_HEAVY_TERMS = ['肘', '舍客勒', '他生了', '活到', '兒子名叫', '支派', '家譜', '數點', '獻上', '安營', '起行', '平安祭', '燔祭', '祭司', '脂油', '壇上'];
const ALWAYS_UNSHAREABLE = /(殺|治死|屍|流血|刀劍|火湖|滅絕|除滅|毀滅|淫亂|姦淫|報仇|咒詛|刑罰)/;
const DISTRESS_CONTEXT = /(死亡|死蔭|災禍|哀哭|哭號|痛苦|疼痛|羞恥|惡人|罪孽|仇敵|悖逆|發怒|忿怒|烈怒|患難|懼怕|驚惶)/;
const REASSURING_TURN = /(不要害怕|不要懼怕|不要驚惶|不怕遭害|不至滅亡|不再有|都過去了|與我同在|安慰|拯救|救恩|避難所|保障|憐憫|慈愛|醫治|平安|盼望|幫助)/;
const NEGATIVE_TURN = /(反倒|不記念|不明白|恐怕|不願|甚為難|照他豐盛的慈愛後悔)/;
const NARRATIVE_ONLY = /(問他說|回答說|我主我王|國位|坐你的位|曉諭他們|一公一母|帶進方舟|牲畜|活物|公綿羊|無酵餅|亞倫和他兒子|獨居不好|造一個配偶|滋生繁多|生養眾多|充滿海中的水|雀鳥也要多生|治理這地)/;
const CURATED_COMFORT_REFERENCES = [
    '詩篇 23:1', '詩篇 34:8', '詩篇 46:1', '詩篇 55:22', '詩篇 56:3',
    '詩篇 62:1', '詩篇 91:4', '詩篇 119:105', '詩篇 121:7', '詩篇 139:14',
    '箴言 3:5', '箴言 16:9', '以賽亞書 40:31', '以賽亞書 41:10',
    '耶利米書 29:11', '耶利米哀歌 3:23', '馬太福音 5:14', '馬太福音 11:28',
    '約翰福音 14:27', '約翰福音 15:9', '約翰福音 16:33', '羅馬書 8:28',
    '羅馬書 12:12', '哥林多後書 12:9', '腓立比書 4:6', '腓立比書 4:7',
    '腓立比書 4:13', '帖撒羅尼迦前書 5:16', '提摩太後書 1:7',
    '希伯來書 13:5', '彼得前書 5:7', '約翰一書 4:19', '啟示錄 21:4',
] as const;

const SEARCH_BOOK_ALIASES: Readonly<Record<string, string>> = {
    哀歌: '耶利米哀歌',
    腓立比書: '腓利比書',
    約翰一書: '約翰壹書',
    約翰二書: '約翰貳書',
    約翰三書: '約翰參書',
};

function searchableBookName(book: string): string {
    return SEARCH_BOOK_ALIASES[book] ?? book;
}

function getPassages(day: number): DailyPassage[] {
    const safeDay = Math.max(1, Math.min(day, 365));
    return ((biblePlan as { passages?: DailyPassage[] }[])[safeDay - 1]?.passages ?? []);
}

function usableVerses(verses: Verse[]): Verse[] {
    const preferred = verses.filter(v => v.text.length >= 10 && v.text.length <= 76 && v.text !== '暫無資料。');
    if (preferred.length >= 3) return preferred;
    return verses.filter(v => v.text.length > 4 && v.text !== '暫無資料。');
}

function verseCoordinate(chapter: number, verseNum: string): string {
    const embeddedCoordinate = verseNum.match(/(\d+:\d+(?:[-–─]\d+)?)$/)?.[1];
    return embeddedCoordinate ?? `${chapter}:${verseNum}`;
}

function parseReference(reference: string): { book: string; chapter: number; start: number; end: number } | null {
    const match = reference.match(/^(.+?)\s+(\d+):(\d+)(?:[-–─](\d+))?$/);
    if (!match) return null;
    return {
        book: match[1],
        chapter: Number(match[2]),
        start: Number(match[3]),
        end: Number(match[4] ?? match[3]),
    };
}

function isGoldenReference(reference: string): boolean {
    const candidate = parseReference(reference);
    if (!candidate) return false;
    return GOLDEN_VERSES.some(golden => {
        const target = parseReference(golden.ref);
        return target
            && target.book === candidate.book
            && target.chapter === candidate.chapter
            && candidate.start >= target.start
            && candidate.start <= target.end;
    });
}

function stableTieBreaker(value: string): number {
    let hash = 0;
    for (let index = 0; index < value.length; index += 1) {
        hash = ((hash << 5) - hash + value.charCodeAt(index)) | 0;
    }
    return Math.abs(hash % 1000) / 10000;
}

function isSafeToShare(text: string): boolean {
    if (ALWAYS_UNSHAREABLE.test(text)) return false;
    if (NEGATIVE_TURN.test(text)) return false;
    if (NARRATIVE_ONLY.test(text)) return false;
    if (/[，；：]$/.test(text)) return false;
    if (DISTRESS_CONTEXT.test(text) && !REASSURING_TURN.test(text)) return false;
    return true;
}

/**
 * Scores whether a verse can stand on its own as an encouraging social card.
 * Positive promises and identity statements rise; violence, judgement and
 * context-dependent narrative lines fall. The score never changes Scripture.
 */
function shareabilityScore(text: string, reference: string): number {
    let score = 0;
    const positiveText = text.replace(/平安祭/g, '');

    if (text.length >= 14 && text.length <= 52) score += 8;
    else if (text.length <= 66) score += 4;
    else score -= 5;

    for (const [signal, weight] of BUILDING_SIGNALS) {
        if (positiveText.includes(signal)) score += weight;
    }
    for (const [signal, weight] of DISCOURAGING_SIGNALS) {
        if (text.includes(signal)) score += weight;
    }

    // Reassuring phrases contain words such as fear or perish but should not be
    // treated like distress statements when the sentence explicitly overturns them.
    if (/不要(害怕|懼怕|驚惶)/.test(text)) score += 8;
    if (text.includes('不至滅亡')) score += 10;
    if (/(必|要).{0,8}(幫助|保守|指引|賜福|拯救|堅固)/.test(text)) score += 5;

    if (/^(你|你們|我們|我|神|耶和華|凡|惟有|因為)/.test(text)) score += 3;
    if (CONTEXT_HEAVY_START.test(text)) score -= 10;
    if (/[（）()]/.test(text)) score -= 5;
    for (const term of CONTEXT_HEAVY_TERMS) {
        if (text.includes(term)) score -= 8;
    }

    if (isGoldenReference(reference)) score += 40;
    return score + stableTieBreaker(`${reference}:${text}`);
}

function rankedChoices(day: number): RankedVerse[] {
    return getPassages(day).flatMap((passage, passageIndex) => {
        let verses: Verse[] = [];
        try {
            verses = usableVerses(getChapterVerses(searchableBookName(passage.book), passage.chapter));
        } catch {
            verses = [];
        }

        return verses.map(verse => {
            const coordinate = verseCoordinate(passage.chapter, verse.verseNum);
            const reference = `${passage.book} ${coordinate}`;
            return {
                id: `${passage.book}-${coordinate}`,
                text: verse.text,
                reference,
                passageIndex,
                score: shareabilityScore(verse.text, reference),
            };
        });
    });
}

function getCuratedComfortChoice(reference: string): ScriptureCardChoice | null {
    const parsed = parseReference(reference);
    if (!parsed) return null;

    try {
        const verse = getChapterVerses(searchableBookName(parsed.book), parsed.chapter).find(candidate => (
            verseCoordinate(parsed.chapter, candidate.verseNum) === `${parsed.chapter}:${parsed.start}`
        ));
        if (!verse || verse.text.length < 10 || /[，；：]$/.test(verse.text)) return null;
        return {
            id: `comfort-${parsed.book}-${parsed.chapter}:${parsed.start}`,
            text: verse.text,
            reference: `${parsed.book} ${parsed.chapter}:${parsed.start}`,
        };
    } catch {
        return null;
    }
}

/**
 * Picks three stable, share-friendly verses. Strong encouraging verses from
 * today's reading come first. If a day's chapters are mostly genealogy,
 * ritual detail or distress, a curated whole-Bible comfort pool fills the
 * remaining slots instead of forcing unsuitable social-card copy.
 */
export async function getScriptureCardChoices(day: number): Promise<ScriptureCardChoice[]> {
    await preloadBibleSearch();
    const candidates = rankedChoices(day);
    const candidatePool = candidates.filter(candidate => isSafeToShare(candidate.text) && candidate.score >= 20);
    const selected: RankedVerse[] = [];

    while (selected.length < 3) {
        const remaining = candidatePool.filter(candidate => !selected.some(choice => choice.id === candidate.id));
        if (!remaining.length) break;

        remaining.sort((a, b) => {
            const aPassageCount = selected.filter(choice => choice.passageIndex === a.passageIndex).length;
            const bPassageCount = selected.filter(choice => choice.passageIndex === b.passageIndex).length;
            const adjustedA = a.score - aPassageCount * 4;
            const adjustedB = b.score - bPassageCount * 4;
            return adjustedB - adjustedA;
        });
        selected.push(remaining[0]);
    }

    const choices: ScriptureCardChoice[] = selected.map(({ id, text, reference }) => ({ id, text, reference }));
    for (let offset = 0; choices.length < 3 && offset < CURATED_COMFORT_REFERENCES.length; offset += 1) {
        const index = (day * 7 + offset * 5) % CURATED_COMFORT_REFERENCES.length;
        const comfortChoice = getCuratedComfortChoice(CURATED_COMFORT_REFERENCES[index]);
        if (comfortChoice && !choices.some(choice => choice.reference === comfortChoice.reference)) {
            choices.push(comfortChoice);
        }
    }

    return choices.slice(0, 3);
}
