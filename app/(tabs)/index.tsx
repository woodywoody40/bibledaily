import { useEffect, useRef, useMemo, useState } from 'react';
import {
    View, Text, StyleSheet, ScrollView,
    TouchableOpacity, Dimensions, Platform, Animated, Alert
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import Svg, { Path, Circle, Defs, LinearGradient as SvgGrad, Stop, Rect } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useBibleStore } from '../../src/store/useBibleStore';
import { useAuthStore } from '../../src/services/auth';
import { useTheme, type ThemeColors } from '../../src/store/useThemeStore';
import { useTeamStore, type TeamMember } from '../../src/store/useTeamStore';
import FreezeToast from '../../src/components/FreezeToast';

const { width } = Dimensions.get('window');
const CARD_W = width - 40;
const COLS = 25;
const GAP = 3;
const CELL = Math.floor((CARD_W - 32 - GAP * (COLS - 1)) / COLS);

function getFloatStyle(SHD: string) {
    return {
        shadowColor: SHD,
        shadowOffset: { width: 0, height: 12 },
        shadowOpacity: 0.22,
        shadowRadius: 44,
        elevation: 14,
        borderTopWidth: 0.8,
        borderTopColor: 'rgba(255,255,255,0.05)',
        borderLeftWidth: 0.5,
        borderLeftColor: 'rgba(255,255,255,0.05)',
        borderRightWidth: 0,
        borderBottomWidth: 0,
    } as const;
}

function RingProgress({ value, max, size = 110, theme }: { value: number; max: number; size?: number; theme: ThemeColors }) {
    const { ACC, ACCM } = theme;
    const r = (size - 18) / 2;
    const circ = 2 * Math.PI * r;
    const used = Math.min(value / max, 1) * circ;
    const cx = size / 2;
    return (
        <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
            <Defs>
                <SvgGrad id="rg" x1="0%" y1="0%" x2="100%" y2="100%">
                    <Stop offset="0%" stopColor={ACCM} />
                    <Stop offset="100%" stopColor={ACC} />
                </SvgGrad>
            </Defs>
            <Circle cx={cx} cy={cx} r={r} stroke="rgba(0,0,0,0.06)" strokeWidth={11} fill="none" />
            <Circle cx={cx} cy={cx} r={r}
                stroke="url(#rg)" strokeWidth={11} fill="none"
                strokeDasharray={`${used} ${circ - used}`}
                strokeDashoffset={circ / 4} strokeLinecap="round" />
        </Svg>
    );
}

function ArrowRight() {
    return (
        <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
            <Path d="M5 12h14M12 5l7 7-7 7" stroke="#fff" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
    );
}

function FadeUp({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
    const anim = useRef(new Animated.Value(0)).current;
    useEffect(() => {
        Animated.spring(anim, { toValue: 1, delay, friction: 8, tension: 45, useNativeDriver: true }).start();
    }, []);
    const opacity = anim;
    const translateY = anim.interpolate({ inputRange: [0, 1], outputRange: [28, 0] });
    return (
        <Animated.View style={{ opacity, transform: [{ translateY }] }}>
            {children}
        </Animated.View>
    );
}

// ── Shield icon for freeze ticket display ──────────────────────────────────────
function ShieldIcon({ color, size = 14 }: { color: string; size?: number }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path
                d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"
                stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round"
            />
        </Svg>
    );
}

// ── Squad status bar component ─────────────────────────────────────────────────
function SquadStatusBar({ members, theme, floatStyle }: {
    members: TeamMember[];
    theme: ThemeColors;
    floatStyle: object;
}) {
    // Show max 4 members
    const visible = members.slice(0, 4);
    const todayPlanDay = useBibleStore(s => s.currentDay);

    return (
        <View style={[squadStyles.container, { backgroundColor: theme.CARD }, floatStyle]}>
            <View style={squadStyles.header}>
                <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
                    <Path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"
                        stroke={theme.ACC} strokeWidth={2} strokeLinecap="round" />
                    <Circle cx="9" cy="7" r="4" stroke={theme.ACC} strokeWidth={2} />
                    <Path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"
                        stroke={theme.ACC} strokeWidth={2} strokeLinecap="round" />
                </Svg>
                <Text style={[squadStyles.label, { color: theme.MUTED }]}>讀經小隊</Text>
            </View>

            <View style={squadStyles.membersRow}>
                {visible.map((m, i) => {
                    const hasDoneToday = m.currentDay > todayPlanDay;
                    const avatarColors = ['#6366F1', '#EC4899', '#F59E0B', '#10B981'];
                    const avatarColor = avatarColors[i % avatarColors.length];
                    return (
                        <View key={m.id} style={squadStyles.memberPill}>
                            <View style={[
                                squadStyles.statusDot,
                                { backgroundColor: hasDoneToday ? '#22C55E' : '#D1D5DB' },
                            ]} />
                            <View style={[squadStyles.avatarCircle, { backgroundColor: avatarColor + '22' }]}>
                                <Text style={[squadStyles.avatarText, { color: avatarColor }]}>
                                    {m.name[0]}
                                </Text>
                            </View>
                            <Text style={[squadStyles.memberName, { color: m.isMe ? theme.ACC : theme.TEXT }]}
                                numberOfLines={1}>
                                {m.isMe ? '我' : m.name.split('')[0]}
                            </Text>
                        </View>
                    );
                })}
            </View>

            <View style={squadStyles.legend}>
                <View style={[squadStyles.legendDot, { backgroundColor: '#22C55E' }]} />
                <Text style={[squadStyles.legendText, { color: theme.MUTED }]}>今日已讀</Text>
                <View style={[squadStyles.legendDot, { backgroundColor: '#D1D5DB', marginLeft: 10 }]} />
                <Text style={[squadStyles.legendText, { color: theme.MUTED }]}>未讀</Text>
            </View>
        </View>
    );
}

const squadStyles = StyleSheet.create({
    container: {
        borderRadius: 20,
        paddingHorizontal: 18,
        paddingVertical: 14,
        gap: 10,
    },
    header: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    label: { fontSize: 11, fontWeight: '700', letterSpacing: 1.2, textTransform: 'uppercase' },
    membersRow: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
    memberPill: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    statusDot: { width: 8, height: 8, borderRadius: 4 },
    avatarCircle: {
        width: 30, height: 30, borderRadius: 8,
        alignItems: 'center', justifyContent: 'center',
    },
    avatarText: { fontSize: 13, fontWeight: '800' },
    memberName: { fontSize: 12, fontWeight: '600', maxWidth: 40 },
    legend: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    legendDot: { width: 6, height: 6, borderRadius: 3 },
    legendText: { fontSize: 10, fontWeight: '600' },
});

// ── Freeze ticket counter pill ─────────────────────────────────────────────────
function FreezeCounter({ count, theme }: { count: number; theme: ThemeColors }) {
    const isEmpty = count === 0;

    // 漸層背景上的小按鈕，需要高對比的實體背景（例如純白 / 深灰）才會清楚
    const bg = theme.CARD;
    const color = isEmpty ? theme.MUTED : theme.ACC;

    return (
        <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => Alert.alert(
                '安息日券',
                `目前擁有的數量：${count} 張\n\n連續讀經 7 天即可獲得 1 張（最多 3 張）。當你某天太忙錯過讀經時，系統會在隔日自動幫你消耗 1 張，保護你的連續天數不中斷！`
            )}
            style={[
                freezeStyles.pill,
                {
                    backgroundColor: bg,
                    borderColor: 'rgba(0,0,0,0.05)',
                    opacity: isEmpty ? 0.85 : 1, // 沒票的時候稍微透明一點，但仍保有足夠對比
                    shadowColor: theme.SHD,
                    shadowOffset: { width: 0, height: 6 },
                    shadowOpacity: 0.2,
                    shadowRadius: 16,
                    elevation: 8,
                },
            ]}
        >
            <ShieldIcon color={color} size={12} />
            <Text style={[freezeStyles.text, { color }]}>安息卷 ×{count}</Text>
        </TouchableOpacity>
    );
}

const freezeStyles = StyleSheet.create({
    pill: {
        flexDirection: 'row', alignItems: 'center', gap: 4,
        borderRadius: 10, borderWidth: 1,
        paddingHorizontal: 9, paddingVertical: 4,
        marginTop: 4,
    },
    text: { fontSize: 12, fontWeight: '800' },
});

// ── Main screen ───────────────────────────────────────────────────────────────

export default function DashboardScreen() {
    const theme = useTheme();
    const { GRAD, GRAD_LOC, GRAD_START, GRAD_END, ACC, ACCL, ACCM, CARD, TEXT, MUTED, SHD, BG } = theme;
    const styles = useMemo(() => createStyles(theme), [theme]);
    const floatStyle = useMemo(() => getFloatStyle(SHD), [SHD]);

    const router = useRouter();
    const {
        currentStreak, completedDays, currentDay,
        freezeTickets, freezeJustUsed, ticketJustEarned,
        checkAndApplyFreeze, clearFreezeFlags,
    } = useBibleStore();
    const { user, login, loading } = useAuthStore();
    const { teamId, members } = useTeamStore();

    const done = completedDays.length;
    const pct = ((done / 365) * 100).toFixed(1);
    const todayDone = completedDays.includes(currentDay);

    // Toast state
    const [toastVisible, setToastVisible] = useState(false);
    const [toastMode, setToastMode] = useState<'freeze' | 'ticket'>('freeze');

    // On mount: check if freeze should be auto-applied
    useEffect(() => {
        checkAndApplyFreeze();
    }, []);

    // Show toast when flags are set
    useEffect(() => {
        if (freezeJustUsed) {
            setToastMode('freeze');
            setToastVisible(true);
        } else if (ticketJustEarned) {
            setToastMode('ticket');
            setToastVisible(true);
        }
    }, [freezeJustUsed, ticketJustEarned]);

    const hasTeam = !!teamId && members.length > 0;

    return (
        <LinearGradient colors={[...GRAD] as [string, string, ...string[]]} locations={GRAD_LOC} start={GRAD_START} end={GRAD_END} style={styles.gradient}>
            <SafeAreaView style={styles.safe}>
                {/* Freeze toast — floats above everything */}
                <FreezeToast
                    visible={toastVisible}
                    mode={toastMode}
                    ticketCount={freezeTickets}
                    theme={theme}
                    onHide={() => {
                        setToastVisible(false);
                        clearFreezeFlags();
                    }}
                />

                <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

                    <FadeUp delay={0}>
                        <View style={styles.titleRow}>
                            <View>
                                <Text style={styles.eyebrow}>每日讀經</Text>
                                <Text style={styles.title}>一年讀完聖經</Text>
                            </View>
                            <View style={styles.topRight}>
                                <View style={[styles.dayChip, floatStyle]}>
                                    <Text style={styles.dayChipText}>Day {currentDay}</Text>
                                </View>
                                {/* Freeze ticket counter */}
                                <FreezeCounter count={freezeTickets} theme={theme} />
                            </View>
                        </View>
                    </FadeUp>

                    {/* 登入 Banner */}
                    {!user ? (
                        <FadeUp delay={40}>
                            <TouchableOpacity
                                style={styles.loginBanner}
                                onPress={login}
                                activeOpacity={0.85}
                                disabled={loading}
                            >
                                <View style={styles.loginBannerLeft}>
                                    <Text style={styles.loginBannerTitle}>
                                        {loading ? '登入中...' : '登入以同步進度'}
                                    </Text>
                                    <Text style={styles.loginBannerSub}>
                                        用 LINE 登入，讀經進度自動雲端保存
                                    </Text>
                                </View>
                                <View style={styles.loginBannerArrow}>
                                    <Text style={{ color: '#fff', fontSize: 18 }}>›</Text>
                                </View>
                            </TouchableOpacity>
                        </FadeUp>
                    ) : (
                        <FadeUp delay={40}>
                            <View style={styles.userGreeting}>
                                <Text style={styles.greetingText}>你好，{user.name}</Text>
                                <Text style={styles.greetingSync}>進度已同步</Text>
                            </View>
                        </FadeUp>
                    )}

                    {/* ── 小隊狀態列 (Squad Status Bar) ─────────────────────── */}
                    {hasTeam && (
                        <FadeUp delay={60}>
                            <SquadStatusBar
                                members={members}
                                theme={theme}
                                floatStyle={floatStyle}
                            />
                        </FadeUp>
                    )}

                    <FadeUp delay={80}>
                        <View style={[styles.card, floatStyle]}>
                            <View style={styles.streakRow}>
                                <View style={styles.streakLeft}>
                                    <View style={styles.streakDisplay}>
                                        <Text style={styles.streakNum}>{currentStreak}</Text>
                                        <Text style={styles.streakLabel}>天連續閱讀</Text>
                                    </View>
                                    <View style={styles.miniStats}>
                                        <View style={styles.miniStat}>
                                            <Text style={styles.miniNum}>{done}</Text>
                                            <Text style={styles.miniLabel}>完成</Text>
                                        </View>
                                        <View style={styles.miniDiv} />
                                        <View style={styles.miniStat}>
                                            <Text style={styles.miniNum}>{365 - done}</Text>
                                            <Text style={styles.miniLabel}>剩餘</Text>
                                        </View>
                                    </View>
                                </View>
                                <View style={styles.ringWrap}>
                                    <RingProgress value={done} max={365} size={108} theme={theme} />
                                    <Text style={styles.pct}>{pct}%</Text>
                                </View>
                            </View>
                        </View>
                    </FadeUp>


                    <FadeUp delay={160}>
                        <View style={[styles.card, floatStyle]}>
                            <View style={styles.secHead}>
                                <Text style={styles.secTitle}>年度進度</Text>
                                <Text style={styles.secSub}>{done} / 365</Text>
                            </View>
                            <View style={styles.grid}>
                                {Array.from({ length: 365 }, (_, i) => {
                                    const d = i + 1;
                                    const isDone = completedDays.includes(d);
                                    const isToday = d === currentDay;
                                    return (
                                        <View key={d} style={[styles.cell, {
                                            backgroundColor: isDone ? ACC : isToday ? ACCM : '#e8e8e8',
                                        }]} />
                                    );
                                })}
                            </View>
                            <View style={styles.legend}>
                                {[['#e8e8e8', '未讀'], [ACCM, '今天'], [ACC, '完成']].map(([col, lbl]) => (
                                    <View key={lbl} style={styles.legendItem}>
                                        <View style={[styles.legendDot, { backgroundColor: col }]} />
                                        <Text style={styles.legendText}>{lbl}</Text>
                                    </View>
                                ))}
                            </View>
                        </View>
                    </FadeUp>

                    <FadeUp delay={250}>
                        <TouchableOpacity activeOpacity={0.85}
                            onPress={() => router.push('/(tabs)/read')}
                            style={[styles.cta, {
                                shadowColor: todayDone ? '#22C55E' : ACC,
                                shadowOffset: { width: 0, height: 10 },
                                shadowOpacity: 0.45, shadowRadius: 22, elevation: 14,
                                backgroundColor: todayDone ? '#16A34A' : ACC,
                            }]}
                        >
                            <View style={styles.ctaInner}>
                                <View>
                                    <Text style={styles.ctaSub}>{todayDone ? '今日已完成！' : '準備好了嗎？'}</Text>
                                    <Text style={styles.ctaMain}>{todayDone ? '再讀一次經文' : '開始今日讀經'}</Text>
                                </View>
                                <View style={styles.ctaCircle}>
                                    {todayDone
                                        ? <Svg width={20} height={20} viewBox="0 0 24 24" fill="none"><Path d="M20 6L9 17l-5-5" stroke="#fff" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" /></Svg>
                                        : <ArrowRight />}
                                </View>
                            </View>
                        </TouchableOpacity>
                    </FadeUp>

                    <View style={{ height: 20 }} />
                </ScrollView>
            </SafeAreaView>
        </LinearGradient>
    );
}

const createStyles = (t: ThemeColors) => StyleSheet.create({
    gradient: { flex: 1 },
    safe: { flex: 1 },
    scroll: { paddingHorizontal: 20, paddingTop: 8, gap: 16 },

    titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingVertical: 8 },
    eyebrow: { fontSize: 11, fontWeight: '600', letterSpacing: 2, color: 'rgba(255,255,255,0.8)', textTransform: 'uppercase' },
    title: {
        fontSize: 28, fontWeight: '900', color: '#fff', letterSpacing: -0.5, marginTop: 3,
        textShadowColor: 'rgba(0,0,0,0.15)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 4,
        ...(Platform.OS === 'ios' ? { fontFamily: 'Georgia' } : {}),
    },
    topRight: { alignItems: 'flex-end', gap: 4 },
    dayChip: { backgroundColor: t.CARD, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, marginTop: 8 },
    dayChipText: { fontSize: 13, fontWeight: '800', color: t.ACC },

    card: { backgroundColor: t.CARD, borderRadius: 24, padding: 22 },

    streakRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    streakLeft: { flex: 1, gap: 4 },
    streakNum: { fontSize: 56, fontWeight: '900', color: t.TEXT, letterSpacing: -3, lineHeight: 62 },
    streakLabel: { fontSize: 13, fontWeight: '700', color: t.ACC },
    miniStats: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 10 },
    miniStat: { gap: 1 },
    miniNum: { fontSize: 18, fontWeight: '800', color: t.TEXT },
    miniLabel: { fontSize: 10, fontWeight: '600', color: t.MUTED },
    miniDiv: { width: 1, height: 28, backgroundColor: '#E8E0E4' },
    ringWrap: { alignItems: 'center', gap: 2 },
    pct: { fontSize: 12, fontWeight: '800', color: t.ACC },

    secHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 14 },
    secTitle: { fontSize: 15, fontWeight: '800', color: t.TEXT },
    secSub: { fontSize: 12, fontWeight: '600', color: t.MUTED },
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
    cell: { width: CELL, height: CELL, borderRadius: 2 },
    legend: { flexDirection: 'row', justifyContent: 'flex-end', gap: 4, marginTop: 12, alignItems: 'center' },
    legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5, marginLeft: 8 },
    legendDot: { width: 9, height: 9, borderRadius: 2 },
    legendText: { fontSize: 10, fontWeight: '600', color: t.MUTED },

    cta: { backgroundColor: t.ACC, borderRadius: 22, overflow: 'hidden' },
    ctaInner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingVertical: 22 },
    ctaSub: { color: 'rgba(255,255,255,0.65)', fontSize: 11, fontWeight: '600', marginBottom: 3 },
    ctaMain: { color: '#fff', fontSize: 20, fontWeight: '900', letterSpacing: -0.3 },
    ctaCircle: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' },

    // Login banner
    loginBanner: {
        backgroundColor: t.ACC, borderRadius: 18,
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        paddingHorizontal: 20, paddingVertical: 14,
        shadowColor: t.ACC, shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.35, shadowRadius: 16, elevation: 10,
    },
    loginBannerLeft: { flex: 1, gap: 3 },
    loginBannerTitle: { color: '#fff', fontSize: 15, fontWeight: '800' },
    loginBannerSub: { color: 'rgba(255,255,255,0.75)', fontSize: 12, fontWeight: '500' },
    loginBannerArrow: {
        width: 32, height: 32, borderRadius: 16,
        backgroundColor: 'rgba(255,255,255,0.2)',
        alignItems: 'center', justifyContent: 'center', marginLeft: 12,
    },

    // User greeting
    userGreeting: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        backgroundColor: 'rgba(255,255,255,0.6)', borderRadius: 16,
        paddingHorizontal: 18, paddingVertical: 12,
        borderWidth: 1, borderColor: 'rgba(255,255,255,0.9)',
    },
    greetingText: { fontSize: 15, fontWeight: '700', color: t.TEXT },
    greetingSync: { fontSize: 12, fontWeight: '600', color: t.ACC },

    // Verse section
    streakDisplay: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
    quoteIcon: { width: 32, height: 32, borderRadius: 10, backgroundColor: t.ACCL, alignItems: 'center', justifyContent: 'center' },
    verseBody: {
        fontSize: 15, lineHeight: 26, color: t.TEXT, fontWeight: '500',
        ...(Platform.OS === 'ios' ? { fontFamily: 'Georgia' } : { fontStyle: 'italic' }),
    },
    verseRef: { fontSize: 12, fontWeight: '700', color: t.MUTED, textAlign: 'right', marginTop: 10 },
});
