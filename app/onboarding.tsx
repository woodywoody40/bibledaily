/**
 * Onboarding Screen - shown only on first launch
 * Three slides explaining the core value of BibleDaily
 */
import { useRef, useState, useEffect } from 'react';
import {
    View, Text, StyleSheet, TouchableOpacity, Dimensions,
    ScrollView, Animated, Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import Svg, { Path, Circle, Rect } from 'react-native-svg';

const { width: W } = Dimensions.get('window');
const ONBOARDING_KEY = 'bibledaily_onboarding_done';

export async function hasSeenOnboarding(): Promise<boolean> {
    const val = await AsyncStorage.getItem(ONBOARDING_KEY);
    return val === 'true';
}
export async function markOnboardingDone(): Promise<void> {
    await AsyncStorage.setItem(ONBOARDING_KEY, 'true');
}

// ── Slide icons ───────────────────────────────────────────────────────────────
function IconBook({ color }: { color: string }) {
    return (
        <Svg width={80} height={80} viewBox="0 0 24 24" fill="none">
            <Path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" stroke={color} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
            <Path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" fill={`${color}20`} stroke={color} strokeWidth={1.5} strokeLinejoin="round" />
            <Path d="M12 6v8M9 9h6" stroke={color} strokeWidth={1.5} strokeLinecap="round" />
        </Svg>
    );
}
function IconFlame({ color }: { color: string }) {
    return (
        <Svg width={80} height={80} viewBox="0 0 24 24" fill="none">
            <Path d="M12.96 2.286a.75.75 0 0 0-1.071-.136 9.742 9.742 0 0 0-3.539 6.177A7.547 7.547 0 0 1 6.648 6.61a.75.75 0 0 0-1.152-.082A9 9 0 1 0 15.68 4.534a7.46 7.46 0 0 1-2.717-2.248zM15.75 14.25a3.75 3.75 0 1 1-7.313-1.172c.628.465 1.35.81 2.133 1a5.99 5.99 0 0 1 1.925-3.545 3.75 3.75 0 0 1 3.255 3.717z" fill={`${color}30`} stroke={color} strokeWidth={1} strokeLinejoin="round" />
        </Svg>
    );
}
function IconUsers({ color }: { color: string }) {
    return (
        <Svg width={80} height={80} viewBox="0 0 24 24" fill="none">
            <Path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" stroke={color} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
            <Circle cx="9" cy="7" r="4" fill={`${color}25`} stroke={color} strokeWidth={1.5} />
            <Path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" stroke={color} strokeWidth={1.5} strokeLinecap="round" />
        </Svg>
    );
}

// ── Slide data ────────────────────────────────────────────────────────────────
const SLIDES = [
    {
        grad: ['#B8A29A', '#D4C9C3', '#E8DDD8', '#F5F0ED'] as [string, string, string, string],
        acc: '#9C7A6D',
        icon: IconBook,
        tag: '閱讀計畫',
        title: '一年讀完\n全本聖經',
        desc: '每天只需 15 分鐘，365 天循序漸進讀完 1189 章。計畫自動計算，你只需要打開 App。',
    },
    {
        grad: ['#B59A8A', '#CEAB95', '#E3CBB8', '#F5E6D5'] as [string, string, string, string],
        acc: '#8C6239',
        icon: IconFlame,
        tag: '連讀紀錄',
        title: '讓習慣\n成為信仰',
        desc: '「Streak」連讀天數讓讀經變成看得見的成就。每天一點，積累成一生的信念。',
    },
    {
        grad: ['#8B9A94', '#A3B5B0', '#C5D4D0', '#E0ECEB'] as [string, string, string, string],
        acc: '#4A7A70',
        icon: IconUsers,
        tag: '團隊共讀',
        title: '一起走，\n走得更遠',
        desc: '建立讀經小組，與朋友互相激勵。排行榜讓進度透明，彼此成為對方的動力。',
    },
];

// ── Slide component ───────────────────────────────────────────────────────────
function Slide({ slide, isActive }: { slide: typeof SLIDES[0]; isActive: boolean }) {
    const opacity = useRef(new Animated.Value(0)).current;
    const translateY = useRef(new Animated.Value(30)).current;

    useEffect(() => {
        if (isActive) {
            Animated.parallel([
                Animated.spring(opacity, { toValue: 1, friction: 8, tension: 60, useNativeDriver: true }),
                Animated.spring(translateY, { toValue: 0, friction: 8, tension: 60, useNativeDriver: true }),
            ]).start();
        } else {
            opacity.setValue(0);
            translateY.setValue(30);
        }
    }, [isActive]);

    return (
        <LinearGradient colors={slide.grad} style={styles.slideGrad}>
            <SafeAreaView style={styles.slideSafe}>
                <Animated.View style={[styles.slideContent, { opacity, transform: [{ translateY }] }]}>
                    <View style={[styles.iconCircle, { backgroundColor: `${slide.acc}18` }]}>
                        <slide.icon color={slide.acc} />
                    </View>
                    <View style={[styles.tagChip, { backgroundColor: `${slide.acc}22` }]}>
                        <Text style={[styles.tagText, { color: slide.acc }]}>{slide.tag}</Text>
                    </View>
                    <Text style={styles.slideTitle}>{slide.title}</Text>
                    <Text style={styles.slideDesc}>{slide.desc}</Text>
                </Animated.View>
            </SafeAreaView>
        </LinearGradient>
    );
}

// ── Dots indicator ────────────────────────────────────────────────────────────
function Dots({ count, active, acc }: { count: number; active: number; acc: string }) {
    return (
        <View style={styles.dots}>
            {Array.from({ length: count }).map((_, i) => (
                <View
                    key={i}
                    style={[
                        styles.dot,
                        { backgroundColor: i === active ? acc : `${acc}40`, width: i === active ? 24 : 8 },
                    ]}
                />
            ))}
        </View>
    );
}

// ── Main Screen ───────────────────────────────────────────────────────────────
export default function OnboardingScreen() {
    const router = useRouter();
    const [current, setCurrent] = useState(0);
    const scrollRef = useRef<ScrollView>(null);
    const slide = SLIDES[current];

    function goTo(idx: number) {
        setCurrent(idx);
        scrollRef.current?.scrollTo({ x: idx * W, animated: true });
    }

    function handleNext() {
        if (current < SLIDES.length - 1) {
            goTo(current + 1);
        } else {
            handleFinish();
        }
    }

    async function handleFinish() {
        await markOnboardingDone();
        router.replace('/(tabs)/');
    }

    return (
        <View style={{ flex: 1 }}>
            {/* Background — shows current slide's gradient */}
            <LinearGradient colors={slide.grad} style={StyleSheet.absoluteFill} />

            {/* Horizontal pager */}
            <ScrollView
                ref={scrollRef}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                scrollEnabled={false}
                style={{ flex: 1 }}
            >
                {SLIDES.map((s, i) => (
                    <View key={i} style={{ width: W, flex: 1 }}>
                        <Slide slide={s} isActive={i === current} />
                    </View>
                ))}
            </ScrollView>

            {/* Bottom controls */}
            <View style={styles.footer}>
                <Dots count={SLIDES.length} active={current} acc={slide.acc} />

                <TouchableOpacity
                    style={[styles.nextBtn, { backgroundColor: slide.acc }]}
                    onPress={handleNext}
                    activeOpacity={0.85}
                >
                    <Text style={styles.nextText}>
                        {current === SLIDES.length - 1 ? '開始使用' : '下一步'}
                    </Text>
                </TouchableOpacity>

                {current < SLIDES.length - 1 && (
                    <TouchableOpacity onPress={handleFinish} style={styles.skipBtn}>
                        <Text style={[styles.skipText, { color: slide.acc }]}>跳過</Text>
                    </TouchableOpacity>
                )}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    slideGrad: { flex: 1 },
    slideSafe: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40 },
    slideContent: { alignItems: 'center', gap: 20 },

    iconCircle: {
        width: 150, height: 150, borderRadius: 40,
        alignItems: 'center', justifyContent: 'center',
        marginBottom: 8,
    },

    tagChip: {
        paddingHorizontal: 14, paddingVertical: 6,
        borderRadius: 999,
    },
    tagText: { fontSize: 12, fontWeight: '800', letterSpacing: 1.5, textTransform: 'uppercase' },

    slideTitle: {
        fontSize: 40,
        fontWeight: '900',
        color: '#1A0A14',
        textAlign: 'center',
        lineHeight: 48,
        letterSpacing: -0.5,
        ...(Platform.OS === 'ios' ? { fontFamily: 'Georgia' } : {}),
    },
    slideDesc: {
        fontSize: 16,
        color: 'rgba(26,10,20,0.6)',
        textAlign: 'center',
        lineHeight: 26,
        fontWeight: '500',
    },

    footer: {
        position: 'absolute',
        bottom: 0,
        left: 0, right: 0,
        paddingBottom: Platform.OS === 'ios' ? 44 : 32,
        paddingHorizontal: 32,
        alignItems: 'center',
        gap: 16,
    },
    dots: { flexDirection: 'row', gap: 6, alignItems: 'center' },
    dot: { height: 8, borderRadius: 4 },

    nextBtn: {
        width: '100%', paddingVertical: 18,
        borderRadius: 999, alignItems: 'center',
        shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.3, shadowRadius: 16, elevation: 10,
    },
    nextText: { color: '#fff', fontSize: 17, fontWeight: '900' },

    skipBtn: { paddingVertical: 8 },
    skipText: { fontSize: 14, fontWeight: '600' },
});
