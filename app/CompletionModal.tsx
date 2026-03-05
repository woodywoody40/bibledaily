/**
 * CompletionModal – shown when a user finishes reading today's plan
 * Can be triggered from read.tsx after completing all chapters
 */
import { useEffect, useRef } from 'react';
import {
    View, Text, StyleSheet, TouchableOpacity,
    Modal, Animated, Dimensions, Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Circle } from 'react-native-svg';
import { useTheme } from '../src/store/useThemeStore';
import { useBibleStore } from '../src/store/useBibleStore';

const { width: W } = Dimensions.get('window');

function CheckIcon({ color, size = 60 }: { color: string; size?: number }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Circle cx="12" cy="12" r="11" fill={`${color}20`} stroke={color} strokeWidth={1.5} />
            <Path d="M8 12l3 3 5-6" stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
    );
}

function StarBurst({ color }: { color: string }) {
    const positions = [
        { x: 0, y: -70, delay: 0 }, { x: 60, y: -50, delay: 80 },
        { x: 80, y: 10, delay: 160 }, { x: 50, y: 70, delay: 80 },
        { x: -50, y: 70, delay: 200 }, { x: -80, y: 10, delay: 120 },
        { x: -60, y: -50, delay: 40 },
    ];
    return (
        <>
            {positions.map((pos, i) => {
                const scale = useRef(new Animated.Value(0)).current;
                const opacity = useRef(new Animated.Value(0)).current;
                useEffect(() => {
                    setTimeout(() => {
                        Animated.parallel([
                            Animated.spring(scale, { toValue: 1, friction: 5, tension: 80, useNativeDriver: true }),
                            Animated.timing(opacity, { toValue: 1, duration: 300, useNativeDriver: true }),
                        ]).start(() => {
                            setTimeout(() => {
                                Animated.timing(opacity, { toValue: 0, duration: 600, useNativeDriver: true }).start();
                            }, 1000);
                        });
                    }, pos.delay + 200);
                }, []);
                return (
                    <Animated.View
                        key={i}
                        style={{
                            position: 'absolute',
                            transform: [
                                { translateX: pos.x },
                                { translateY: pos.y },
                                { scale },
                            ],
                            opacity,
                        }}
                    >
                        <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: color }} />
                    </Animated.View>
                );
            })}
        </>
    );
}

interface Props {
    visible: boolean;
    day: number;
    onClose: () => void;
    onGoHome: () => void;
}

export default function CompletionModal({ visible, day, onClose, onGoHome }: Props) {
    const theme = useTheme();
    const { currentStreak } = useBibleStore();
    const scale = useRef(new Animated.Value(0)).current;
    const opacity = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        if (visible) {
            scale.setValue(0.6);
            opacity.setValue(0);
            Animated.parallel([
                Animated.spring(scale, { toValue: 1, friction: 7, tension: 50, useNativeDriver: true }),
                Animated.timing(opacity, { toValue: 1, duration: 300, useNativeDriver: true }),
            ]).start();
        }
    }, [visible]);

    return (
        <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
            <Animated.View style={[styles.backdrop, { opacity }]}>
                <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={onClose} />
                <Animated.View style={[styles.card, { transform: [{ scale }] }]}>
                    <LinearGradient
                        colors={[...theme.GRAD] as [string, string, ...string[]]}
                        locations={theme.GRAD_LOC}
                        start={theme.GRAD_START}
                        end={theme.GRAD_END}
                        style={StyleSheet.absoluteFill}
                    />
                    {/* Star burst particles */}
                    <View style={styles.burstContainer}>
                        <StarBurst color={theme.ACC} />
                    </View>

                    <View style={styles.content}>
                        <CheckIcon color={theme.ACC} size={72} />

                        <View style={styles.textBlock}>
                            <Text style={styles.dayLabel}>Day {day} 完成！</Text>
                            <Text style={styles.title}>今日讀經完成 🎉</Text>
                            <Text style={styles.desc}>
                                你已連續讀了{' '}
                                <Text style={[styles.streak, { color: theme.ACC }]}>
                                    {currentStreak} 天
                                </Text>
                                ，保持這份熱忱！
                            </Text>
                        </View>

                        <View style={styles.verse}>
                            <Text style={styles.verseText}>「你的話是我腳前的燈，是我路上的光。」</Text>
                            <Text style={styles.verseRef}>— 詩篇 119:105</Text>
                        </View>

                        <View style={styles.buttons}>
                            <TouchableOpacity
                                style={[styles.primaryBtn, { backgroundColor: theme.ACC }]}
                                onPress={onGoHome}
                                activeOpacity={0.85}
                            >
                                <Text style={styles.primaryBtnText}>回到主頁</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.secondaryBtn} onPress={onClose} activeOpacity={0.75}>
                                <Text style={[styles.secondaryBtnText, { color: theme.MUTED }]}>繼續閱讀</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </Animated.View>
            </Animated.View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    backdrop: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.55)',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 28,
    },
    card: {
        width: '100%',
        maxWidth: 360,
        borderRadius: 32,
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 24 },
        shadowOpacity: 0.3,
        shadowRadius: 48,
        elevation: 20,
    },
    burstContainer: {
        position: 'absolute',
        top: '30%',
        left: '50%',
        alignItems: 'center',
        justifyContent: 'center',
    },
    content: {
        padding: 32,
        alignItems: 'center',
        gap: 24,
    },
    textBlock: { alignItems: 'center', gap: 8 },
    dayLabel: {
        fontSize: 12, fontWeight: '800', letterSpacing: 2,
        textTransform: 'uppercase', color: 'rgba(255,255,255,0.6)',
    },
    title: {
        fontSize: 28, fontWeight: '900', color: '#fff',
        textShadowColor: 'rgba(0,0,0,0.1)',
        textShadowOffset: { width: 0, height: 1 },
        textShadowRadius: 4,
        ...(Platform.OS === 'ios' ? { fontFamily: 'Georgia' } : {}),
    },
    streak: { fontWeight: '900', fontSize: 20 },
    desc: { fontSize: 15, color: 'rgba(255,255,255,0.8)', textAlign: 'center', fontWeight: '500' },

    verse: {
        backgroundColor: 'rgba(255,255,255,0.2)',
        borderRadius: 16,
        padding: 16,
        gap: 8,
    },
    verseText: {
        fontSize: 14, color: '#fff', fontWeight: '500',
        lineHeight: 22, textAlign: 'center',
        ...(Platform.OS === 'ios' ? { fontFamily: 'Georgia' } : { fontStyle: 'italic' }),
    },
    verseRef: { fontSize: 11, color: 'rgba(255,255,255,0.65)', textAlign: 'right', fontWeight: '600' },

    buttons: { width: '100%', gap: 10 },
    primaryBtn: {
        paddingVertical: 16, borderRadius: 18, alignItems: 'center',
        shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.4, shadowRadius: 16, elevation: 10,
    },
    primaryBtnText: { color: '#fff', fontSize: 16, fontWeight: '900' },
    secondaryBtn: { alignItems: 'center', paddingVertical: 8 },
    secondaryBtnText: { fontSize: 14, fontWeight: '600' },
});
