/**
 * FreezeToast – slide-in banner for Sabbath Freeze events
 *   mode="freeze"  → "昨天太忙了嗎？系統已使用 1 張安息日券"
 *   mode="ticket"  → "🎉 獲得 1 張安息日券！"
 */
import { useEffect, useRef } from 'react';
import { Animated, Text, View, StyleSheet, Dimensions } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { ThemeColors } from '../store/useThemeStore';

const { width: W } = Dimensions.get('window');

function ShieldIcon({ color }: { color: string }) {
    return (
        <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
            <Path
                d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"
                stroke={color}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
            />
            <Path d="M9 12l2 2 4-4" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
    );
}

function GiftIcon({ color }: { color: string }) {
    return (
        <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
            <Rect x="2" y="7" width="20" height="15" rx="2" stroke={color} strokeWidth={2} />
            <Path d="M17 7V5a2 2 0 0 0-4 0v2M7 7V5a2 2 0 0 1 4 0v2M12 7v15M2 12h20" stroke={color} strokeWidth={2} strokeLinecap="round" />
        </Svg>
    );
}

interface Props {
    visible: boolean;
    mode: 'freeze' | 'ticket';
    ticketCount?: number;
    theme: ThemeColors;
    onHide: () => void;
}

export default function FreezeToast({ visible, mode, ticketCount = 0, theme, onHide }: Props) {
    const transY = useRef(new Animated.Value(-100)).current;
    const opacity = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        if (visible) {
            Animated.parallel([
                Animated.spring(transY, { toValue: 0, friction: 7, tension: 60, useNativeDriver: true }),
                Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: true }),
            ]).start();

            const timer = setTimeout(() => {
                Animated.parallel([
                    Animated.timing(transY, { toValue: -100, duration: 300, useNativeDriver: true }),
                    Animated.timing(opacity, { toValue: 0, duration: 300, useNativeDriver: true }),
                ]).start(onHide);
            }, 4000);

            return () => clearTimeout(timer);
        } else {
            transY.setValue(-100);
            opacity.setValue(0);
        }
    }, [visible]);

    if (!visible) return null;

    const isFreeze = mode === 'freeze';

    const bgColor = isFreeze ? `${theme.ACC}F0` : '#16A34AF0';
    const iconColor = '#fff';

    const title = isFreeze
        ? '連勝火把持續燃燒中 🔥'
        : `獲得 1 張安息日券！`;
    const sub = isFreeze
        ? '昨天太忙了嗎？系統已為你使用 1 張安息日券'
        : `目前囤積 ${ticketCount} / 3 張，連續 7 天閱讀可再獲得`;

    return (
        <Animated.View
            style={[
                styles.container,
                { backgroundColor: bgColor, transform: [{ translateY: transY }], opacity },
            ]}
        >
            <View style={styles.iconWrap}>
                {isFreeze ? <ShieldIcon color={iconColor} /> : <GiftIcon color={iconColor} />}
            </View>
            <View style={styles.textWrap}>
                <Text style={styles.title}>{title}</Text>
                <Text style={styles.sub}>{sub}</Text>
            </View>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    container: {
        position: 'absolute',
        top: 60,
        left: 16,
        right: 16,
        borderRadius: 18,
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 14,
        paddingHorizontal: 16,
        gap: 12,
        zIndex: 999,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.25,
        shadowRadius: 20,
        elevation: 12,
    },
    iconWrap: {
        width: 36,
        height: 36,
        borderRadius: 10,
        backgroundColor: 'rgba(255,255,255,0.2)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    textWrap: { flex: 1, gap: 2 },
    title: { fontSize: 14, fontWeight: '800', color: '#fff', letterSpacing: -0.2 },
    sub: { fontSize: 11, fontWeight: '500', color: 'rgba(255,255,255,0.85)', lineHeight: 16 },
});
