import { useEffect, useRef, useState } from 'react';
import {
    View, Text, StyleSheet, ScrollView, TouchableOpacity,
    Alert, Switch, Platform, Image, Animated, Linking,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Circle, G, Defs, LinearGradient as SvgGrad, Stop } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useAuthStore } from '../../src/services/auth';
import { useBibleStore } from '../../src/store/useBibleStore';
import { useSettingsStore } from '../../src/store/useSettingsStore';
import { ACC, ACCL, ACCM, CARD, TEXT, MUTED, SHD, SUB, GRAD, GRAD_LOC, GRAD_START, GRAD_END } from '../../src/constants/theme';

// ── Shared lifted card style ────────────────────────────────────────────────
const lifted = {
    shadowColor: SHD, shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.18, shadowRadius: 30, elevation: 12,
    borderTopWidth: 0.8, borderTopColor: 'rgba(255,255,255,0.95)',
    borderLeftWidth: 0.5, borderLeftColor: 'rgba(255,255,255,0.60)',
    borderRightWidth: 0, borderBottomWidth: 0,
};

// ── Fade-Up animation helper ────────────────────────────────────────────────
function FadeUp({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
    const anim = useRef(new Animated.Value(0)).current;
    useEffect(() => {
        Animated.spring(anim, { toValue: 1, delay, friction: 8, tension: 45, useNativeDriver: true }).start();
    }, []);
    const opacity = anim;
    const translateY = anim.interpolate({ inputRange: [0, 1], outputRange: [24, 0] });
    return <Animated.View style={{ opacity, transform: [{ translateY }] }}>{children}</Animated.View>;
}

// ── Ring chart for yearly progress ─────────────────────────────────────────
function MiniRing({ pct, size = 48, color = ACC }: { pct: number; size?: number; color?: string }) {
    const r = (size - 8) / 2;
    const circ = 2 * Math.PI * r;
    const used = Math.min(pct, 1) * circ;
    return (
        <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
            <Circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(0,0,0,0.07)" strokeWidth={7} fill="none" />
            <Circle cx={size / 2} cy={size / 2} r={r}
                stroke={color} strokeWidth={7} fill="none"
                strokeDasharray={`${used} ${circ - used}`}
                strokeDashoffset={circ / 4} strokeLinecap="round" />
        </Svg>
    );
}

// ── Icon helpers ────────────────────────────────────────────────────────────
function UserIcon({ size = 24, color = MUTED }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
            <Circle cx="12" cy="7" r="4" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
    );
}
function BellIcon({ size = 20, color = MUTED }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
            <Path d="M13.73 21a2 2 0 0 1-3.46 0" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
    );
}
function CalIcon({ size = 20, color = MUTED }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M19 4H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2z" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
            <Path d="M16 2v4M8 2v4M3 10h18" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
        </Svg>
    );
}
function TrashIcon({ size = 20, color = '#DC2626' }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
    );
}
function ExternalIcon({ size = 16, color = MUTED }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14L21 3" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
    );
}
function StarIcon({ size = 20, color = '#F59E0B' }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
            <Path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
        </Svg>
    );
}

// ── Stat chip ───────────────────────────────────────────────────────────────
function StatChip({ value, label, color }: { value: string | number; label: string; color: string }) {
    return (
        <View style={[s.statChip, { backgroundColor: `${color}15` }]}>
            <Text style={[s.statNum, { color }]}>{value}</Text>
            <Text style={s.statLabel}>{label}</Text>
        </View>
    );
}

// ── Tappable row ─────────────────────────────────────────────────────────────
function SettingRow({
    icon, label, value, onPress, danger, rightNode
}: {
    icon: React.ReactNode; label: string; value?: string;
    onPress?: () => void; danger?: boolean; rightNode?: React.ReactNode;
}) {
    const scale = useRef(new Animated.Value(1)).current;
    function onIn() { Animated.spring(scale, { toValue: 0.97, useNativeDriver: true, speed: 50 }).start(); }
    function onOut() { Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 20 }).start(); }
    return (
        <Animated.View style={{ transform: [{ scale }] }}>
            <TouchableOpacity
                style={s.settingRow}
                onPress={onPress}
                onPressIn={onIn}
                onPressOut={onOut}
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

// ── Badge for streaks ────────────────────────────────────────────────────────
function FireBadge({ streak }: { streak: number }) {
    const size = useRef(new Animated.Value(0)).current;
    useEffect(() => {
        Animated.spring(size, { toValue: 1, friction: 5, tension: 80, useNativeDriver: true }).start();
    }, []);
    return (
        <Animated.View style={[s.fireBadge, { transform: [{ scale: size }] }]}>
            <Text style={s.fireEmoji}>🔥</Text>
            <Text style={s.fireNum}>{streak}</Text>
            <Text style={s.fireSub}>天連讀</Text>
        </Animated.View>
    );
}

// ── Main Screen ──────────────────────────────────────────────────────────────
export default function ProfileScreen() {
    const { user, logout, login, loading } = useAuthStore();
    const { startDate, resetProgress, completedDays, currentStreak, currentDay, setStartDate } = useBibleStore();
    const { remindersEnabled, remindHour, remindMinute, setRemindersEnabled, setRemindTime } = useSettingsStore();

    const [showTimePicker, setShowTimePicker] = useState(false);
    const [showDatePicker, setShowDatePicker] = useState(false);

    const remindDate = new Date();
    remindDate.setHours(remindHour, remindMinute);
    const startD = new Date(startDate);

    const done = completedDays.length;
    const pct = done / 365;

    // Calculate longest streak
    const remaining = 365 - done;
    const pctLabel = (pct * 100).toFixed(1);

    async function handleLogout() {
        Alert.alert('登出', '確定要登出帳號嗎？', [
            { text: '取消', style: 'cancel' },
            { text: '登出', style: 'destructive', onPress: logout },
        ]);
    }

    async function handleReset() {
        Alert.alert('⚠️ 重置進度', '此操作將清除所有讀經記錄，無法復原。確定要重置嗎？', [
            { text: '取消', style: 'cancel' },
            { text: '確定重置', style: 'destructive', onPress: resetProgress },
        ]);
    }

    return (
        <LinearGradient colors={GRAD} locations={GRAD_LOC} start={GRAD_START} end={GRAD_END} style={s.gradient}>
            <SafeAreaView style={s.safe}>
                <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>

                    <FadeUp delay={0}>
                        <Text style={s.pageTitle}>個人設定</Text>
                    </FadeUp>

                    {/* ── User Profile Card ── */}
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

                                    {/* Stats Row */}
                                    <View style={s.statsRow}>
                                        <StatChip value={done} label="完成" color={ACC} />
                                        <StatChip value={remaining} label="剩餘" color="#8B5CF6" />
                                        <StatChip value={`${pctLabel}%`} label="進度" color="#0EA5E9" />
                                        <StatChip value={currentStreak} label="連讀🔥" color="#F59E0B" />
                                    </View>

                                    {/* Progress bar */}
                                    <View style={s.progWrap}>
                                        <View style={s.progTrack}>
                                            <View style={[s.progFill, { width: `${pct * 100}%` }]}>
                                                <LinearGradient colors={['#F5908A', '#C21E3C']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
                                            </View>
                                        </View>
                                        <Text style={s.progLabel}>一年讀完聖經 · 第 {currentDay} 天</Text>
                                    </View>
                                </>
                            ) : (
                                <View style={s.guestRow}>
                                    <View style={s.guestIcon}>
                                        <UserIcon size={32} color={ACC} />
                                    </View>
                                    <View style={{ flex: 1 }}>
                                        <Text style={s.userName}>訪客模式</Text>
                                        <Text style={s.userSub}>登入後可同步進度至雲端</Text>
                                    </View>
                                    <TouchableOpacity onPress={login} disabled={loading} style={s.loginBtn} activeOpacity={0.85}>
                                        {loading ? (
                                            <Text style={s.loginBtnText}>登入中...</Text>
                                        ) : (
                                            <Text style={s.loginBtnText}>LINE 登入</Text>
                                        )}
                                    </TouchableOpacity>
                                </View>
                            )}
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
                                    rightNode={
                                        <Switch
                                            value={remindersEnabled}
                                            onValueChange={setRemindersEnabled}
                                            trackColor={{ true: ACC, false: '#E2E8F0' }}
                                            thumbColor={remindersEnabled ? '#fff' : '#CBD5E1'}
                                        />
                                    }
                                />
                                <View style={s.divider} />
                                <SettingRow
                                    icon={<View style={{ width: 20 }}><Text style={{ fontSize: 18 }}>⏰</Text></View>}
                                    label="提醒時間"
                                    value={`${remindHour.toString().padStart(2, '0')}:${remindMinute.toString().padStart(2, '0')}`}
                                    onPress={() => setShowTimePicker(true)}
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
                                />
                                <View style={s.divider} />
                                <SettingRow
                                    icon={<View style={{ width: 20 }}><Text style={{ fontSize: 18 }}>📊</Text></View>}
                                    label="今日進度"
                                    value={`第 ${currentDay} 天`}
                                />
                                <View style={s.divider} />
                                <SettingRow
                                    icon={<TrashIcon color="#DC2626" />}
                                    label="重置所有進度"
                                    onPress={handleReset}
                                    danger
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
                                    icon={<View style={{ width: 20 }}><Text style={{ fontSize: 18 }}>📖</Text></View>}
                                    label="使用版本"
                                    value="v1.0.0"
                                />
                                <View style={s.divider} />
                                <SettingRow
                                    icon={<ExternalIcon color={ACC} />}
                                    label="聖經來源"
                                    value="和合本"
                                    onPress={() => Linking.openURL('https://www.bible.com/zh-TW')}
                                />
                                <View style={s.divider} />
                                <SettingRow
                                    icon={<StarIcon color="#F59E0B" />}
                                    label="評分應用程式"
                                    onPress={() => Alert.alert('感謝支持！', '您的支持是我們繼續開發的動力 🙏')}
                                />
                            </View>
                        </View>
                    </FadeUp>

                    {/* ── Achievement Badges ── */}
                    {done > 0 && (
                        <FadeUp delay={300}>
                            <View style={s.section}>
                                <Text style={s.sectionTitle}>成就</Text>
                                <View style={[s.settingsCard, lifted, { padding: 16, flexDirection: 'row', flexWrap: 'wrap', gap: 10 }]}>
                                    {done >= 1 && <View style={s.badge}><Text style={s.badgeEmoji}>🌱</Text><Text style={s.badgeText}>起步</Text></View>}
                                    {done >= 7 && <View style={s.badge}><Text style={s.badgeEmoji}>📅</Text><Text style={s.badgeText}>一週</Text></View>}
                                    {done >= 30 && <View style={s.badge}><Text style={s.badgeEmoji}>🏅</Text><Text style={s.badgeText}>一個月</Text></View>}
                                    {done >= 100 && <View style={s.badge}><Text style={s.badgeEmoji}>🏆</Text><Text style={s.badgeText}>百日</Text></View>}
                                    {done >= 365 && <View style={[s.badge, { backgroundColor: '#FFF8DC' }]}><Text style={s.badgeEmoji}>👑</Text><Text style={s.badgeText}>全年</Text></View>}
                                    {currentStreak >= 7 && <View style={s.badge}><Text style={s.badgeEmoji}>🔥</Text><Text style={s.badgeText}>連讀7天</Text></View>}
                                    {currentStreak >= 30 && <View style={[s.badge, { backgroundColor: '#FFF0F3' }]}><Text style={s.badgeEmoji}>💎</Text><Text style={s.badgeText}>連讀30天</Text></View>}
                                </View>
                            </View>
                        </FadeUp>
                    )}

                    <FadeUp delay={350}>
                        <Text style={s.versionText}>
                            BibleDaily v1.0.0 · Made with ❤️
                        </Text>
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

// ── Styles ───────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
    gradient: { flex: 1 },
    safe: { flex: 1 },
    scroll: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 40 },

    pageTitle: {
        fontSize: 22, fontWeight: '900', color: '#fff',
        textAlign: 'center', paddingVertical: 14,
        textShadowColor: 'rgba(0,0,0,0.15)',
        textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 4,
    },

    // Profile card
    profileCard: { backgroundColor: CARD, borderRadius: 24, padding: 20, marginBottom: 20 },
    userRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
    avatarWrap: { position: 'relative' },
    avatar: { width: 62, height: 62, borderRadius: 31, backgroundColor: '#F1F5F9' },
    onlineDot: {
        position: 'absolute', bottom: 1, right: 1,
        width: 13, height: 13, borderRadius: 7,
        backgroundColor: '#22C55E', borderWidth: 2, borderColor: '#fff',
    },
    userInfo: { flex: 1 },
    userName: { fontSize: 18, fontWeight: '900', color: TEXT },
    userSub: { fontSize: 12.5, color: MUTED, marginTop: 2, fontWeight: '500' },
    logoutBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10, backgroundColor: '#FEF2F2' },
    logoutText: { fontSize: 13, fontWeight: '700', color: '#DC2626' },

    guestRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
    guestIcon: { width: 62, height: 62, borderRadius: 31, backgroundColor: '#FFF0F3', alignItems: 'center', justifyContent: 'center' },
    loginBtn: { backgroundColor: '#06C755', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10 },
    loginBtnText: { color: '#fff', fontSize: 13, fontWeight: '800' },

    // Stats
    statsRow: { flexDirection: 'row', gap: 8, marginTop: 16 },
    statChip: { flex: 1, borderRadius: 12, padding: 10, alignItems: 'center' },
    statNum: { fontSize: 18, fontWeight: '900' },
    statLabel: { fontSize: 10, color: MUTED, fontWeight: '600', marginTop: 2 },

    // Progress bar
    progWrap: { marginTop: 16, gap: 6 },
    progTrack: { height: 6, borderRadius: 3, backgroundColor: '#F0EDF1', overflow: 'hidden' },
    progFill: { height: '100%', borderRadius: 3 },
    progLabel: { fontSize: 11, color: MUTED, fontWeight: '600', textAlign: 'right' },

    // Section
    section: { marginBottom: 20 },
    sectionTitle: {
        fontSize: 11, fontWeight: '800', color: 'rgba(255,255,255,0.75)',
        letterSpacing: 1.5, textTransform: 'uppercase', marginLeft: 4, marginBottom: 8,
    },
    settingsCard: { backgroundColor: CARD, borderRadius: 20, overflow: 'hidden' },
    divider: { height: 1, backgroundColor: '#F3F0F4', marginHorizontal: 16 },

    // Row
    settingRow: {
        flexDirection: 'row', alignItems: 'center',
        justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 15,
    },
    settingLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
    iconWrap: { width: 28, alignItems: 'center' },
    settingLabel: { fontSize: 15, fontWeight: '600', color: TEXT },
    settingValue: { fontSize: 13.5, fontWeight: '700', color: MUTED },

    // Badges
    badge: {
        alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8,
        borderRadius: 12, backgroundColor: '#F5F3FF', gap: 2,
    },
    badgeEmoji: { fontSize: 22 },
    badgeText: { fontSize: 10, fontWeight: '700', color: SUB },

    // Fire badge (unused but kept)
    fireBadge: { alignItems: 'center', gap: 2 },
    fireEmoji: { fontSize: 28 },
    fireNum: { fontSize: 20, fontWeight: '900', color: '#F59E0B' },
    fireSub: { fontSize: 10, color: MUTED, fontWeight: '600' },

    versionText: { fontSize: 11.5, color: 'rgba(255,255,255,0.45)', textAlign: 'center', marginTop: 10 },
});
