import { Text } from '../../src/components/ReadableText';
import { useRef, useState, useEffect, useMemo } from 'react';
import { View, StyleSheet, Animated, ScrollView, PanResponder, Platform, Pressable, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useLocalSearchParams, useRouter } from 'expo-router';
import { useBibleStore, dateToPlanDay, planDayToDate } from '../../src/store/useBibleStore';
import { buildReadingCards as buildCards, getDayPassages, type ReadingCard as ReadCard } from '../../src/utils/readingPlan';
import PwaReadingSession from '../../src/components/PwaReadingSession';
import { useTheme, type ThemeColors } from '../../src/store/useThemeStore';
import CompletionModal from '../CompletionModal';
import AppIcon from '../../src/components/AppIcon';
import { getLiftedStyle } from '../../src/utils/ui';
import { useAppWidth } from '../../src/utils/layout';
import { READING_MAX_WIDTH } from '../../src/utils/responsiveLayout';
import { useReducedMotion } from '../../src/utils/motion';
import { TAB_CONTENT_EDGES, useThemedTabBarStyle } from '../../src/utils/tabBar';
import { useReaderStore } from '../../src/store/useReaderStore';
import { READING_FONTS } from '../../src/utils/readingPosition';
import ReadingStatus from '../../src/components/ReadingStatus';

const COLS = 7;
const CELL_GAP = 4;
function calendarCellWidth(w: number): number {
    return Math.floor((w - 40 - CELL_GAP * (COLS - 1)) / COLS) - 1;
}

const SWIPE = 70;
const HOLD_MS = 1500;

// ── Types ─────────────────────────────────────────────────────────────────────
type DayStatus = 'done' | 'today' | 'missed' | 'future' | 'none';

// ── Helpers ───────────────────────────────────────────────────────────────────
const CHN_MONTHS = ['一月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'];
const CHN_DAYS = ['日', '一', '二', '三', '四', '五', '六'];

function getDayStatus(planDay: number | null, currentDay: number, completed: number[]): DayStatus {
    if (planDay === null) return 'none';
    if (completed.includes(planDay)) return 'done';
    if (planDay === currentDay) return 'today';
    if (planDay < currentDay) return 'missed';
    return 'future';
}
function isSameDay(a: Date, b: Date) {
    return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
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
        anim.current.start();
    }
    function onOut() {
        Animated.spring(scl, { toValue: 1, useNativeDriver: true, speed: 50 }).start();
        if (!done.current) { anim.current?.stop(); Animated.timing(prog, { toValue: 0, duration: 280, useNativeDriver: false }).start(); }
    }
    function completeOnce() {
        if (done.current) return;
        done.current = true;
        onComplete();
    }
    return (
        <Animated.View style={[S.holdWrap, { transform: [{ scale: scl }] }]}>
            <Pressable
                onPressIn={onIn}
                onPressOut={onOut}
                onLongPress={completeOnce}
                onPress={Platform.OS === 'web' ? completeOnce : undefined}
                delayLongPress={HOLD_MS}
                accessibilityRole="button"
                accessibilityLabel="按住完成這一天的閱讀"
                accessibilityHint={Platform.OS === 'web' ? '點一下完成' : '按住一點五秒完成'}
                style={S.holdBtn}
            >
                <View style={[StyleSheet.absoluteFill, { backgroundColor: theme.ACCL, borderRadius: 14 }]} />
                <Animated.View style={[StyleSheet.absoluteFill, { width: barW, backgroundColor: theme.ACC, borderRadius: 14, opacity: 0.85 }]} />
                <Text style={S.holdText}>長按完成讀經</Text>
            </Pressable>
        </Animated.View>
    );
}

// ══ CALENDAR VIEW ════════════════════════════════════════════════════════════
function CalendarView({ currentDay, completedDays, startDate, onSelectDay }: {
    currentDay: number; completedDays: number[]; startDate: string; onSelectDay: (day: number) => void;
}) {
    const W = useAppWidth();
    const CELL_W = calendarCellWidth(W);
    const theme = useTheme();
    const { GRAD, GRAD_LOC, GRAD_START, GRAD_END, ACC, TEXT, MUTED, CARD, BORDER, ACCM, SHD } = theme;
    const S = useMemo(() => createStyles(theme, CELL_W), [theme, CELL_W]);
    const lifted = useMemo(() => getLiftedStyle(SHD), [SHD]);

    const today = new Date();
    const [viewYear, setViewYear] = useState(today.getFullYear());
    const [viewMonth, setViewMonth] = useState(today.getMonth()); // 0-based

    const todayPassages = useMemo(() => getDayPassages(currentDay), [currentDay]);
    const todayDone = completedDays.includes(currentDay);
    const bookmark = useReaderStore(s => s.bookmarks[`${startDate}:${currentDay}`]);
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
        <View style={{ flex: 1, backgroundColor: theme.BG }}>
            <SafeAreaView edges={TAB_CONTENT_EDGES} style={{ flex: 1 }}>
                <ScrollView contentContainerStyle={S.calScroll} showsVerticalScrollIndicator={false}>

                    {/* Title + Stats */}
                    <Text style={S.calTitle}>讀經進度</Text>
                    <View style={[S.statCard, lifted]}>
                        <View style={S.statRow}>
                            {[
                                { n: done, l: '已完成', c: ACC },
                                { n: missed, l: '待補讀', c: MUTED },
                                { n: 365 - done, l: '剩餘', c: MUTED },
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
                            <View style={[S.todayCard, lifted, { backgroundColor: CARD, borderColor: BORDER }]}>
                                <View style={S.todayDoneRow}>
                                    <View style={S.todayCheck}><AppIcon name="check" size={18} color={ACC} strokeWidth={2.5} /></View>
                                    <View style={{ flex: 1 }}>
                                        <Text style={S.todayDoneTitle}>今日已完成！</Text>
                                        <Text style={S.todayDoneChap} numberOfLines={1}>
                                            {todayPassages.map(p => p.ref).join('・')}
                                        </Text>
                                    </View>
                                </View>
                            </View>
                        ) : (
                            <TouchableOpacity
                                onPress={() => onSelectDay(currentDay)}
                                activeOpacity={0.85}
                                style={[S.todayCard, lifted, { backgroundColor: ACC }]}
                                accessibilityRole="button"
                                accessibilityLabel={`${bookmark ? '接續' : '開始'}第 ${currentDay} 天閱讀`}
                            >
                                <View style={S.todayInner}>
                                    <View style={{ flex: 1 }}>
                                        <Text style={S.todayPassages} numberOfLines={1}>
                                            {todayPassages.map(p => p.ref).join('・')}
                                        </Text>
                                        <Text style={S.todayBtnLabel}>{bookmark ? '接續今日閱讀' : '開始今日閱讀'}</Text>
                                    </View>
                                    <View style={S.todayArrow}><AppIcon name="arrow-right" color={theme.ON_ACC} size={18} strokeWidth={2.2} /></View>
                                </View>
                            </TouchableOpacity>
                        )}
                    </View>

                    <ReadingStatus />
                    {/* Monthly Calendar */}
                    <View style={S.calSection}>
                        <Text style={S.sectionLabel}>閱讀記錄</Text>
                        <View style={[S.calCard, lifted]}>

                            {/* Month nav */}
                            <View style={S.monthNav}>
                                <TouchableOpacity onPress={prevMonth} style={S.monthNavBtn} accessibilityRole="button" accessibilityLabel="上一個月" hitSlop={8}>
                                    <AppIcon name="chevron-left" color={TEXT} size={18} />
                                </TouchableOpacity>
                                <Text style={S.monthTitle}>{viewYear} 年 {CHN_MONTHS[viewMonth]}</Text>
                                <TouchableOpacity onPress={nextMonth} style={S.monthNavBtn} accessibilityRole="button" accessibilityLabel="下一個月" hitSlop={8}>
                                    <AppIcon name="chevron-right" color={TEXT} size={18} />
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
                                                    status === 'missed' ? `${ACC}18` :
                                                        'transparent';

                                        const border = isToday ? { borderWidth: 2, borderColor: ACC } : {};

                                        return (
                                            <Wrapper key={`d-${dateNum}`}
                                                onPress={tappable ? () => planDay && onSelectDay(planDay) : undefined}
                                                activeOpacity={0.7}
                                                accessibilityRole={tappable ? 'button' : undefined}
                                                accessibilityLabel={tappable ? `${viewMonth + 1}月${dateNum}日，第 ${planDay} 天，${status === 'done' ? '已完成' : '尚未完成'}` : undefined}
                                                style={[S.calCell, { backgroundColor: bg }, border]}
                                            >
                                                <Text style={[S.calCellDate,
                                                status === 'done' ? { color: theme.ON_ACC } :
                                                    isToday ? { color: ACC, fontWeight: '600' } :
                                                        status === 'missed' ? { color: ACCM } :
                                                            { color: MUTED },
                                                ]}>{dateNum}</Text>
                                                {status === 'done' && <AppIcon name="check" size={9} color={theme.ON_ACC} strokeWidth={3} />}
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
                                    { bg: `${ACC}18`, border: undefined, label: '待補' },
                                    { bg: 'transparent', border: BORDER, label: '未來' },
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
        </View>
    );
}

// ══ READING SESSION ═══════════════════════════════════════════════════════════
function ReadingSession({ day, isToday, onComplete, onBack }: {
    day: number; isToday: boolean; onComplete: () => void; onBack: () => void;
}) {
    const W = useAppWidth(READING_MAX_WIDTH);
    const reducedMotion = useReducedMotion();
    const reducedMotionRef = useRef(reducedMotion);
    reducedMotionRef.current = reducedMotion;
    const CELL_W = calendarCellWidth(W);
    const theme = useTheme();
    const font = useReaderStore(s => s.font);
    const { GRAD, GRAD_LOC, GRAD_START, GRAD_END, ACC, SHD } = theme;
    const S = useMemo(() => createStyles(theme, CELL_W), [theme, CELL_W]);
    const lifted = useMemo(() => getLiftedStyle(SHD), [SHD]);

    const [idx, setIdx] = useState(0);
    const [ready, setReady] = useState(false);
    const cardsRef = useRef<ReadCard[]>([]);

    useEffect(() => {
        let active = true;
        setReady(false);
        buildCards(day)
            .then(cards => {
                if (!active) return;
                cardsRef.current = cards;
                setReady(true);
                setIdx(0);
            })
            .catch(() => {
                if (!active) return;
                cardsRef.current = [];
                setReady(true);
            });
        return () => { active = false; };
    }, [day]);

    const cards = cardsRef.current;
    const total = cards.length;
    const cur = cards[idx];
    const isLast = idx === total - 1;

    const slide = useRef(new Animated.Value(0)).current;
    const mountAnim = useRef(new Animated.Value(1)).current;
    const isAnimRef = useRef(false);

    function springBack() {
        if (reducedMotionRef.current) { slide.setValue(0); return; }
        Animated.spring(slide, { toValue: 0, friction: 7, tension: 55, useNativeDriver: false }).start();
    }
    function fly(toX: number, then: () => void) {
        if (reducedMotionRef.current) { then(); return; }
        if (isAnimRef.current) return;
        isAnimRef.current = true;
        Animated.timing(slide, { toValue: toX, duration: 220, useNativeDriver: false }).start(({ finished }) => {
            isAnimRef.current = false;
            if (finished) then(); else springBack();
        });
    }
    function springIn(fromRight: boolean) {
        if (reducedMotionRef.current) { slide.setValue(0); return; }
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
        <View style={{ flex: 1, backgroundColor: theme.BG }}>
            <SafeAreaView style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: theme.SUB, fontSize: 15, fontWeight: '600' }}>
                    {ready ? '載入失敗，請返回重試' : '載入中…'}
                </Text>
            </SafeAreaView>
        </View>
    );

    return (
        <View style={{ flex: 1, backgroundColor: theme.BG }}>
            <SafeAreaView style={{ flex: 1 }}>
                <View style={S.readHeader}>
                    <TouchableOpacity onPress={onBack} style={S.backBtn} accessibilityRole="button" accessibilityLabel="返回閱讀日曆" hitSlop={8}>
                        <AppIcon name="chevron-left" color={theme.TEXT} size={24} strokeWidth={2.2} />
                    </TouchableOpacity>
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
                                active ? { backgroundColor: ACC, width: 18 } :
                                    passed ? { backgroundColor: `${ACC}88`, width: 6 } :
                                        { backgroundColor: `${ACC}35`, width: 6 },
                                ]} />
                            </View>
                        );
                    })}
                </View>

                <ScrollView key={idx} style={{ flex: 1 }} contentContainerStyle={S.cardArea} showsVerticalScrollIndicator={false} {...pan.panHandlers}>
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
                                        <Text style={[S.verseText, { fontSize: READING_FONTS[font], lineHeight: Math.round(READING_FONTS[font] * 1.85) }]}>{v.text}</Text>
                                    </View>
                                ))}
                            </View>
                            <View style={S.divider} />
                            <View style={S.cardFooter}>
                                <Text style={S.pageCount}>{idx + 1} / {total} 頁</Text>
                                {isLast ? (
                                    <HoldButton onComplete={onComplete} theme={theme} S={S} />
                                ) : (
                                    <TouchableOpacity onPress={() => goNextRef.current()} style={S.nextBtn} activeOpacity={0.75} accessibilityRole="button" accessibilityLabel="下一頁">
                                        <Text style={S.nextBtnText}>下一頁</Text>
                                        <AppIcon name="chevron-right" color={ACC} size={14} strokeWidth={2.2} />
                                    </TouchableOpacity>
                                )}
                            </View>
                        </Animated.View>
                    </Animated.View>
                </ScrollView>
            </SafeAreaView>
        </View>
    );
}

// ══ MAIN SCREEN ═══════════════════════════════════════════════════════════════
export default function ReadScreen() {
    const navigation = useNavigation();
    const router = useRouter();
    const { day: requestedDay, today: openToday } = useLocalSearchParams<{ day?: string; today?: string }>();
    const { currentDay, completedDays, startDate, completeDay } = useBibleStore();
    const [mode, setMode] = useState<'calendar' | 'reading'>('calendar');
    const [selectedDay, setSelectedDay] = useState(currentDay);
    const [showCompletion, setShowCompletion] = useState(false);
    const tabBarStyle = useThemedTabBarStyle();

    useEffect(() => {
        const day = openToday === '1' ? currentDay : Number(requestedDay);
        if ((requestedDay || openToday === '1') && Number.isInteger(day) && day >= 1 && day <= 365) {
            setSelectedDay(day);
            setMode('reading');
        }
    }, [requestedDay, openToday, currentDay, router]);

    useEffect(() => {
        navigation.setOptions({
            tabBarStyle: mode === 'reading' ? { ...tabBarStyle, display: 'none' } : tabBarStyle,
        });
    }, [mode, navigation, tabBarStyle]);

    function openDay(day: number) { setSelectedDay(day); setMode('reading'); router.setParams({ day: String(day) }); }
    function leaveReading() { setMode('calendar'); router.setParams({ day: undefined, today: undefined }); }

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
                {Platform.OS === 'web'
                    ? <PwaReadingSession key={`${startDate}:${selectedDay}`} day={selectedDay} isToday={selectedDay === currentDay} onComplete={handleComplete} onBack={leaveReading} />
                    : <ReadingSession day={selectedDay} isToday={selectedDay === currentDay} onComplete={handleComplete} onBack={leaveReading} />}
                <CompletionModal
                    visible={showCompletion}
                    day={selectedDay}
                    onClose={() => setShowCompletion(false)}
                    onGoHome={() => { setShowCompletion(false); leaveReading(); }}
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
const createStyles = (t: ThemeColors, CELL_W: number) => StyleSheet.create({
    // Page layout
    calScroll: { paddingHorizontal: 20, paddingTop: 26, paddingBottom: 32, gap: 22 },

// ── Headers ──
    calTitle: {
        fontSize: 25, fontWeight: '600', color: t.TEXT, paddingHorizontal: 4, paddingBottom: 4,
    },
    sectionLabel: { fontSize: 14, fontWeight: '600', color: t.TEXT, paddingBottom: 3 },

    // ── Stats card ──
    statCard: { paddingVertical: 12, gap: 16, borderBottomWidth: 1, borderColor: t.BORDER },
    statRow: { flexDirection: 'row', alignItems: 'center' },
    statDiv: { position: 'absolute', left: 0, top: 4, bottom: 4, width: 1, backgroundColor: t.BORDER },
    statNum: { fontSize: 22, fontWeight: '600', color: t.TEXT },
    statLabel: { fontSize: 11, fontWeight: '600', color: t.MUTED, letterSpacing: 0.3 },
    progTrack: { height: 3, backgroundColor: t.BORDER, borderRadius: 2, overflow: 'hidden' },
    progFill: { height: 3, backgroundColor: t.ACC, borderRadius: 2 },
    progPct: { fontSize: 11, fontWeight: '600', color: t.MUTED, textAlign: 'right' },

    // ── Today section ──
    todaySection: { gap: 8 },
    todayCard: { borderRadius: 12, borderWidth: 1 },
    todayDoneRow: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 18 },
    todayCheck: { width: 40, height: 40, borderRadius: 12, backgroundColor: t.ACCL, alignItems: 'center', justifyContent: 'center' },
    todayDoneTitle: { fontSize: 15, fontWeight: '700', color: t.TEXT },
    todayDoneChap: { fontSize: 12, color: t.MUTED, fontWeight: '500', marginTop: 2 },
    todayInner: { flexDirection: 'row', alignItems: 'center', padding: 20, gap: 12 },
    todayPassages: { color: t.ON_ACC, fontSize: 12, fontWeight: '500', marginBottom: 4 },
    todayBtnLabel: { color: t.ON_ACC, fontSize: 18, fontWeight: '600', letterSpacing: -0.3 },
    todayArrow: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },

    // ── Calendar card ──
    calSection: { gap: 8 },
    calCard: { paddingVertical: 16, gap: 8, borderTopWidth: 1, borderColor: t.BORDER },
    monthNav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
    monthNavBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
    monthTitle: { fontSize: 15, fontWeight: '700', color: t.TEXT },
    weekRow: { flexDirection: 'row', gap: CELL_GAP },
    weekHeader: { flex: 1, textAlign: 'center', fontSize: 11, fontWeight: '600', color: t.MUTED, paddingBottom: 4 },
    calRow: { flexDirection: 'row', gap: CELL_GAP, marginBottom: CELL_GAP },
    calCellEmpty: { flex: 1, height: CELL_W + 8 },
    calCell: { flex: 1, height: Math.max(44, CELL_W + 8), borderRadius: 9, alignItems: 'center', justifyContent: 'center', gap: 2 },
    calCellDate: { fontSize: 12, fontWeight: '600' },
    missedDot: { width: 5, height: 5, borderRadius: 2.5, backgroundColor: t.SUB },
    todayDot: { width: 5, height: 5, borderRadius: 2.5, backgroundColor: t.ACC },
    legend: { flexDirection: 'row', gap: 12, flexWrap: 'wrap', marginTop: 4 },
    legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    legendDot: { width: 12, height: 12, borderRadius: 3 },
    legendText: { fontSize: 11, fontWeight: '500', color: t.MUTED },

    // ── Reading header ──
    readHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 4 },
    backBtn: { width: 44, height: 44, justifyContent: 'center' },
    readSub: { fontSize: 12, fontWeight: '500', color: t.MUTED },
    readDay: {
        fontSize: 19, fontWeight: '700', color: t.TEXT,
        letterSpacing: -0.3,
    },

    dotsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 6, gap: 4, flexWrap: 'wrap', paddingHorizontal: 20 },
    dot: { height: 5, borderRadius: 3 },

    // ── Verse cards ──
    cardArea: { flexGrow: 1, alignItems: 'center', paddingHorizontal: 20, paddingTop: 20, paddingBottom: 24 },
    card: {
        backgroundColor: t.BG, borderRadius: 12, padding: 16, gap: 20, width: '100%',
        borderWidth: 0,
    },
    cardTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
    cardBook: { fontSize: 11, fontWeight: '600', letterSpacing: 1.5, textTransform: 'uppercase', color: t.MUTED },
    cardChapter: { fontSize: 18, fontWeight: '700', color: t.TEXT, letterSpacing: -0.3 },
    chunkBadge: { backgroundColor: t.BORDER, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 5 },
    chunkText: { fontSize: 12, fontWeight: '600', color: t.MUTED },
    divider: { height: 1, backgroundColor: t.BORDER },
    versesWrap: { gap: 10 },
    verseRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
    verseNum: { fontSize: 11, fontWeight: '700', color: t.ACC, minWidth: 22, paddingTop: 2, textAlign: 'right' },
    verseText: {
        flex: 1, fontSize: 18, lineHeight: 33,
        color: t.TEXT, fontWeight: '400', letterSpacing: 0.3,
    },
    cardFooter: { gap: 8 },
    pageCount: { fontSize: 11, fontWeight: '500', color: t.MUTED, textAlign: 'center' },
    nextBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 12, backgroundColor: t.BORDER, borderRadius: 12 },
    nextBtnText: { fontSize: 14, fontWeight: '600', color: t.ACC },
    holdWrap: { borderRadius: 14, overflow: 'hidden' },
    holdBtn: { height: 52, borderRadius: 14, overflow: 'hidden', justifyContent: 'center', alignItems: 'center' },
    holdText: { fontSize: 15, fontWeight: '600', color: t.TEXT, zIndex: 2 },
});
