import { TAB_CONTENT_EDGES } from '../../src/utils/tabBar';
import { Text } from '../../src/components/ReadableText';
import { useEffect, useRef, useState, useMemo } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, Switch, Platform, Image, Animated, Linking } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '../../src/services/auth';
import { useBibleStore } from '../../src/store/useBibleStore';
import { useSettingsStore } from '../../src/store/useSettingsStore';
import { useTheme, useThemeStore, type ThemeColors, THEMES, THEME_OPTIONS } from '../../src/store/useThemeStore';
import AppIcon from '../../src/components/AppIcon';
import PublicResourceLinks from '../../src/components/PublicResourceLinks';
import BrandMark from '../../src/components/BrandMark';
import AppDateTimePicker from '../../src/components/AppDateTimePicker';
import FadeUp from '../../src/components/FadeUp';
import QuarterProgress from '../../src/components/QuarterProgress';
import { getLiftedStyle, SUCCESS_GREEN } from '../../src/utils/ui';
import { alertDialog, confirmDialog } from '../../src/utils/dialog';
import ReminderSettings from '../../src/components/ReminderSettings';
import ReadingFontControl from '../../src/components/ReadingFontControl';
import ReadingStatus from '../../src/components/ReadingStatus';
import { useRouter } from 'expo-router';
import { useReducedMotion } from '../../src/utils/motion';

// ── Stat Chip ─────────────────────────────────────────────────────────────────
function StatChip({ value, label, color, s }: { value: string | number; label: string; color: string; s: any }) {
    const theme = useTheme();
    return (
        <View style={[s.statChip, { backgroundColor: 'transparent' }]}>
            <Text style={[s.statNum, { color: theme.TEXT }]}>{value}</Text>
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
    const reducedMotion = useReducedMotion();
    return (
        <Animated.View style={{ transform: [{ scale }] }}>
            <TouchableOpacity
                style={s.settingRow}
                onPress={onPress}
                onPressIn={() => { if (!reducedMotion) Animated.spring(scale, { toValue: 0.97, useNativeDriver: true, speed: 50 }).start(); }}
                onPressOut={() => { if (!reducedMotion) Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 20 }).start(); }}
                activeOpacity={0.85}
                accessibilityRole={onPress ? 'button' : undefined}
                accessibilityLabel={onPress ? `${label}${value ? `，${value}` : ''}` : undefined}
            >
                <View style={s.settingLeft}>
                    <View style={s.iconWrap}>{icon}</View>
                    <Text style={[s.settingLabel, danger && s.dangerText]}>{label}</Text>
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
    const reducedMotion = useReducedMotion();

    useEffect(() => {
        if (isUnlocked && !reducedMotion) {
            Animated.spring(scale, { toValue: 1, friction: 6, tension: 50, useNativeDriver: true }).start();
        } else {
            scale.setValue(1);
        }
    }, [isUnlocked, reducedMotion]);

    return (
        <Animated.View style={[s.badgeCard, { transform: [{ scale: isUnlocked ? scale : 1 }], opacity: isUnlocked ? 1 : 0.65 }]}>
            <View style={[
                s.badgeIconWrap,
                isUnlocked ? {
                    backgroundColor: t.ACCL,
                    borderColor: t.BORDER,
                    borderWidth: 1.5,
                    shadowColor: bgCol,
                    shadowOffset: { width: 0, height: 6 },
                    shadowOpacity: 0,
                    shadowRadius: 10,
                    elevation: 0,
                } : {
                    backgroundColor: t.BORDER,
                    borderColor: t.BORDER,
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
    const router = useRouter();
    const theme = useTheme();
    const { GRAD, GRAD_LOC, GRAD_START, GRAD_END, ACC, TEXT, MUTED, CARD, SHD, ACCL } = theme;
    const s = useMemo(() => createStyles(theme), [theme]);
    const lifted = useMemo(() => getLiftedStyle(SHD), [SHD]);

    // Theme switcher state
    const { themeType, setTheme } = useThemeStore();

    const { user, logout, login, loading } = useAuthStore();
    const { startDate, resetProgress, completedDays, currentStreak, currentDay, setStartDate } = useBibleStore();
    const { easyRead, setEasyRead } = useSettingsStore();

    const [showDatePicker, setShowDatePicker] = useState(false);

    const startD = new Date(`${startDate}T00:00:00`);

    const done = completedDays.length;
    const pct = done / 365;
    const remaining = 365 - done;
    const pctLabel = (pct * 100).toFixed(1);

    function handleLogout() {
        confirmDialog({
            title: '登出',
            message: '確定要登出帳號嗎？',
            confirmText: '登出',
            destructive: true,
            onConfirm: () => { void logout(); },
        });
    }

    function handleReset() {
        confirmDialog({
            title: '重置進度',
            message: '此操作將清除所有讀經記錄，無法復原。確定要重置嗎？',
            confirmText: '確定重置',
            destructive: true,
            onConfirm: resetProgress,
        });
    }

    const themeOptions = THEME_OPTIONS;

    return (
        <LinearGradient colors={[...GRAD] as [string, string, ...string[]]} locations={GRAD_LOC} start={GRAD_START} end={GRAD_END} style={s.gradient}>
            <SafeAreaView edges={TAB_CONTENT_EDGES} style={s.safe}>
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
                                        <TouchableOpacity onPress={handleLogout} style={s.logoutBtn} activeOpacity={0.8} accessibilityRole="button" accessibilityLabel="登出帳號">
                                            <Text style={s.logoutText}>登出</Text>
                                        </TouchableOpacity>
                                    </View>
                                    <View style={s.statsRow}>
                                        <StatChip value={done} label="完成" color={ACC} s={s} />
                                        <StatChip value={remaining} label="剩餘" color={ACC} s={s} />
                                        <StatChip value={`${pctLabel}%`} label="進度" color={ACC} s={s} />
                                        <StatChip value={currentStreak} label="連讀天" color={ACC} s={s} />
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
                                            <AppIcon name="user" size={30} color={ACC} />
                                        </View>
                                        <View style={{ flex: 1 }}>
                                            <Text style={s.userName}>訪客模式</Text>
                                            <Text style={s.userSub}>進度僅儲存於本機</Text>
                                        </View>
                                        <TouchableOpacity
                                            onPress={login}
                                            disabled={loading}
                                            style={[s.loginBtn, loading && { opacity: 0.65 }]}
                                            activeOpacity={0.85}
                                            accessibilityRole="button"
                                            accessibilityLabel="使用 LINE 登入"
                                        >
                                            <Text style={s.loginBtnText}>{loading ? '登入中...' : 'LINE 登入'}</Text>
                                        </TouchableOpacity>
                                    </View>
                                    <View style={s.statsRow}>
                                        <StatChip value={done} label="完成" color={ACC} s={s} />
                                        <StatChip value={remaining} label="剩餘" color={ACC} s={s} />
                                        <StatChip value={`${pctLabel}%`} label="進度" color={ACC} s={s} />
                                        <StatChip value={currentStreak} label="連讀天" color={ACC} s={s} />
                                    </View>
                                    <View style={[s.guestSyncHint]}>
                                        <Text style={s.guestSyncText}>登入 LINE 可同步完成紀錄；閱讀位置與字級保存在此裝置。</Text>
                                    </View>
                                </View>
                            )}
                            <ReadingStatus />
                        </View>
                    </FadeUp>

                    {Platform.OS === 'web' && <View style={[s.settingsCard, lifted, { marginBottom: 24 }]}>
                        <SettingRow icon={<AppIcon name="share" color={ACC} />} label="iPhone 加到主畫面" value="教學" onPress={() => router.push('/install')} s={s} />
                    </View>}
                    <FadeUp delay={80}>
                        <QuarterProgress />
                    </FadeUp>

                    {/* ── 主題切換 ── */}
                    <FadeUp delay={100}>
                        <View style={s.section}>
                            <Text style={s.sectionTitle}>風格與主題</Text>
                            <View style={s.themeRow}>
                                {themeOptions.map(opt => (
                                    <TouchableOpacity
                                        key={opt.id}
                                        onPress={() => setTheme(opt.id)}
                                        activeOpacity={0.8}
                                        style={s.themeCard}
                                        accessibilityRole="button"
                                        accessibilityLabel={`切換至${opt.label}主題`}
                                        accessibilityState={{ selected: themeType === opt.id }}
                                        {...{ 'aria-pressed': themeType === opt.id }}
                                    >
                                        <View style={[s.themeCardOuter, themeType === opt.id && s.themeCardSelected]}>
                                            <View style={{ width: '100%', height: 78, borderRadius: 8, padding: 10, gap: 9, backgroundColor: THEMES[opt.id].BG, borderWidth: 1, borderColor: THEMES[opt.id].BORDER }}>
                                                <BrandMark size={19} color={THEMES[opt.id].TEXT} />
                                                <View style={{ height: 3, width: '80%', backgroundColor: THEMES[opt.id].MUTED }} />
                                                <View style={{ height: 3, width: '55%', backgroundColor: THEMES[opt.id].BORDER }} />
                                            </View>
                                            <Text numberOfLines={1} style={[s.themeLabel, { color: themeType === opt.id ? theme.TEXT : theme.MUTED }]}>
                                                {opt.label}
                                            </Text>
                                        </View>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </View>
                    </FadeUp>

                    <View style={s.section}>
                        <View style={{ gap: 14, marginBottom: 22 }}>
                            <TouchableOpacity onPress={() => setEasyRead(!easyRead)} accessibilityRole="switch" accessibilityState={{ checked: easyRead }} {...{ 'aria-checked': easyRead }} accessibilityLabel="好讀模式" style={{ minHeight: 64, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
                                <Text style={{ fontSize: 18, fontWeight: '600', color: theme.TEXT }}>好讀模式</Text>
                                <View accessible={false} style={{ width: 56, height: 34, borderRadius: 17, padding: 5, backgroundColor: easyRead ? theme.ACC : theme.BORDER, alignItems: easyRead ? 'flex-end' : 'flex-start' }}><View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: easyRead ? theme.ON_ACC : theme.MUTED }} /></View>
                            </TouchableOpacity>
                            <Text style={{ fontSize: 14, lineHeight: 22, color: theme.SUB }}>放大全部文字與按鈕，首頁直接開始讀經或聽經。隨時可以切回。</Text>
                        </View>
                        <ReadingFontControl />
                        {easyRead && <Text style={{ fontSize: 14, lineHeight: 22, color: theme.SUB, marginTop: 12 }}>好讀模式的經文至少使用 24 級；關閉後恢復原本字級。</Text>}
                    </View>
                    <ReminderSettings />

                    {/* ── 閱讀計劃 ── */}
                    <FadeUp delay={180}>
                        <View style={s.section}>
                            <Text style={s.sectionTitle}>閱讀計劃</Text>
                            <View style={[s.settingsCard, lifted]}>
                                <SettingRow
                                    icon={<AppIcon name="calendar" color={ACC} />}
                                    label="計劃開始日期"
                                    value={startDate}
                                    onPress={() => setShowDatePicker(true)}
                                    s={s}
                                />
                                <View style={s.divider} />
                                <SettingRow
                                    icon={<AppIcon name="chart" color={ACC} />}
                                    label="今日進度"
                                    value={`第 ${currentDay} 天`}
                                    s={s}
                                />
                                <View style={s.divider} />
                                <SettingRow
                                    icon={<AppIcon name="trash" color={theme.DANGER} />}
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
                                    icon={<AppIcon name="info" color={ACC} />}
                                    label="使用版本"
                                    value="v1.0.0"
                                    s={s}
                                />
                                <View style={s.divider} />
                                <SettingRow
                                    icon={<AppIcon name="book-open" color={ACC} />}
                                    label="聖經譯本"
                                    value="和合本"
                                    onPress={() => Linking.openURL('https://www.bible.com/zh-TW')}
                                    s={s}
                                />
                                <View style={s.divider} />
                                <SettingRow
                                    icon={<AppIcon name="external" color={ACC} />}
                                    label="資料來源"
                                    value="bible.com"
                                    onPress={() => Linking.openURL('https://www.bible.com/zh-TW')}
                                    s={s}
                                />
                                <View style={s.divider} />
                                <SettingRow
                                    icon={<AppIcon name="star" color={ACC} filled />}
                                    label="評分應用程式"
                                    onPress={() => alertDialog('感謝支持！', '您的支持是我們繼續開發的動力。')}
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
                                    <AchievementBadge t={theme} s={s} isUnlocked={done >= 1} title="起步" label="完成 1 天" bgCol={ACC} icon={<AppIcon name="leaf" size={26} color={done >= 1 ? ACC : MUTED} />} />
                                    <AchievementBadge t={theme} s={s} isUnlocked={currentStreak >= 7} title="火熱" label="連讀 7 天" bgCol={ACC} icon={<AppIcon name="flame" size={26} color={currentStreak >= 7 ? ACC : MUTED} filled={currentStreak >= 7} />} />
                                    <AchievementBadge t={theme} s={s} isUnlocked={done >= 30} title="累積" label="完成 30 天" bgCol={ACC} icon={<AppIcon name="calendar-check" size={26} color={done >= 30 ? ACC : MUTED} />} />
                                    <AchievementBadge t={theme} s={s} isUnlocked={currentStreak >= 30} title="堅定" label="連讀 30 天" bgCol={ACC} icon={<AppIcon name="diamond" size={26} color={currentStreak >= 30 ? ACC : MUTED} />} />
                                    <AchievementBadge t={theme} s={s} isUnlocked={done >= 100} title="恆心" label="完成 100 天" bgCol={ACC} icon={<AppIcon name="trophy" size={26} color={done >= 100 ? ACC : MUTED} />} />
                                    <AchievementBadge t={theme} s={s} isUnlocked={done >= 365} title="讀完一遍" label="完成 365 天" bgCol={ACC} icon={<AppIcon name="crown" size={26} color={done >= 365 ? ACC : MUTED} />} />
                                </View>
                            </View>
                        </View>
                    </FadeUp>

                    <FadeUp delay={360}>
                        <View style={s.footerRow}>
                            <View style={s.heartWrap}>
                                <AppIcon name="heart" size={14} color="#DC2626" filled />
                            </View>
                            <Text style={s.versionText}>BibleDaily v1.0.0 · Made with love</Text>
                        </View>
                    </FadeUp>

                    <PublicResourceLinks />
                    <View style={{ height: 24 }} />
                </ScrollView>

<AppDateTimePicker
                    visible={showDatePicker}
                    value={startD}
                    mode="date"
                    onClose={() => setShowDatePicker(false)}
                    onChange={(date) => {
                        const iso = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
                        setStartDate(iso);
                    }}
                />
            </SafeAreaView>
        </LinearGradient>
    );
}

// ── Styles ────────────────────────────────────────────────────────────────────
const createStyles = (t: ThemeColors) => StyleSheet.create({
    gradient: { flex: 1 },
    safe: { flex: 1 },
    scroll: { paddingHorizontal: 24, paddingTop: 8, paddingBottom: 32 },

pageTitle: {
        fontSize: 25, fontWeight: '600', color: t.TEXT, paddingTop: 18, paddingBottom: 26,
    },

    // Theme switcher
    themeRow: { flexDirection: 'row', gap: 6, paddingBottom: 8, paddingTop: 6 },
    themeCard: { flex: 1 },
    themeCardOuter: {
        alignItems: 'center', justifyContent: 'center', gap: 9,
        paddingHorizontal: 6, paddingVertical: 8,
        borderRadius: 12, borderWidth: 1.5,
        borderColor: 'transparent',
    },
    themeCardSelected: {
        borderColor: t.ACC,
    },
    themeDot: {
        width: 12, height: 12, borderRadius: 6,
    },
    themeLabel: { fontSize: 12, fontWeight: '500' },

    // Profile card
    profileCard: { backgroundColor: t.CARD, borderRadius: 12, padding: 20, marginBottom: 20, borderWidth: 1, borderColor: t.BORDER },
    userRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
    avatarWrap: { position: 'relative' },
    avatar: { width: 62, height: 62, borderRadius: 31, backgroundColor: t.BORDER },
    onlineDot: {
        position: 'absolute', bottom: 1, right: 1,
        width: 13, height: 13, borderRadius: 7,
        backgroundColor: SUCCESS_GREEN, borderWidth: 2, borderColor: t.CARD,
    },
    userInfo: { flex: 1 },
    userName: { fontSize: 18, fontWeight: '600', color: t.TEXT },
    userSub: { fontSize: 12, color: t.MUTED, marginTop: 2, fontWeight: '500' },
    logoutBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10, backgroundColor: t.DANGER_BG },
    logoutText: { fontSize: 13, fontWeight: '700', color: t.DANGER },
    dangerText: { color: t.DANGER },

    guestRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
    guestIcon: { width: 62, height: 62, borderRadius: 31, backgroundColor: t.ACCL, alignItems: 'center', justifyContent: 'center' },
    loginBtn: { backgroundColor: t.ACC, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, minHeight: 44, justifyContent: 'center' },
    loginBtnText: { color: t.ON_ACC, fontSize: 13, fontWeight: '600' },
    guestSyncHint: { marginTop: 12, backgroundColor: `${t.ACC}12`, borderRadius: 12, padding: 10 },
    guestSyncText: { fontSize: 12, color: t.ACC, fontWeight: '600', textAlign: 'center' },

    // Stats
    statsRow: { flexDirection: 'row', gap: 8, marginTop: 16 },
    statChip: { flex: 1, borderRadius: 12, padding: 10, alignItems: 'center' },
    statNum: { fontSize: 17, fontWeight: '600' },
    statLabel: { fontSize: 11, color: t.MUTED, fontWeight: '600', marginTop: 2 },

    // Progress bar
    progWrap: { marginTop: 14, gap: 6 },
    progTrack: { height: 6, borderRadius: 3, backgroundColor: t.BORDER, overflow: 'hidden' },
    progFill: { height: '100%', borderRadius: 3 },
    progLabel: { fontSize: 11, color: t.MUTED, fontWeight: '600', textAlign: 'right' },

    // Sections
    section: { marginBottom: 20 },
    sectionTitle: {
        fontSize: 14, fontWeight: '600', color: t.TEXT,
        marginBottom: 12,
    },
    settingsCard: { backgroundColor: t.CARD, borderRadius: 12, overflow: 'hidden' },
    divider: { height: 1, backgroundColor: t.BORDER, marginHorizontal: 16 },
    webNotice: { fontSize: 11, lineHeight: 17, color: t.MUTED, fontWeight: '500', paddingHorizontal: 16, paddingBottom: 14, marginTop: -2 },

    // Row
    settingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 15 },
    settingLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
    iconWrap: { width: 28, alignItems: 'center' },
    settingLabel: { fontSize: 15, fontWeight: '600', color: t.TEXT },
    settingValue: { fontSize: 14, fontWeight: '700', color: t.MUTED },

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
    badgeTitle: { fontSize: 13, fontWeight: '600', color: t.TEXT, marginBottom: 2 },
    badgeLabel: { fontSize: 11, fontWeight: '600', color: t.MUTED },

    // Footer
    footerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 10 },
    heartWrap: { alignItems: 'center', justifyContent: 'center' },
    versionText: { fontSize: 11, color: t.MUTED },
});
