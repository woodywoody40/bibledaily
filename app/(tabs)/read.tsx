import { useRef, useState, useEffect, useMemo } from 'react';
import {
    View, Text, StyleSheet, Animated, ScrollView,
    PanResponder, Dimensions, Platform,
    Pressable, TouchableOpacity,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Polyline } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useBibleStore, dateToPlanDay, planDayToDate } from '../../src/store/useBibleStore';
import biblePlan from '../../src/constants/biblePlan.json';
import { getChapterVerses, type Verse } from '../../src/utils/bibleApi';
import { useTheme, type ThemeColors } from '../../src/store/useThemeStore';
import CompletionModal from '../CompletionModal';

const { width: W } = Dimensions.get('window');
const COLS = 7;
const CELL_GAP = 4;
const CELL_W = Math.floor((W - 40 - CELL_GAP * (COLS - 1)) / COLS) - 1;

const SWIPE = 70;
const HOLD_MS = 1500;
const VERSES_PER = 6;

// ── Types ─────────────────────────────────────────────────────────────────────
type DailyPassage = { book: string; chapter: number; ref: string };
type ReadCard = {
    book: string; chapter: number; ref: string;
    chapterIdx: number; chunkIdx: number; totalChunks: number;
    verses: Verse[]; verseRange: string;
};
type DayStatus = 'done' | 'today' | 'missed' | 'future' | 'none';

// ── Helpers ───────────────────────────────────────────────────────────────────
const CHN_MONTHS = ['一月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'];
const CHN_DAYS = ['日', '一', '二', '三', '四', '五', '六'];

function getDayPassages(day: number): DailyPassage[] {
    const data = (biblePlan as any[])[Math.min(day - 1, 364)];
    return data?.passages ?? [];
}
function getDayStatus(planDay: number | null, currentDay: number, completed: number[]): DayStatus {
    if (planDay === null) return 'none';
    if (completed.includes(planDay)) return 'done';
    if (planDay === currentDay) return 'today';
    if (planDay < currentDay) return 'missed';
    return 'future';
}
function buildCards(day: number): ReadCard[] {
    const passages = getDayPassages(day);
    const cards: ReadCard[] = [];
    for (let ci = 0; ci < passages.length; ci++) {
        const p = passages[ci];
        let verses: Verse[] = [];
        try { verses = getChapterVerses(p.book, p.chapter); } catch { }
        if (!verses.length) verses = [{ verseNum: '1', text: '暫無資料。' }];
        const chunks: Verse[][] = [];
        for (let i = 0; i < verses.length; i += VERSES_PER) chunks.push(verses.slice(i, i + VERSES_PER));
        chunks.forEach((chunk, ki) => {
            const f = chunk[0]?.verseNum ?? '1', l = chunk.at(-1)?.verseNum ?? f;
            cards.push({
                book: p.book, chapter: p.chapter, ref: p.ref,
                chapterIdx: ci, chunkIdx: ki, totalChunks: chunks.length,
                verses: chunk, verseRange: f === l ? f : `${f}─${l}`,
            });
        });
    }
    return cards;
}
function isSameDay(a: Date, b: Date) {
    return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

// ── Shadow util ───────────────────────────────────────────────────────────────
function getLiftedStyle(SHD: string) {
    return {
        shadowColor: SHD, shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.20, shadowRadius: 36, elevation: 12,
        borderTopWidth: 0.8, borderTopColor: 'rgba(255,255,255,0.05)',
        borderLeftWidth: 0.4, borderLeftColor: 'rgba(255,255,255,0.05)',
        borderRightWidth: 0, borderBottomWidth: 0,
    } as const;
}

// ── Icons ─────────────────────────────────────────────────────────────────────
function ChevL({ color = '#1A0A14', size = 20 }: any) {
    return <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path d="M15 18l-6-6 6-6" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>;
}
function ChevR({ color = '#1A0A14', size = 20 }: any) {
    return <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path d="M9 18l6-6-6-6" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>;
}
function Check({ size = 11, color = '#fff' }: any) {
    return <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Polyline points="5,12 10,17 19,8" stroke={color} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>;
}

// ── HoldButton ────────────────────────────────────────────────────────────────
function HoldButton({ onComplete, theme, S }: { onComplete: () => void; theme: ThemeColors; S: any }) {
    const prog = useRef(new Animated.Value(0)).current;
    const scl = useRef(new Animated.Value(1)).current;
    const anim = useRef<Animated.CompositeAnimation | null>(null);
    const done = useRef(false);
    const barW = prog.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });

    function onIn() {
        done.current = false;
        Animated.spring(scl, { toValue: 0.97, useNativeDriver: true, speed: 50 }).start();
        anim.current = Animated.timing(prog, { toValue: 1, duration: HOLD_MS, useNativeDriver: false });
        anim.current.start(({ finished }) => {
            if (finished && !done.current) { done.current = true; onComplete(); }
        });
    }
    function onOut() {
        Animated.spring(scl, { toValue: 1, useNativeDriver: true, speed: 50 }).start();
        if (!done.current) { anim.current?.stop(); Animated.timing(prog, { toValue: 0, duration: 280, useNativeDriver: false }).start(); }
    }
    return (
        <Animated.View style={[S.holdWrap, { transform: [{ scale: scl }] }]}>
            <Pressable onPressIn={onIn} onPressOut={onOut} style={S.holdBtn}>
                <View style={[StyleSheet.absoluteFill, { backgroundColor: theme.ACCL, borderRadius: 14 }]} />
                <Animated.View style={[StyleSheet.absoluteFill, { width: barW, backgroundColor: theme.ACC, borderRadius: 14, opacity: 0.85 }]} />
                <Text style={S.holdText}>長按完成讀經</Text>
            </Pressable>
        </Animated.View>
    );
}

// ══ CALENDAR VIEW ════════════════════════════════════════════════════════════
function CalendarView({ currentDay, completedDays, startDate, onSelectDay }: {
    currentDay: number; completedDays: number[]; startDate: string; onSelectDay: (d: number) => void;
}) {
    const theme = useTheme();
    const { GRAD, GRAD_LOC, GRAD_START, GRAD_END, ACC, TEXT, MUTED, CARD, SHD } = theme;
    const S = useMemo(() => createStyles(theme), [theme]);
    const lifted = useMemo(() => getLiftedStyle(SHD), [SHD]);

    const today = new Date();
    const [viewYear, setViewYear] = useState(today.getFullYear());
    const [viewMonth, setViewMonth] = useState(today.getMonth()); // 0-based

    const todayPassages = useMemo(() => getDayPassages(currentDay), [currentDay]);
    const todayDone = completedDays.includes(currentDay);
    const done = completedDays.length;
    const missed = Math.max(0, currentDay - 1 - done);

    function prevMonth() {
        if (viewMonth === 0) { setViewYear(y => y - 1); setViewMonth(11); }
        else setViewMonth(m => m - 1);
    }
    function nextMonth() {
        if (viewMonth === 11) { setViewYear(y => y + 1); setViewMonth(0); }
        else setViewMonth(m => m + 1);
    }

    // Build this month's calendar grid
    const firstOfMonth = new Date(viewYear, viewMonth, 1);
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const startOffset = firstOfMonth.getDay(); // 0=Sun

    // Cells: null = empty padding, number = date
    const cells: (number | null)[] = [
        ...Array(startOffset).fill(null),
        ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
    ];
    // Pad to complete last row
    while (cells.length % 7 !== 0) cells.push(null);

    return (
        <LinearGradient colors={[...GRAD] as [string, string, ...string[]]} locations={GRAD_LOC} start={GRAD_START} end={GRAD_END} style={{ flex: 1 }}>
            <SafeAreaView style={{ flex: 1 }}>
                <ScrollView contentContainerStyle={S.calScroll} showsVerticalScrollIndicator={false}>

                    {/* Title + Stats */}
                    <Text style={S.calTitle}>讀經進度</Text>
                    <View style={[S.statCard, lifted]}>
                        <View style={S.statRow}>
                            {[
                                { n: done, l: '已完成', c: ACC },
                                { n: missed, l: '待補讀', c: missed ? '#C2661E' : MUTED },
                                { n: 365 - currentDay, l: '剩餘', c: MUTED },
                            ].map(({ n, l, c }, i) => (
                                <View key={l} style={{ flex: 1, alignItems: 'center' }}>
                                    {i > 0 && <View style={S.statDiv} />}
                                    <Text style={[S.statNum, { color: c }]}>{n}</Text>
                                    <Text style={S.statLabel}>{l}</Text>
                                </View>
                            ))}
                        </View>
                        <View style={S.progTrack}>
                            <View style={[S.progFill, { width: `${Math.min(done / 365 * 100, 100)}%` }]} />
                        </View>
                        <Text style={S.progPct}>{((done / 365) * 100).toFixed(1)}%</Text>
                    </View>

                    {/* Today's reading card */}
                    <View style={S.todaySection}>
                        <Text style={S.sectionLabel}>今日讀經 · 第 {currentDay} 天</Text>
                        {todayDone ? (
                            <View style={[S.todayCard, lifted, { backgroundColor: CARD }]}>
                                <View style={S.todayDoneRow}>
                                    <View style={S.todayCheck}><Check size={18} color={ACC} /></View>
                                    <View style={{ flex: 1 }}>
                                        <Text style={S.todayDoneTitle}>今日已完成！</Text>
                                        <Text style={S.todayDoneChap} numberOfLines={1}>
                                            {todayPassages.map(p => p.ref).join('・')}
                                        </Text>
                                    </View>
                                </View>
                            </View>
                        ) : (
                            <TouchableOpacity onPress={() => onSelectDay(currentDay)} activeOpacity={0.85}
                                style={[S.todayCard, lifted, { backgroundColor: ACC }]}>
                                <View style={S.todayInner}>
                                    <View style={{ flex: 1 }}>
                                        <Text style={S.todayPassages} numberOfLines={1}>
                                            {todayPassages.map(p => p.ref).join('・')}
                                        </Text>
                                        <Text style={S.todayBtnLabel}>開始今日讀經</Text>
                                    </View>
                                    <View style={S.todayArrow}><ChevR color="#fff" size={18} /></View>
                                </View>
                            </TouchableOpacity>
                        )}
                    </View>

                    {/* Monthly Calendar */}
                    <View style={S.calSection}>
                        <Text style={S.sectionLabel}>閱讀記錄</Text>
                        <View style={[S.calCard, lifted]}>

                            {/* Month nav */}
                            <View style={S.monthNav}>
                                <TouchableOpacity onPress={prevMonth} style={S.monthNavBtn}>
                                    <ChevL color={TEXT} size={18} />
                                </TouchableOpacity>
                                <Text style={S.monthTitle}>{viewYear} 年 {CHN_MONTHS[viewMonth]}</Text>
                                <TouchableOpacity onPress={nextMonth} style={S.monthNavBtn}>
                                    <ChevR color={TEXT} size={18} />
                                </TouchableOpacity>
                            </View>

                            {/* Day-of-week headers */}
                            <View style={S.weekRow}>
                                {CHN_DAYS.map(d => (
                                    <Text key={d} style={[S.weekHeader, { width: CELL_W }]}>{d}</Text>
                                ))}
                            </View>

                            {/* Calendar grid — rendered as explicit rows */}
                            {Array.from({ length: Math.ceil(cells.length / 7) }, (_, rowIdx) => (
                                <View key={rowIdx} style={S.calRow}>
                                    {cells.slice(rowIdx * 7, rowIdx * 7 + 7).map((dateNum, colIdx) => {
                                        if (dateNum === null) {
                                            return <View key={`e-${rowIdx}-${colIdx}`} style={S.calCellEmpty} />;
                                        }
                                        const cellDate = new Date(viewYear, viewMonth, dateNum);
                                        const planDay = dateToPlanDay(cellDate, startDate);
                                        const status = getDayStatus(planDay, currentDay, completedDays);
                                        const isToday = isSameDay(cellDate, today);
                                        const tappable = planDay !== null && status !== 'future';

                                        const Wrapper: any = tappable ? TouchableOpacity : View;

                                        const bg =
                                            status === 'done' ? ACC :
                                                status === 'today' ? CARD :
                                                    status === 'missed' ? '#FFF7ED' :
                                                        status === 'none' ? '#F2EFF4' :  // before plan start → same as future
                                                            '#F2EFF4'; // future

                                        const border = isToday ? { borderWidth: 2, borderColor: ACC } : {};

                                        return (
                                            <Wrapper key={`d-${dateNum}`}
                                                onPress={tappable ? () => planDay && onSelectDay(planDay) : undefined}
                                                activeOpacity={0.7}
                                                style={[S.calCell, { backgroundColor: bg }, border]}
                                            >
                                                <Text style={[S.calCellDate,
                                                status === 'done' ? { color: '#fff' } :
                                                    isToday ? { color: ACC, fontWeight: '900' } :
                                                        status === 'missed' ? { color: '#B35A14' } :
                                                            { color: '#BDB5C0' },
                                                ]}>{dateNum}</Text>
                                                {status === 'done' && <Check size={9} color="#fff" />}
                                                {status === 'missed' && <View style={S.missedDot} />}
                                                {isToday && !todayDone && <View style={S.todayDot} />}
                                            </Wrapper>
                                        );
                                    })}
                                </View>
                            ))}

                            {/* Legend */}
                            <View style={S.legend}>
                                {[
                                    { bg: ACC, border: undefined, label: '完成' },
                                    { bg: CARD, border: ACC, label: '今日' },
                                    { bg: '#FFF7ED', border: undefined, label: '待補' },
                                    { bg: '#F2EFF4', border: undefined, label: '未來' },
                                ].map(({ bg, border, label }) => (
                                    <View key={label} style={S.legendItem}>
                                        <View style={[S.legendDot, { backgroundColor: bg }, border && { borderWidth: 1.5, borderColor: border }]} />
                                        <Text style={S.legendText}>{label}</Text>
                                    </View>
                                ))}
                            </View>
                        </View>
                    </View>

                    <View style={{ height: 24 }} />
                </ScrollView>
            </SafeAreaView>
        </LinearGradient>
    );
}

// ══ READING SESSION ═══════════════════════════════════════════════════════════
function ReadingSession({ day, isToday, onComplete, onBack }: {
    day: number; isToday: boolean; onComplete: () => void; onBack: () => void;
}) {
    const theme = useTheme();
    const { GRAD, GRAD_LOC, GRAD_START, GRAD_END, ACC, SHD } = theme;
    const S = useMemo(() => createStyles(theme), [theme]);
    const lifted = useMemo(() => getLiftedStyle(SHD), [SHD]);

    const [idx, setIdx] = useState(0);
    const [ready, setReady] = useState(false);
    const cardsRef = useRef<ReadCard[]>([]);

    useEffect(() => {
        cardsRef.current = buildCards(day);
        setReady(true);
        setIdx(0);
    }, [day]);

    const cards = cardsRef.current;
    const total = cards.length;
    const cur = cards[idx];
    const isLast = idx === total - 1;

    const slide = useRef(new Animated.Value(0)).current;
    const mountAnim = useRef(new Animated.Value(0)).current;
    const isAnimRef = useRef(false);

    useEffect(() => {
        Animated.spring(mountAnim, { toValue: 1, friction: 8, tension: 50, useNativeDriver: true }).start();
    }, []);

    function springBack() {
        Animated.spring(slide, { toValue: 0, friction: 7, tension: 55, useNativeDriver: false }).start();
    }
    function fly(toX: number, then: () => void) {
        if (isAnimRef.current) return;
        isAnimRef.current = true;
        Animated.timing(slide, { toValue: toX, duration: 220, useNativeDriver: false }).start(({ finished }) => {
            isAnimRef.current = false;
            if (finished) then(); else springBack();
        });
    }
    function springIn(fromRight: boolean) {
        slide.setValue(fromRight ? W + 60 : -(W + 60));
        Animated.spring(slide, { toValue: 0, friction: 8, tension: 55, useNativeDriver: false }).start();
    }

    const navRef = useRef({ idx, total });
    navRef.current = { idx, total };
    const goNextRef = useRef(() => { });
    const goPrevRef = useRef(() => { });
    goNextRef.current = () => {
        const { idx: ci, total: tot } = navRef.current;
        if (ci < tot - 1) fly(-(W + 60), () => { setIdx(ci + 1); springIn(true); });
        else springBack();
    };
    goPrevRef.current = () => {
        const { idx: ci } = navRef.current;
        if (ci > 0) fly(W + 60, () => { setIdx(ci - 1); springIn(false); });
        else springBack();
    };

    const pan = useRef(PanResponder.create({
        onMoveShouldSetPanResponder: (_, { dx, dy }) =>
            !isAnimRef.current && Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 10,
        onPanResponderMove: (_, { dx }) => { if (!isAnimRef.current) slide.setValue(dx); },
        onPanResponderRelease: (_, { dx }) => {
            if (dx < -SWIPE) goNextRef.current();
            else if (dx > SWIPE) goPrevRef.current();
            else springBack();
        },
    })).current;

    const rotate = slide.interpolate({ inputRange: [-W, 0, W], outputRange: ['-3deg', '0deg', '3deg'], extrapolate: 'clamp' });

    if (!ready || !cur) return (
        <LinearGradient colors={[...GRAD] as [string, string, ...string[]]} locations={GRAD_LOC} start={GRAD_START} end={GRAD_END} style={{ flex: 1 }}>
            <SafeAreaView style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 15, fontWeight: '600' }}>載入中…</Text>
            </SafeAreaView>
        </LinearGradient>
    );

    return (
        <LinearGradient colors={[...GRAD] as [string, string, ...string[]]} locations={GRAD_LOC} start={GRAD_START} end={GRAD_END} style={{ flex: 1 }}>
            <SafeAreaView style={{ flex: 1 }}>
                <View style={S.readHeader}>
                    <TouchableOpacity onPress={onBack} style={S.backBtn}><ChevL color="rgba(255,255,255,0.9)" size={24} /></TouchableOpacity>
                    <View style={{ alignItems: 'center' }}>
                        <Text style={S.readSub}>{isToday ? '今日閱讀' : '補讀'}</Text>
                        <Text style={S.readDay}>第 {day} 天</Text>
                    </View>
                    <View style={{ width: 44 }} />
                </View>

                <View style={S.dotsRow}>
                    {cards.map((c, i) => {
                        const active = i === idx, passed = i < idx;
                        const newCh = i > 0 && cards[i - 1].chapterIdx !== c.chapterIdx;
                        return (
                            <View key={i} style={{ flexDirection: 'row', alignItems: 'center' }}>
                                {newCh && <View style={{ width: 8 }} />}
                                <View style={[S.dot,
                                active ? { backgroundColor: '#fff', width: 18 } :
                                    passed ? { backgroundColor: 'rgba(255,255,255,0.55)', width: 6 } :
                                        { backgroundColor: 'rgba(255,255,255,0.22)', width: 6 },
                                ]} />
                            </View>
                        );
                    })}
                </View>

                <View style={S.cardArea} {...pan.panHandlers}>
                    <Animated.View style={{
                        opacity: mountAnim,
                        transform: [{ translateY: mountAnim.interpolate({ inputRange: [0, 1], outputRange: [30, 0] }) }],
                        width: W - 40,
                    }}>
                        <Animated.View style={[S.card, lifted, { transform: [{ translateX: slide }, { rotate }] }]}>
                            <View style={S.cardTop}>
                                <View>
                                    <Text style={S.cardBook}>{cur.book}</Text>
                                    <Text style={S.cardChapter}>第 {cur.chapter} 章</Text>
                                </View>
                                <View style={S.chunkBadge}>
                                    <Text style={S.chunkText}>{cur.chunkIdx + 1}/{cur.totalChunks}</Text>
                                </View>
                            </View>
                            <View style={S.divider} />
                            <View style={S.versesWrap}>
                                {cur.verses.map((v, vi) => (
                                    <View key={vi} style={S.verseRow}>
                                        <Text style={S.verseNum}>{v.verseNum}</Text>
                                        <Text style={S.verseText} numberOfLines={4}>{v.text}</Text>
                                    </View>
                                ))}
                            </View>
                            <View style={S.divider} />
                            <View style={S.cardFooter}>
                                <Text style={S.pageCount}>{idx + 1} / {total} 頁</Text>
                                {isLast ? (
                                    <HoldButton onComplete={onComplete} theme={theme} S={S} />
                                ) : (
                                    <TouchableOpacity onPress={() => goNextRef.current()} style={S.nextBtn} activeOpacity={0.75}>
                                        <Text style={S.nextBtnText}>下一頁</Text>
                                        <ChevR color={ACC} size={14} />
                                    </TouchableOpacity>
                                )}
                            </View>
                        </Animated.View>
                    </Animated.View>
                </View>
            </SafeAreaView>
        </LinearGradient>
    );
}

// ══ MAIN SCREEN ═══════════════════════════════════════════════════════════════
export default function ReadScreen() {
    const router = useRouter();
    const { currentDay, completedDays, startDate, completeDay } = useBibleStore();
    const [mode, setMode] = useState<'calendar' | 'reading'>('calendar');
    const [selectedDay, setSelectedDay] = useState(currentDay);
    const [showCompletion, setShowCompletion] = useState(false);

    function openDay(day: number) { setSelectedDay(day); setMode('reading'); }

    async function handleComplete() {
        await completeDay(selectedDay);
        try {
            const H = await import('expo-haptics');
            await H.notificationAsync(H.NotificationFeedbackType.Success);
        } catch { }
        setShowCompletion(true);
    }

    if (mode === 'reading') {
        return (
            <>
                <ReadingSession day={selectedDay} isToday={selectedDay === currentDay}
                    onComplete={handleComplete} onBack={() => setMode('calendar')} />
                <CompletionModal
                    visible={showCompletion}
                    day={selectedDay}
                    onClose={() => setShowCompletion(false)}
                    onGoHome={() => { setShowCompletion(false); setMode('calendar'); }}
                />
            </>
        );
    }
    return (
        <CalendarView currentDay={currentDay} completedDays={completedDays}
            startDate={startDate} onSelectDay={openDay} />
    );
}

// ── Styles ────────────────────────────────────────────────────────────────────
const createStyles = (t: ThemeColors) => StyleSheet.create({
    calScroll: { paddingHorizontal: 20, paddingTop: 10, gap: 14 },
    calTitle: {
        fontSize: 26, fontWeight: '900', color: '#fff',
        textShadowColor: 'rgba(0,0,0,0.12)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 4,
        ...(Platform.OS === 'ios' ? { fontFamily: 'Georgia' } : {})
    },
    sectionLabel: { fontSize: 11, fontWeight: '700', color: 'rgba(255,255,255,0.7)', letterSpacing: 1.5, textTransform: 'uppercase' },

    statCard: { backgroundColor: t.CARD, borderRadius: 20, padding: 18, gap: 10 },
    statRow: { flexDirection: 'row', alignItems: 'center' },
    statDiv: { position: 'absolute', left: 0, top: 4, bottom: 4, width: 1, backgroundColor: 'rgba(0,0,0,0.06)' },
    statNum: { fontSize: 22, fontWeight: '900', color: t.TEXT },
    statLabel: { fontSize: 10, fontWeight: '600', color: t.MUTED },
    progTrack: { height: 5, backgroundColor: 'rgba(0,0,0,0.06)', borderRadius: 3, overflow: 'hidden' },
    progFill: { height: 5, backgroundColor: t.ACC, borderRadius: 3 },
    progPct: { fontSize: 10, fontWeight: '600', color: t.MUTED, textAlign: 'right' },

    todaySection: { gap: 8 },
    todayCard: { borderRadius: 20 },
    todayDoneRow: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 18 },
    todayCheck: { width: 40, height: 40, borderRadius: 20, backgroundColor: t.ACCL, alignItems: 'center', justifyContent: 'center' },
    todayDoneTitle: { fontSize: 15, fontWeight: '800', color: t.TEXT },
    todayDoneChap: { fontSize: 12, color: t.MUTED, fontWeight: '600', marginTop: 2 },
    todayInner: { flexDirection: 'row', alignItems: 'center', padding: 20, gap: 12 },
    todayPassages: { color: 'rgba(255,255,255,0.75)', fontSize: 12, fontWeight: '600', marginBottom: 4 },
    todayBtnLabel: { color: '#fff', fontSize: 18, fontWeight: '900', letterSpacing: -0.3 },
    todayArrow: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' },

    calSection: { gap: 8 },
    calCard: { backgroundColor: t.CARD, borderRadius: 20, padding: 16, gap: 8 },
    monthNav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
    monthNavBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
    monthTitle: { fontSize: 15, fontWeight: '800', color: t.TEXT },
    weekRow: { flexDirection: 'row', gap: CELL_GAP },
    weekHeader: { flex: 1, textAlign: 'center', fontSize: 10, fontWeight: '700', color: t.MUTED, paddingBottom: 4 },
    calRow: { flexDirection: 'row', gap: CELL_GAP, marginBottom: CELL_GAP },
    calCellEmpty: { flex: 1, height: CELL_W + 8 },
    calCell: { flex: 1, height: CELL_W + 8, borderRadius: 9, alignItems: 'center', justifyContent: 'center', gap: 2 },
    calCellDate: { fontSize: 12, fontWeight: '700' },
    missedDot: { width: 5, height: 5, borderRadius: 2.5, backgroundColor: '#E07830' },
    todayDot: { width: 5, height: 5, borderRadius: 2.5, backgroundColor: t.ACC },
    legend: { flexDirection: 'row', gap: 12, flexWrap: 'wrap', marginTop: 4 },
    legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    legendDot: { width: 12, height: 12, borderRadius: 3 },
    legendText: { fontSize: 10, fontWeight: '600', color: t.MUTED },

    readHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 4 },
    backBtn: { width: 44, height: 44, justifyContent: 'center' },
    readSub: { fontSize: 10, fontWeight: '600', color: 'rgba(255,255,255,0.65)', letterSpacing: 1.5, textTransform: 'uppercase' },
    readDay: {
        fontSize: 19, fontWeight: '800', color: '#fff',
        textShadowColor: 'rgba(0,0,0,0.1)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 3,
        ...(Platform.OS === 'ios' ? { fontFamily: 'Georgia' } : {})
    },

    dotsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 6, gap: 4, flexWrap: 'wrap', paddingHorizontal: 20 },
    dot: { height: 5, borderRadius: 3 },

    cardArea: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20, paddingBottom: 12 },
    card: { backgroundColor: t.CARD, borderRadius: 24, padding: 22, gap: 14, width: '100%' },
    cardTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
    cardBook: { fontSize: 10, fontWeight: '700', letterSpacing: 1.5, textTransform: 'uppercase', color: t.MUTED },
    cardChapter: { fontSize: 18, fontWeight: '900', color: t.TEXT, ...(Platform.OS === 'ios' ? { fontFamily: 'Georgia' } : {}) },
    chunkBadge: { backgroundColor: 'rgba(0,0,0,0.04)', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 5 },
    chunkText: { fontSize: 12, fontWeight: '700', color: t.MUTED },
    divider: { height: 1, backgroundColor: 'rgba(0,0,0,0.06)' },
    versesWrap: { gap: 10 },
    verseRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
    verseNum: { fontSize: 11, fontWeight: '800', color: t.ACC, minWidth: 22, paddingTop: 2, textAlign: 'right' },
    verseText: {
        flex: 1, fontSize: Platform.OS === 'ios' ? 15 : 13, lineHeight: Platform.OS === 'ios' ? 24 : 20,
        color: t.TEXT, fontWeight: '400', letterSpacing: 0.2, ...(Platform.OS === 'ios' ? { fontFamily: 'Georgia' } : {})
    },
    cardFooter: { gap: 8 },
    pageCount: { fontSize: 10, fontWeight: '600', color: t.MUTED, textAlign: 'center' },
    nextBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 12, backgroundColor: 'rgba(0,0,0,0.03)', borderRadius: 12 },
    nextBtnText: { fontSize: 14, fontWeight: '700', color: t.ACC },
    holdWrap: { borderRadius: 14, overflow: 'hidden' },
    holdBtn: { height: 52, borderRadius: 14, overflow: 'hidden', justifyContent: 'center', alignItems: 'center' },
    holdText: { fontSize: 14, fontWeight: '700', color: t.TEXT, zIndex: 2 },
});
