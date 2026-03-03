import { useEffect, useRef } from 'react';
import {
    View, Text, StyleSheet, ScrollView,
    TouchableOpacity, Dimensions, Platform, Animated,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import Svg, { Path, Circle, Defs, LinearGradient as SvgGrad, Stop } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useBibleStore } from '../../src/store/useBibleStore';
import { ACC, ACCL, ACCM, CARD, TEXT, MUTED, SHD, GRAD, GRAD_LOC, GRAD_START, GRAD_END } from '../../src/constants/theme';

const { width } = Dimensions.get('window');
const CARD_W = width - 40;
const COLS = 25;
const GAP = 3;
const CELL = Math.floor((CARD_W - 32 - GAP * (COLS - 1)) / COLS);

const floatStyle = {
    shadowColor: SHD,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.22,
    shadowRadius: 44,
    elevation: 14,
    borderTopWidth: 0.8,
    borderTopColor: 'rgba(255,255,255,0.95)',
    borderLeftWidth: 0.5,
    borderLeftColor: 'rgba(255,255,255,0.60)',
    borderRightWidth: 0,
    borderBottomWidth: 0,
};

function RingProgress({ value, max, size = 110 }: { value: number; max: number; size?: number }) {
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

export default function DashboardScreen() {
    const router = useRouter();
    const { currentStreak, completedDays, currentDay } = useBibleStore();
    const done = completedDays.length;
    const pct = ((done / 365) * 100).toFixed(1);

    return (
        <LinearGradient colors={GRAD} locations={GRAD_LOC} start={GRAD_START} end={GRAD_END} style={styles.gradient}>
            <SafeAreaView style={styles.safe}>
                <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

                    <FadeUp delay={0}>
                        <View style={styles.titleRow}>
                            <View>
                                <Text style={styles.eyebrow}>每日讀經</Text>
                                <Text style={styles.title}>一年讀完聖經</Text>
                            </View>
                            <View style={[styles.dayChip, floatStyle]}>
                                <Text style={styles.dayChipText}>Day {currentDay}</Text>
                            </View>
                        </View>
                    </FadeUp>

                    <FadeUp delay={80}>
                        <View style={[styles.card, floatStyle]}>
                            <View style={styles.streakRow}>
                                <View style={styles.streakLeft}>
                                    <Text style={styles.streakNum}>{currentStreak}</Text>
                                    <Text style={styles.streakLabel}>天連續閱讀</Text>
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
                                    <RingProgress value={done} max={365} size={108} />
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
                                            backgroundColor: isDone ? ACC : isToday ? ACCM : '#D8C8CC',
                                        }]} />
                                    );
                                })}
                            </View>
                            <View style={styles.legend}>
                                {[['#D8C8CC', '未讀'], [ACCM, '今天'], [ACC, '完成']].map(([col, lbl]) => (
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
                                shadowColor: ACC, shadowOffset: { width: 0, height: 10 },
                                shadowOpacity: 0.45, shadowRadius: 22, elevation: 14,
                            }]}
                        >
                            <View style={styles.ctaInner}>
                                <View>
                                    <Text style={styles.ctaSub}>準備好了嗎？</Text>
                                    <Text style={styles.ctaMain}>開始今日讀經</Text>
                                </View>
                                <View style={styles.ctaCircle}><ArrowRight /></View>
                            </View>
                        </TouchableOpacity>
                    </FadeUp>

                    <View style={{ height: 20 }} />
                </ScrollView>
            </SafeAreaView>
        </LinearGradient>
    );
}

const styles = StyleSheet.create({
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
    dayChip: { backgroundColor: CARD, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, marginTop: 8 },
    dayChipText: { fontSize: 13, fontWeight: '800', color: ACC },

    card: { backgroundColor: CARD, borderRadius: 24, padding: 22 },

    streakRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    streakLeft: { flex: 1, gap: 4 },
    streakNum: { fontSize: 56, fontWeight: '900', color: TEXT, letterSpacing: -3, lineHeight: 62 },
    streakLabel: { fontSize: 13, fontWeight: '700', color: ACC },
    miniStats: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 10 },
    miniStat: { gap: 1 },
    miniNum: { fontSize: 18, fontWeight: '800', color: TEXT },
    miniLabel: { fontSize: 10, fontWeight: '600', color: MUTED },
    miniDiv: { width: 1, height: 28, backgroundColor: '#E8E0E4' },
    ringWrap: { alignItems: 'center', gap: 2 },
    pct: { fontSize: 12, fontWeight: '800', color: ACC },

    secHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 14 },
    secTitle: { fontSize: 15, fontWeight: '800', color: TEXT },
    secSub: { fontSize: 12, fontWeight: '600', color: MUTED },
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
    cell: { width: CELL, height: CELL, borderRadius: 2 },
    legend: { flexDirection: 'row', justifyContent: 'flex-end', gap: 4, marginTop: 12, alignItems: 'center' },
    legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5, marginLeft: 8 },
    legendDot: { width: 9, height: 9, borderRadius: 2 },
    legendText: { fontSize: 10, fontWeight: '600', color: MUTED },

    cta: { backgroundColor: ACC, borderRadius: 22, overflow: 'hidden' },
    ctaInner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingVertical: 22 },
    ctaSub: { color: 'rgba(255,255,255,0.65)', fontSize: 11, fontWeight: '600', marginBottom: 3 },
    ctaMain: { color: '#fff', fontSize: 20, fontWeight: '900', letterSpacing: -0.3 },
    ctaCircle: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' },
});
