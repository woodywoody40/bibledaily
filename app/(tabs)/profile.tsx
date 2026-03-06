import { useEffect, useRef, useState, useMemo } from 'react';
import {
    View, Text, StyleSheet, ScrollView, TouchableOpacity,
    Alert, Switch, Platform, Image, Animated, Linking, Share,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Circle, Polygon, Rect, G } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useAuthStore } from '../../src/services/auth';
import { useBibleStore } from '../../src/store/useBibleStore';
import { useSettingsStore } from '../../src/store/useSettingsStore';
import { useTheme, useThemeStore, type ThemeColors, THEMES, type ThemeType } from '../../src/store/useThemeStore';

function getLiftedStyle(SHD: string) {
    return {
        shadowColor: SHD, shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.18, shadowRadius: 30, elevation: 12,
        borderTopWidth: 0.8, borderTopColor: 'rgba(255,255,255,0.05)',
        borderLeftWidth: 0.5, borderLeftColor: 'rgba(255,255,255,0.05)',
        borderRightWidth: 0, borderBottomWidth: 0,
    } as const;
}

const MUTED_FALLBACK = '#9A7A90';

// ── Animation Helper ─────────────────────────────────────────────────────────
function FadeUp({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
    const anim = useRef(new Animated.Value(0)).current;
    useEffect(() => {
        Animated.spring(anim, { toValue: 1, delay, friction: 8, tension: 45, useNativeDriver: true }).start();
    }, []);
    const translateY = anim.interpolate({ inputRange: [0, 1], outputRange: [24, 0] });
    return <Animated.View style={{ opacity: anim, transform: [{ translateY }] }}>{children}</Animated.View>;
}

// ── SVG Icons ────────────────────────────────────────────────────────────────
function UserIcon({ size = 20, color = MUTED_FALLBACK }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
            <Circle cx="12" cy="7" r="4" stroke={color} strokeWidth={2} />
        </Svg>
    );
}
function BellIcon({ size = 20, color = MUTED_FALLBACK }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
            <Path d="M13.73 21a2 2 0 0 1-3.46 0" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
    );
}
function ClockIcon({ size = 20, color = MUTED_FALLBACK }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Circle cx="12" cy="12" r="9" stroke={color} strokeWidth={1.8} />
            <Path d="M12 7v5l3 3" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
    );
}
function CalIcon({ size = 20, color = MUTED_FALLBACK }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M19 4H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2z" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
            <Path d="M16 2v4M8 2v4M3 10h18" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
        </Svg>
    );
}
function ChartIcon({ size = 20, color = MUTED_FALLBACK }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M18 20V10M12 20V4M6 20v-6" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
    );
}
function TrashIcon({ size = 20, color = '#DC2626' }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
            <Path d="M10 11v6M14 11v6" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
        </Svg>
    );
}
function InfoIcon({ size = 20, color = MUTED_FALLBACK }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Circle cx="12" cy="12" r="9" stroke={color} strokeWidth={1.8} />
            <Path d="M12 16v-4M12 8h.01" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
        </Svg>
    );
}
function BookOpenIcon({ size = 20, color = MUTED_FALLBACK }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
            <Path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
    );
}
function ExternalIcon({ size = 20, color = MUTED_FALLBACK }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
            <Path d="M15 3h6v6M10 14L21 3" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
    );
}
function StarIcon({ size = 20, color = '#F59E0B' }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
            <Path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" fill={color} />
        </Svg>
    );
}
// Achievement badge icons
function LeafIcon({ size = 22, color = '#22C55E' }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M17 8C8 10 5.9 16.17 3.82 19.96c.19.04.39.04.58.04C10 20 18 13 18 4c-.12.6-.36 2.5-1 4z" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
    );
}
function CalCheckIcon({ size = 22, color = '#3B82F6' }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M19 4H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2z" stroke={color} strokeWidth={1.8} />
            <Path d="M16 2v4M8 2v4M3 10h18" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
            <Path d="M9 16l2 2 4-4" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
    );
}
function MedalIcon({ size = 22, color = '#F59E0B' }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Circle cx="12" cy="14" r="6" stroke={color} strokeWidth={1.8} />
            <Path d="M8 8.93V4h8v4.93" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
            <Path d="M12 11v2l1 1" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
        </Svg>
    );
}
function TrophyIcon({ size = 22, color = '#EF4444' }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M6 9v1a6 6 0 0 0 12 0V9" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
            <Path d="M6 9H4a1 1 0 0 1-1-1V5h3M18 9h2a1 1 0 0 0 1-1V5h-3" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
            <Path d="M12 16v3M8 21h8" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
        </Svg>
    );
}
function CrownIcon({ size = 22, color = '#F59E0B' }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M2 18l3-10 5 6V4l2 6 2-6v10l5-6 3 10H2z" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" fill={`${color}25`} />
        </Svg>
    );
}
function FlameIcon({ size = 22, color = '#F97316' }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
            <Path d="M12.96 2.286a.75.75 0 0 0-1.071-.136 9.742 9.742 0 0 0-3.539 6.177A7.547 7.547 0 0 1 6.648 6.61a.75.75 0 0 0-1.152-.082A9 9 0 1 0 15.68 4.534a7.46 7.46 0 0 1-2.717-2.248zM15.75 14.25a3.75 3.75 0 1 1-7.313-1.172c.628.465 1.35.81 2.133 1a5.99 5.99 0 0 1 1.925-3.545 3.75 3.75 0 0 1 3.255 3.717z" />
        </Svg>
    );
}
function DiamondIcon({ size = 22, color = '#8B5CF6' }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M6 3h12l4 6-10 13L2 9z" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" fill={`${color}20`} />
            <Path d="M2 9h20M6 3l4 6M18 3l-4 6" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
        </Svg>
    );
}

// ── Stat Chip ─────────────────────────────────────────────────────────────────
function StatChip({ value, label, color, s }: { value: string | number; label: string; color: string; s: any }) {
    return (
        <View style={[s.statChip, { backgroundColor: `${color}18` }]}>
            <Text style={[s.statNum, { color }]}>{value}</Text>
            <Text style={s.statLabel}>{label}</Text>
        </View>
    );
}

// ── Animated Setting Row ───────────────────────────────────────────────────────
function SettingRow({ icon, label, value, onPress, danger, rightNode, s }: {
    icon: React.ReactNode; label: string; value?: string;
    onPress?: () => void; danger?: boolean; rightNode?: React.ReactNode; s: any;
}) {
    const scale = useRef(new Animated.Value(1)).current;
    return (
        <Animated.View style={{ transform: [{ scale }] }}>
            <TouchableOpacity
                style={s.settingRow}
                onPress={onPress}
                onPressIn={() => Animated.spring(scale, { toValue: 0.97, useNativeDriver: true, speed: 50 }).start()}
                onPressOut={() => Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 20 }).start()}
                activeOpacity={0.85}
            >
                <View style={s.settingLeft}>
                    <View style={s.iconWrap}>{icon}</View>
                    <Text style={[s.settingLabel, danger && { color: '#DC2626' }]}>{label}</Text>
                </View>
                {rightNode ?? (value !== undefined && <Text style={s.settingValue}>{value}</Text>)}
            </TouchableOpacity>
        </Animated.View>
    );
}

// ── Achievement Badge ─────────────────────────────────────────────────────────
function AchievementBadge({ icon, title, label, isUnlocked, bgCol, t, s }: {
    icon: React.ReactNode; title: string; label: string; isUnlocked: boolean; bgCol: string; t: ThemeColors; s: any;
}) {
    const scale = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        if (isUnlocked) {
            Animated.spring(scale, { toValue: 1, friction: 6, tension: 50, useNativeDriver: true }).start();
        } else {
            scale.setValue(1);
        }
    }, [isUnlocked]);

    return (
        <Animated.View style={[s.badgeCard, { transform: [{ scale: isUnlocked ? scale : 1 }], opacity: isUnlocked ? 1 : 0.4 }]}>
            <View style={[
                s.badgeIconWrap,
                isUnlocked ? {
                    backgroundColor: t.CARD,
                    borderColor: bgCol,
                    borderWidth: 1.5,
                    shadowColor: bgCol,
                    shadowOffset: { width: 0, height: 6 },
                    shadowOpacity: 0.3,
                    shadowRadius: 10,
                    elevation: 8,
                } : {
                    backgroundColor: 'rgba(0,0,0,0.05)',
                    borderColor: 'rgba(0,0,0,0.08)',
                    borderWidth: 1,
                }
            ]}>
                {icon}
            </View>
            <Text style={[s.badgeTitle, !isUnlocked && { color: t.MUTED }]}>{title}</Text>
            <Text style={s.badgeLabel}>{label}</Text>
        </Animated.View>
    );
}

// ── Main Screen ───────────────────────────────────────────────────────────────
export default function ProfileScreen() {
    const theme = useTheme();
    const { GRAD, GRAD_LOC, GRAD_START, GRAD_END, ACC, TEXT, MUTED, CARD, SHD, ACCL } = theme;
    const s = useMemo(() => createStyles(theme), [theme]);
    const lifted = useMemo(() => getLiftedStyle(SHD), [SHD]);

    // Theme switcher state
    const { themeType, setTheme } = useThemeStore();

    const { user, logout, login, loading } = useAuthStore();
    const { startDate, resetProgress, completedDays, currentStreak, currentDay, setStartDate } = useBibleStore();
    const { remindersEnabled, remindHour, remindMinute, setRemindersEnabled, setRemindTime } = useSettingsStore();

    const [showTimePicker, setShowTimePicker] = useState(false);
    const [showDatePicker, setShowDatePicker] = useState(false);

    const remindDate = new Date();
    remindDate.setHours(remindHour, remindMinute);
    const startD = new Date(`${startDate}T00:00:00`);

    const done = completedDays.length;
    const pct = done / 365;
    const remaining = 365 - done;
    const pctLabel = (pct * 100).toFixed(1);

    async function handleLogout() {
        Alert.alert('登出', '確定要登出帳號嗎？', [
            { text: '取消', style: 'cancel' },
            { text: '登出', style: 'destructive', onPress: logout },
        ]);
    }

    async function handleReset() {
        Alert.alert('重置進度', '此操作將清除所有讀經記錄，無法復原。確定要重置嗎？', [
            { text: '取消', style: 'cancel' },
            { text: '確定重置', style: 'destructive', onPress: resetProgress },
        ]);
    }

    const themeOptions: { id: ThemeType; label: string; colors: string[] }[] = [
        { id: 'morandi', label: '莫蘭迪', colors: [...THEMES.morandi.GRAD] },
        { id: 'earth', label: '大地', colors: [...THEMES.earth.GRAD] },
        { id: 'blue', label: '深邃藍', colors: [...THEMES.blue.GRAD] },
        { id: 'red', label: '漸層紅', colors: [...THEMES.red.GRAD] },
        { id: 'dark', label: '深色', colors: [...THEMES.dark.GRAD] },
    ];

    return (
        <LinearGradient colors={[...GRAD] as [string, string, ...string[]]} locations={GRAD_LOC} start={GRAD_START} end={GRAD_END} style={s.gradient}>
            <SafeAreaView style={s.safe}>
                <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>

                    <FadeUp delay={0}>
                        <Text style={s.pageTitle}>個人設定</Text>
                    </FadeUp>

                    {/* ── Profile Card ── */}
                    <FadeUp delay={60}>
                        <View style={[s.profileCard, lifted]}>
                            {user ? (
                                <>
                                    <View style={s.userRow}>
                                        <View style={s.avatarWrap}>
                                            <Image source={{ uri: user.avatar }} style={s.avatar} />
                                            <View style={s.onlineDot} />
                                        </View>
                                        <View style={s.userInfo}>
                                            <Text style={s.userName}>{user.name}</Text>
                                            <Text style={s.userSub}>已完成 {done} 天的讀經計畫</Text>
                                        </View>
                                        <TouchableOpacity onPress={handleLogout} style={s.logoutBtn} activeOpacity={0.8}>
                                            <Text style={s.logoutText}>登出</Text>
                                        </TouchableOpacity>
                                    </View>
                                    <View style={s.statsRow}>
                                        <StatChip value={done} label="完成" color={ACC} s={s} />
                                        <StatChip value={remaining} label="剩餘" color="#8B5CF6" s={s} />
                                        <StatChip value={`${pctLabel}%`} label="進度" color="#0EA5E9" s={s} />
                                        <StatChip value={currentStreak} label="連讀天" color="#F59E0B" s={s} />
                                    </View>
                                    <View style={s.progWrap}>
                                        <View style={s.progTrack}>
                                            <View style={[s.progFill, { width: `${Math.min(pct * 100, 100)}%` }]}>
                                                <LinearGradient colors={GRAD as readonly [string, string, ...string[]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
                                            </View>
                                        </View>
                                        <Text style={s.progLabel}>一年讀完聖經 · 第 {currentDay} 天</Text>
                                    </View>
                                </>
                            ) : (
                                <View>
                                    <View style={s.guestRow}>
                                        <View style={s.guestIcon}>
                                            <UserIcon size={30} color={ACC} />
                                        </View>
                                        <View style={{ flex: 1 }}>
                                            <Text style={s.userName}>訪客模式</Text>
                                            <Text style={s.userSub}>進度僅儲存於本機</Text>
                                        </View>
                                        <TouchableOpacity onPress={login} disabled={loading} style={s.loginBtn} activeOpacity={0.85}>
                                            <Text style={s.loginBtnText}>{loading ? '登入中...' : 'LINE 登入'}</Text>
                                        </TouchableOpacity>
                                    </View>
                                    <View style={s.statsRow}>
                                        <StatChip value={done} label="完成" color={ACC} s={s} />
                                        <StatChip value={remaining} label="剩餘" color="#8B5CF6" s={s} />
                                        <StatChip value={`${pctLabel}%`} label="進度" color="#0EA5E9" s={s} />
                                        <StatChip value={currentStreak} label="連讀天" color="#F59E0B" s={s} />
                                    </View>
                                    <View style={[s.guestSyncHint]}>
                                        <Text style={s.guestSyncText}>登入後進度自動同步至雲端，不怕換裝置遺失</Text>
                                    </View>
                                </View>
                            )}
                        </View>
                    </FadeUp>

                    {/* ── 主題切換 ── */}
                    <FadeUp delay={100}>
                        <View style={s.section}>
                            <Text style={s.sectionTitle}>風格與主題</Text>
                            <ScrollView horizontal showsHorizontalScrollIndicator={false}
                                contentContainerStyle={s.themeRow}
                            >
                                {themeOptions.map(opt => (
                                    <TouchableOpacity key={opt.id} onPress={() => setTheme(opt.id)} activeOpacity={0.8}>
                                        <View style={s.themeCardOuter}>
                                            <LinearGradient
                                                colors={[...opt.colors] as [string, string, ...string[]]}
                                                style={s.themeCardInner}
                                                start={{ x: 0, y: 0 }}
                                                end={{ x: 1, y: 1 }}
                                            >
                                                <Text style={s.themeLabel}>{opt.label}</Text>
                                            </LinearGradient>
                                            {/* Selected ring overlay — absolute positioned, no overflow clipping issues */}
                                            {themeType === opt.id && (
                                                <View style={s.themeCardRing} pointerEvents="none" />
                                            )}
                                        </View>
                                    </TouchableOpacity>
                                ))}
                            </ScrollView>
                        </View>
                    </FadeUp>

                    {/* ── 通知設定 ── */}
                    <FadeUp delay={120}>
                        <View style={s.section}>
                            <Text style={s.sectionTitle}>通知提醒</Text>
                            <View style={[s.settingsCard, lifted]}>
                                <SettingRow
                                    icon={<BellIcon color={ACC} />}
                                    label="每日讀經提醒"
                                    s={s}
                                    rightNode={
                                        <Switch
                                            value={remindersEnabled}
                                            onValueChange={setRemindersEnabled}
                                            trackColor={{ true: ACC, false: 'rgba(0,0,0,0.1)' }}
                                            thumbColor={remindersEnabled ? '#fff' : '#f4f3f4'}
                                        />
                                    }
                                />
                                <View style={s.divider} />
                                <SettingRow
                                    icon={<ClockIcon color={remindersEnabled ? ACC : MUTED} />}
                                    label="提醒時間"
                                    value={`${remindHour.toString().padStart(2, '0')}:${remindMinute.toString().padStart(2, '0')}`}
                                    onPress={() => setShowTimePicker(true)}
                                    s={s}
                                />
                            </View>
                        </View>
                    </FadeUp>

                    {/* ── 閱讀計劃 ── */}
                    <FadeUp delay={180}>
                        <View style={s.section}>
                            <Text style={s.sectionTitle}>閱讀計劃</Text>
                            <View style={[s.settingsCard, lifted]}>
                                <SettingRow
                                    icon={<CalIcon color={ACC} />}
                                    label="計劃開始日期"
                                    value={startDate}
                                    onPress={() => setShowDatePicker(true)}
                                    s={s}
                                />
                                <View style={s.divider} />
                                <SettingRow
                                    icon={<ChartIcon color={ACC} />}
                                    label="今日進度"
                                    value={`第 ${currentDay} 天`}
                                    s={s}
                                />
                                <View style={s.divider} />
                                <SettingRow
                                    icon={<TrashIcon />}
                                    label="重置所有進度"
                                    onPress={handleReset}
                                    danger
                                    s={s}
                                />
                            </View>
                        </View>
                    </FadeUp>

                    {/* ── 關於 ── */}
                    <FadeUp delay={240}>
                        <View style={s.section}>
                            <Text style={s.sectionTitle}>關於</Text>
                            <View style={[s.settingsCard, lifted]}>
                                <SettingRow
                                    icon={<InfoIcon color={ACC} />}
                                    label="使用版本"
                                    value="v1.0.0"
                                    s={s}
                                />
                                <View style={s.divider} />
                                <SettingRow
                                    icon={<BookOpenIcon color={ACC} />}
                                    label="聖經譯本"
                                    value="和合本"
                                    onPress={() => Linking.openURL('https://www.bible.com/zh-TW')}
                                    s={s}
                                />
                                <View style={s.divider} />
                                <SettingRow
                                    icon={<ExternalIcon color={ACC} />}
                                    label="資料來源"
                                    value="bible.com"
                                    onPress={() => Linking.openURL('https://www.bible.com/zh-TW')}
                                    s={s}
                                />
                                <View style={s.divider} />
                                <SettingRow
                                    icon={<StarIcon color="#F59E0B" />}
                                    label="評分應用程式"
                                    onPress={() => Alert.alert('感謝支持！', '您的支持是我們繼續開發的動力。')}
                                    s={s}
                                />
                            </View>
                        </View>
                    </FadeUp>

                    {/* ── 成就 ── */}
                    <FadeUp delay={300}>
                        <View style={s.section}>
                            <Text style={s.sectionTitle}>我的成就</Text>
                            <View style={[s.settingsCard, lifted, { padding: 20 }]}>
                                <View style={s.badgesWrap}>
                                    <AchievementBadge t={theme} s={s} isUnlocked={done >= 1} title="起步" label="完成 1 天" bgCol="#22C55E" icon={<LeafIcon size={26} color={done >= 1 ? '#22C55E' : MUTED} />} />
                                    <AchievementBadge t={theme} s={s} isUnlocked={currentStreak >= 7} title="火熱" label="連讀 7 天" bgCol="#F97316" icon={<FlameIcon size={26} color={currentStreak >= 7 ? '#F97316' : MUTED} />} />
                                    <AchievementBadge t={theme} s={s} isUnlocked={done >= 30} title="累積" label="完成 30 天" bgCol="#3B82F6" icon={<CalCheckIcon size={26} color={done >= 30 ? '#3B82F6' : MUTED} />} />
                                    <AchievementBadge t={theme} s={s} isUnlocked={currentStreak >= 30} title="堅定" label="連讀 30 天" bgCol="#8B5CF6" icon={<DiamondIcon size={26} color={currentStreak >= 30 ? '#8B5CF6' : MUTED} />} />
                                    <AchievementBadge t={theme} s={s} isUnlocked={done >= 100} title="恆心" label="完成 100 天" bgCol="#EF4444" icon={<TrophyIcon size={26} color={done >= 100 ? '#EF4444' : MUTED} />} />
                                    <AchievementBadge t={theme} s={s} isUnlocked={done >= 365} title="讀完一遍" label="完成 365 天" bgCol="#F59E0B" icon={<CrownIcon size={26} color={done >= 365 ? '#F59E0B' : MUTED} />} />
                                </View>
                            </View>
                        </View>
                    </FadeUp>

                    <FadeUp delay={360}>
                        <View style={s.footerRow}>
                            <View style={s.heartWrap}>
                                <Svg width={14} height={14} viewBox="0 0 24 24">
                                    <Path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" fill="#DC2626" />
                                </Svg>
                            </View>
                            <Text style={s.versionText}>BibleDaily v1.0.0 · Made with love</Text>
                        </View>
                    </FadeUp>

                    <View style={{ height: 24 }} />
                </ScrollView>

                {showTimePicker && (
                    <DateTimePicker
                        value={remindDate}
                        mode="time"
                        is24Hour
                        display="default"
                        onChange={(_, date) => {
                            setShowTimePicker(false);
                            if (date) setRemindTime(date.getHours(), date.getMinutes());
                        }}
                    />
                )}

                {showDatePicker && (
                    <DateTimePicker
                        value={startD}
                        mode="date"
                        display="default"
                        onChange={(_, date) => {
                            setShowDatePicker(false);
                            if (date) {
                                const iso = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
                                setStartDate(iso);
                            }
                        }}
                    />
                )}
            </SafeAreaView>
        </LinearGradient>
    );
}

// ── Styles ────────────────────────────────────────────────────────────────────
const createStyles = (t: ThemeColors) => StyleSheet.create({
    gradient: { flex: 1 },
    safe: { flex: 1 },
    scroll: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 40 },

    pageTitle: {
        fontSize: 22, fontWeight: '900', color: '#fff', textAlign: 'center', paddingVertical: 14,
        textShadowColor: 'rgba(0,0,0,0.15)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 4,
    },

    // Theme switcher
    themeRow: { flexDirection: 'row', gap: 10, paddingBottom: 8, paddingTop: 6, paddingHorizontal: 6 },
    themeCardOuter: {
        width: 90, height: 60,
        borderRadius: 14,
    },
    themeCardInner: {
        flex: 1, borderRadius: 14,
        justifyContent: 'center', alignItems: 'center',
    },
    // Absolutely-positioned ring overlay - works on Android without overflow clipping issues
    themeCardRing: {
        position: 'absolute', top: -3, left: -3, right: -3, bottom: -3,
        borderRadius: 17, borderWidth: 3, borderColor: 'rgba(255,255,255,0.9)',
    },
    themeLabel: { fontSize: 12, fontWeight: '800', color: '#fff', textShadowColor: 'rgba(0,0,0,0.3)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 3 },

    // Profile card
    profileCard: { backgroundColor: t.CARD, borderRadius: 24, padding: 20, marginBottom: 20 },
    userRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
    avatarWrap: { position: 'relative' },
    avatar: { width: 62, height: 62, borderRadius: 31, backgroundColor: 'rgba(0,0,0,0.05)' },
    onlineDot: {
        position: 'absolute', bottom: 1, right: 1,
        width: 13, height: 13, borderRadius: 7,
        backgroundColor: '#22C55E', borderWidth: 2, borderColor: t.CARD,
    },
    userInfo: { flex: 1 },
    userName: { fontSize: 18, fontWeight: '900', color: t.TEXT },
    userSub: { fontSize: 12.5, color: t.MUTED, marginTop: 2, fontWeight: '500' },
    logoutBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10, backgroundColor: 'rgba(220,38,38,0.1)' },
    logoutText: { fontSize: 13, fontWeight: '700', color: '#DC2626' },

    guestRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
    guestIcon: { width: 62, height: 62, borderRadius: 31, backgroundColor: t.ACCL, alignItems: 'center', justifyContent: 'center' },
    loginBtn: { backgroundColor: '#06C755', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10 },
    loginBtnText: { color: '#fff', fontSize: 13, fontWeight: '800' },
    guestSyncHint: { marginTop: 12, backgroundColor: `${t.ACC}12`, borderRadius: 12, padding: 10 },
    guestSyncText: { fontSize: 12, color: t.ACC, fontWeight: '600', textAlign: 'center' },

    // Stats
    statsRow: { flexDirection: 'row', gap: 8, marginTop: 16 },
    statChip: { flex: 1, borderRadius: 12, padding: 10, alignItems: 'center' },
    statNum: { fontSize: 17, fontWeight: '900' },
    statLabel: { fontSize: 10, color: t.MUTED, fontWeight: '600', marginTop: 2 },

    // Progress bar
    progWrap: { marginTop: 14, gap: 6 },
    progTrack: { height: 6, borderRadius: 3, backgroundColor: 'rgba(0,0,0,0.06)', overflow: 'hidden' },
    progFill: { height: '100%', borderRadius: 3 },
    progLabel: { fontSize: 11, color: t.MUTED, fontWeight: '600', textAlign: 'right' },

    // Sections
    section: { marginBottom: 20 },
    sectionTitle: {
        fontSize: 11, fontWeight: '800', color: 'rgba(255,255,255,0.75)',
        letterSpacing: 1.5, textTransform: 'uppercase', marginLeft: 4, marginBottom: 8,
    },
    settingsCard: { backgroundColor: t.CARD, borderRadius: 20, overflow: 'hidden' },
    divider: { height: 1, backgroundColor: 'rgba(0,0,0,0.04)', marginHorizontal: 16 },

    // Row
    settingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 15 },
    settingLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
    iconWrap: { width: 28, alignItems: 'center' },
    settingLabel: { fontSize: 15, fontWeight: '600', color: t.TEXT },
    settingValue: { fontSize: 13.5, fontWeight: '700', color: t.MUTED },

    // Badges
    badgesWrap: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 },
    badgeCard: {
        width: '30%',
        alignItems: 'center',
        paddingVertical: 4,
    },
    badgeIconWrap: {
        width: 56, height: 56, borderRadius: 28,
        alignItems: 'center', justifyContent: 'center',
        marginBottom: 8,
    },
    badgeTitle: { fontSize: 13, fontWeight: '800', color: t.TEXT, marginBottom: 2 },
    badgeLabel: { fontSize: 10, fontWeight: '600', color: t.MUTED },

    // Footer
    footerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 10 },
    heartWrap: { alignItems: 'center', justifyContent: 'center' },
    versionText: { fontSize: 11.5, color: 'rgba(255,255,255,0.45)' },
});
