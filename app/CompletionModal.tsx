/**
 * CompletionModal – triggered when user finishes reading today's plan
 */
import { useEffect, useRef } from 'react';
import {
    View, Text, StyleSheet, TouchableOpacity,
    Modal, Animated, Dimensions,
} from 'react-native';
import Svg, { Path, Circle, G } from 'react-native-svg';
import { useTheme } from '../src/store/useThemeStore';
import { useBibleStore } from '../src/store/useBibleStore';

// ── Freeze ticket icon ─────────────────────────────────────────────────────────
function ShieldCheck({ color }: { color: string }) {
    return (
        <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
            <Path
                d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"
                stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"
            />
            <Path d="M9 12l2 2 4-4" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
    );
}

const { width: W } = Dimensions.get('window');

// ── Confetti particle ──────────────────────────────────────────────────────────
const CONFETTI = [
    { x: -110, y: -60, r: 8, shape: 'circle', delay: 0 },
    { x: -70, y: -100, r: 6, shape: 'square', delay: 60 },
    { x: 0, y: -120, r: 7, shape: 'circle', delay: 30 },
    { x: 70, y: -100, r: 6, shape: 'square', delay: 90 },
    { x: 110, y: -60, r: 8, shape: 'circle', delay: 20 },
    { x: 120, y: 10, r: 5, shape: 'square', delay: 110 },
    { x: 90, y: 80, r: 7, shape: 'circle', delay: 50 },
    { x: -90, y: 80, r: 6, shape: 'square', delay: 80 },
    { x: -120, y: 10, r: 5, shape: 'circle', delay: 100 },
    { x: -40, y: 130, r: 6, shape: 'square', delay: 40 },
    { x: 40, y: 130, r: 7, shape: 'circle', delay: 70 },
    { x: 0, y: 140, r: 5, shape: 'square', delay: 120 },
];

const COLORS = ['#FFD700', '#FF6B6B', '#4ECDC4', '#A78BFA', '#FB923C', '#34D399'];

function Confetti({ visible }: { visible: boolean }) {
    const particles = CONFETTI.map((p, i) => ({
        ...p,
        color: COLORS[i % COLORS.length],
        translateX: useRef(new Animated.Value(0)).current,
        translateY: useRef(new Animated.Value(0)).current,
        opacity: useRef(new Animated.Value(0)).current,
        scale: useRef(new Animated.Value(0)).current,
    }));

    useEffect(() => {
        if (!visible) return;
        particles.forEach(p => {
            p.translateX.setValue(0);
            p.translateY.setValue(0);
            p.opacity.setValue(0);
            p.scale.setValue(0);
            setTimeout(() => {
                Animated.parallel([
                    Animated.spring(p.translateX, { toValue: p.x, friction: 5, tension: 40, useNativeDriver: true }),
                    Animated.spring(p.translateY, { toValue: p.y, friction: 5, tension: 40, useNativeDriver: true }),
                    Animated.spring(p.scale, { toValue: 1, friction: 6, tension: 60, useNativeDriver: true }),
                    Animated.timing(p.opacity, { toValue: 1, duration: 200, useNativeDriver: true }),
                ]).start(() => {
                    setTimeout(() => {
                        Animated.timing(p.opacity, { toValue: 0, duration: 500, useNativeDriver: true }).start();
                    }, 800);
                });
            }, p.delay + 300);
        });
    }, [visible]);

    return (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
            {particles.map((p, i) => (
                <Animated.View
                    key={i}
                    style={{
                        position: 'absolute',
                        top: '42%', left: '50%',
                        width: p.r * 2, height: p.r * 2,
                        borderRadius: p.shape === 'circle' ? p.r : 2,
                        backgroundColor: p.color,
                        opacity: p.opacity,
                        transform: [
                            { translateX: p.translateX },
                            { translateY: p.translateY },
                            { scale: p.scale },
                        ],
                    }}
                />
            ))}
        </View>
    );
}

// ── Streak ring ────────────────────────────────────────────────────────────────
function StreakRing({ streak, color }: { streak: number; color: string }) {
    const SIZE = 100;
    return (
        <View style={{ alignItems: 'center', justifyContent: 'center', width: SIZE, height: SIZE }}>
            {/* Background ring */}
            <View style={{
                position: 'absolute', width: SIZE, height: SIZE,
                borderRadius: SIZE / 2, borderWidth: 6,
                borderColor: `${color}20`,
            }} />
            {/* Progress arc (right half colored) */}
            <View style={{
                position: 'absolute', width: SIZE, height: SIZE,
                borderRadius: SIZE / 2, borderWidth: 6,
                borderColor: color,
                borderTopColor: `${color}30`,
                borderRightColor: `${color}30`,
                transform: [{ rotate: '135deg' }],
            }} />
            <View style={{ alignItems: 'center' }}>
                <Text style={{ fontSize: 28, fontWeight: '900', color: '#1A1A1A' }}>{streak}</Text>
                <Text style={{ fontSize: 10, fontWeight: '700', color: '#888', letterSpacing: 1.5 }}>DAYS</Text>
            </View>
        </View>
    );
}

// ── Check icon with pulse ──────────────────────────────────────────────────────
function CheckBadge({ color }: { color: string }) {
    const pulse = useRef(new Animated.Value(1)).current;
    useEffect(() => {
        Animated.loop(
            Animated.sequence([
                Animated.timing(pulse, { toValue: 1.12, duration: 900, useNativeDriver: true }),
                Animated.timing(pulse, { toValue: 1, duration: 900, useNativeDriver: true }),
            ])
        ).start();
    }, []);
    return (
        <Animated.View style={{ transform: [{ scale: pulse }] }}>
            <Svg width={72} height={72} viewBox="0 0 24 24" fill="none">
                <Circle cx="12" cy="12" r="11" fill={`${color}25`} />
                <Circle cx="12" cy="12" r="11" stroke={color} strokeWidth={1.5} />
                <Path d="M7.5 12l3 3 6-6" stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
        </Animated.View>
    );
}

// ── Main Modal ─────────────────────────────────────────────────────────────────
interface Props {
    visible: boolean;
    day: number;
    onClose: () => void;
    onGoHome: () => void;
}

export default function CompletionModal({ visible, day, onClose, onGoHome }: Props) {
    const theme = useTheme();
    const { currentStreak, ticketJustEarned, freezeTickets } = useBibleStore();
    const cardScale = useRef(new Animated.Value(0.7)).current;
    const cardOpacity = useRef(new Animated.Value(0)).current;
    const backdropOpacity = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        if (visible) {
            cardScale.setValue(0.7);
            cardOpacity.setValue(0);
            backdropOpacity.setValue(0);
            Animated.parallel([
                Animated.timing(backdropOpacity, { toValue: 1, duration: 250, useNativeDriver: true }),
                Animated.sequence([
                    Animated.delay(80),
                    Animated.spring(cardScale, {
                        toValue: 1, friction: 6, tension: 60, useNativeDriver: true,
                    }),
                ]),
                Animated.timing(cardOpacity, { toValue: 1, duration: 200, useNativeDriver: true }),
            ]).start();
        }
    }, [visible]);

    return (
        <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
            <Animated.View style={[styles.backdrop, { opacity: backdropOpacity }]}>
                {/* Tap-outside to close */}
                <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={onClose} />

                {/* Confetti overlay */}
                <Confetti visible={visible} />

                {/* Card */}
                <Animated.View style={[
                    styles.card,
                    { transform: [{ scale: cardScale }], opacity: cardOpacity },
                ]}>
                    {/* Glass effect top half */}
                    <View style={[styles.cardTop, { backgroundColor: `${theme.ACC}18` }]}>
                        <Text style={styles.dayLabel}>DAY {day}</Text>
                        <CheckBadge color={theme.ACC} />
                        <Text style={styles.title}>讀經完成！</Text>
                    </View>

                    {/* Bottom content */}
                    <View style={styles.cardBottom}>
                        {/* Streak section */}
                        <View style={styles.streakRow}>
                            <StreakRing streak={currentStreak} color={theme.ACC} />
                            <View style={styles.streakText}>
                                <Text style={styles.streakTitle}>連續讀經</Text>
                                <Text style={[styles.streakSub, { color: theme.MUTED }]}>
                                    {currentStreak >= 7 ? '🔥 你超強的！' :
                                        currentStreak >= 3 ? '⚡ 持續保持！' :
                                            '💪 繼續加油！'}
                                </Text>
                                <Text style={[styles.streakEncourage, { color: theme.ACC }]}>
                                    {currentStreak >= 30 ? '已是讀經達人' :
                                        currentStreak >= 7 ? '習慣正在養成' :
                                            '每天進步一點'}
                                </Text>
                            </View>
                        </View>

                        {/* ── Ticket earned banner ── */}
                        {ticketJustEarned && (
                            <View style={[styles.ticketBanner, { backgroundColor: `${theme.ACC}12`, borderColor: `${theme.ACC}30` }]}>
                                <View style={[styles.ticketIconWrap, { backgroundColor: `${theme.ACC}20` }]}>
                                    <ShieldCheck color={theme.ACC} />
                                </View>
                                <View style={{ flex: 1, gap: 2 }}>
                                    <Text style={[styles.ticketTitle, { color: theme.TEXT }]}>獲得 1 張安息日券！</Text>
                                    <Text style={[styles.ticketSub, { color: theme.MUTED }]}>
                                        目前囤積 {freezeTickets} / 3 張 · 遺漏一天時自動保護連勝
                                    </Text>
                                </View>
                            </View>
                        )}

                        {/* Divider */}
                        <View style={[styles.divider, { backgroundColor: `${theme.ACC}15` }]} />

                        {/* Buttons */}
                        <TouchableOpacity
                            style={[styles.primaryBtn, { backgroundColor: theme.ACC }]}
                            onPress={onGoHome}
                            activeOpacity={0.85}
                        >
                            <Text style={styles.primaryBtnText}>回到主頁</Text>
                        </TouchableOpacity>

                        <TouchableOpacity style={styles.secondaryBtn} onPress={onClose} activeOpacity={0.7}>
                            <Text style={[styles.secondaryBtnText, { color: theme.MUTED }]}>繼續閱讀</Text>
                        </TouchableOpacity>
                    </View>
                </Animated.View>
            </Animated.View>
        </Modal>
    );
}

// ── Styles ─────────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
    backdrop: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.65)',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 32,
    },
    card: {
        width: '100%',
        maxWidth: 340,
        borderRadius: 28,
        overflow: 'hidden',
        backgroundColor: '#fff',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 20 },
        shadowOpacity: 0.25,
        shadowRadius: 40,
        elevation: 20,
    },
    cardTop: {
        alignItems: 'center',
        paddingTop: 32,
        paddingBottom: 24,
        gap: 12,
    },
    dayLabel: {
        fontSize: 11, fontWeight: '800',
        letterSpacing: 3, color: 'rgba(0,0,0,0.35)',
        textTransform: 'uppercase',
    },
    title: {
        fontSize: 26, fontWeight: '900',
        color: '#1A1A1A', letterSpacing: -0.5,
    },
    cardBottom: {
        backgroundColor: '#fff',
        padding: 24,
        gap: 16,
    },
    streakRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 20,
        backgroundColor: '#F8F8F8',
        borderRadius: 20,
        padding: 16,
    },
    streakText: { flex: 1, gap: 4 },
    streakTitle: { fontSize: 16, fontWeight: '900', color: '#1A1A1A' },
    streakSub: { fontSize: 13, fontWeight: '600' },
    streakEncourage: { fontSize: 12, fontWeight: '700', marginTop: 2 },
    divider: { height: 1 },
    primaryBtn: {
        paddingVertical: 16, borderRadius: 16,
        alignItems: 'center',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.3, shadowRadius: 12, elevation: 8,
    },
    primaryBtnText: { color: '#fff', fontSize: 16, fontWeight: '900' },
    secondaryBtn: { alignItems: 'center', paddingVertical: 4 },
    secondaryBtnText: { fontSize: 14, fontWeight: '600' },

    // Ticket banner
    ticketBanner: {
        flexDirection: 'row', alignItems: 'center', gap: 12,
        borderRadius: 16, borderWidth: 1,
        paddingHorizontal: 14, paddingVertical: 12,
    },
    ticketIconWrap: {
        width: 36, height: 36, borderRadius: 10,
        alignItems: 'center', justifyContent: 'center',
    },
    ticketTitle: { fontSize: 13, fontWeight: '800' },
    ticketSub: { fontSize: 11, fontWeight: '500', lineHeight: 16 },
});
