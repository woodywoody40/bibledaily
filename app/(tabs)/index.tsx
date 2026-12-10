import { Text } from '../../src/components/ReadableText';
import { useMemo, useState, useRef, useCallback } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, useWindowDimensions } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBibleStore, dateToPlanDay } from '../../src/store/useBibleStore';
import { useAuthStore } from '../../src/services/auth';
import { useTheme, useThemeStore, type ThemeColors } from '../../src/store/useThemeStore';
import EditorialImage from '../../src/components/EditorialImage';
import { homeEditorial } from '../../src/constants/editorial';
import { useTeamStore } from '../../src/store/useTeamStore';
import { GOLDEN_VERSES } from '../../src/constants/goldenVerses';
import biblePlan from '../../src/constants/biblePlan.json';
import AppIcon from '../../src/components/AppIcon';
import BrandMark from '../../src/components/BrandMark';
import { getHomeLayout } from '../../src/utils/responsiveLayout';
import { useReaderStore } from '../../src/store/useReaderStore';
import ReadingStatus from '../../src/components/ReadingStatus';
import ListenTodayButton from '../../src/components/ListenTodayButton';
import { useSettingsStore } from '../../src/store/useSettingsStore';
import PublicResourceLinks from '../../src/components/PublicResourceLinks';

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];

export default function DashboardScreen() {
    const theme = useTheme();
    const themeType = useThemeStore(s => s.themeType);
    const easyRead = useSettingsStore(s => s.easyRead);
    const [showDetails, setShowDetails] = useState(false);
    const scrollRef = useRef<ScrollView>(null);
    useFocusEffect(useCallback(() => { scrollRef.current?.scrollTo({ y: 0, animated: false }); }, [easyRead]));
    const styles = useMemo(() => createStyles(theme), [theme]);
    const { width, height } = useWindowDimensions();
    const insets = useSafeAreaInsets();
    const layout = getHomeLayout(width, height, easyRead, insets.left + insets.right);
    const router = useRouter();
    const { currentStreak, completedDays, currentDay, startDate } = useBibleStore();
    const { user, login, loading } = useAuthStore();
    const { teamId, members } = useTeamStore();
    const [showYear, setShowYear] = useState(false);
    const today = new Date();
    const dateLabel = `${today.getMonth() + 1} 月 ${today.getDate()} 日 · 星期${WEEKDAYS[today.getDay()]}`;
    const todayDone = completedDays.includes(currentDay);
    const bookmark = useReaderStore(s => s.bookmarks[`${startDate}:${currentDay}`]);
    const bookmarks = useReaderStore(s => s.bookmarks);
    const previous = Object.values(bookmarks).filter(b => b.startDate === startDate && b.day !== currentDay && !completedDays.includes(b.day)).sort((a, b) => b.updatedAt - a.updatedAt)[0];
    const done = completedDays.length;
    const dailyVerse = GOLDEN_VERSES[Math.floor(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) / 86400000) % GOLDEN_VERSES.length];
    const passages = biblePlan[Math.max(0, Math.min(currentDay - 1, 364))]?.passages ?? [];
    const passageLabel = passages.map(p => p.ref).join('・');
    const completed = new Set(completedDays);
    const week = Array.from({ length: 7 }, (_, index) => {
        const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - ((today.getDay() + 6) % 7) + index);
        const day = dateToPlanDay(date, startDate);
        return { date, day, isToday: date.toDateString() === today.toDateString(), isDone: day !== null && completed.has(day) };
    });

    return (
        <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
            <ScrollView ref={scrollRef} contentContainerStyle={[styles.scroll, { maxWidth: layout.width, paddingHorizontal: layout.padding }]} showsVerticalScrollIndicator={false}>
                <View style={styles.appBar}>
                    <View style={styles.brand}>
                        <BrandMark size={26} color={theme.TEXT} />
                        <Text style={styles.brandName}>每日讀經</Text>
                    </View>
                    <TouchableOpacity accessibilityRole="button" accessibilityLabel={easyRead ? '關閉好讀模式' : '開啟好讀模式'} onPress={() => useSettingsStore.getState().setEasyRead(!easyRead)} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 8 }}><Text style={{ fontSize: 16, color: theme.TEXT, textDecorationLine: 'underline' }}>{easyRead ? '一般字級' : '字大一點'}</Text></TouchableOpacity>
                </View>
                <View style={layout.twoColumns && [styles.columns, { gap: layout.gap }]}>
                    <View style={layout.twoColumns && styles.dailyColumn}>
                        <View style={styles.welcome}>
                            <Text style={styles.date}>{dateLabel}</Text>
                            <Text accessibilityRole="header" style={[styles.title, layout.isTablet && styles.tabletTitle]}>{todayDone ? '今天，也與神靠近了一點。' : '把今天，留一點給神。'}</Text>
                            <Text style={styles.subtitle}>{todayDone ? '讓讀過的話語，陪你走進生活。' : '放慢腳步，從一段經文開始。'}</Text>
                        </View>
                        {!easyRead && <EditorialImage source={homeEditorial(themeType)} style={[styles.morningImage, layout.isTablet && styles.tabletImage]} resizeMode="cover" />}
                        {easyRead && <View style={{ gap: 12, paddingTop: 10, paddingBottom: 24 }}>
                            <TouchableOpacity accessibilityRole="button" accessibilityLabel="開始今日閱讀" onPress={() => router.push({ pathname: '/(tabs)/read', params: { day: String(currentDay) } })} style={styles.readButton}><AppIcon name="book-open" size={24} color={theme.ON_ACC} /><Text style={styles.readButtonText}>{bookmark ? '接續今日閱讀' : '開始今日閱讀'}</Text></TouchableOpacity>
                            <ListenTodayButton />
                            <Text style={styles.passage}>{passageLabel}</Text>
                        </View>}
                        <View style={styles.verseSection}>
                            <Text style={[styles.verseText, layout.isTablet && styles.tabletVerse]}>{dailyVerse.text}</Text>
                            <Text style={styles.verseReference}>{dailyVerse.ref}</Text>
                        </View>
                    </View>
                    <View style={layout.twoColumns && [styles.progressColumn, { width: layout.progressWidth }]}>
                        {!easyRead && <View style={styles.readingSection}>
                            <View style={styles.sectionHeader}>
                                <Text accessibilityRole="header" aria-level={2} style={styles.sectionTitle}>今日讀經</Text>
                                <Text style={styles.meta}>第 {currentDay} / 365 天</Text>
                            </View>
                            <Text style={styles.passage}>{passageLabel}</Text>
                            <TouchableOpacity onPress={() => router.push({ pathname: '/(tabs)/read', params: { day: String(currentDay) } })} activeOpacity={0.82} style={styles.readButton} accessibilityRole="button" accessibilityLabel={todayDone ? '重新閱讀今天的經文' : `${bookmark ? '接續' : '開始'}第 ${currentDay} 天閱讀`}>
                                <AppIcon name={todayDone ? 'check' : 'book-open'} size={19} color={theme.ON_ACC} strokeWidth={1.8} />
                                <Text style={styles.readButtonText}>{todayDone ? '今日已完成，再讀一次' : bookmark ? '接續今日閱讀' : '開始今日閱讀'}</Text>
                                <AppIcon name="arrow-right" size={18} color={theme.ON_ACC} strokeWidth={1.7} />
                            </TouchableOpacity>
                            <ListenTodayButton />
                            {!todayDone && bookmark && <Text style={styles.meta}>上次讀到 {bookmark.anchor.book} {bookmark.anchor.chapter} 章 {bookmark.anchor.verseNum.split(':').pop()} 節</Text>}
                            {previous && <TouchableOpacity accessibilityRole="button" accessibilityLabel={`接續第 ${previous.day} 天未完成的閱讀`} onPress={() => router.push({ pathname: '/(tabs)/read', params: { day: String(previous.day) } })} style={{ minHeight: 44, justifyContent: 'center' }}>
                                <Text style={styles.meta}>接續第 {previous.day} 天 · {previous.anchor.book} {previous.anchor.chapter} 章</Text>
                            </TouchableOpacity>}
                        </View>}
                        {easyRead && <TouchableOpacity style={{ minHeight: 56, paddingVertical: 14 }} accessibilityRole="button" accessibilityState={{ expanded: showDetails }} onPress={() => setShowDetails(value => !value)}><Text style={styles.sectionTitle}>{showDetails ? '收起閱讀紀錄' : `查看閱讀紀錄 · 已讀 ${done} 天`}</Text></TouchableOpacity>}
                        {(!easyRead || showDetails) && <>
                        <View style={styles.weekSection}>
                            <View style={styles.sectionHeader}>
                                <Text accessibilityRole="header" aria-level={2} style={styles.sectionTitle}>慢慢讀，日日累積</Text>
                                <Text style={styles.meta}>{currentStreak > 0 ? `已連續 ${currentStreak} 天` : '每一天，都是新的開始'}</Text>
                            </View>
                            <View style={styles.weekRow}>
                                {week.map(({ date, isToday, isDone }) => (
                                    <View key={date.toDateString()} style={styles.weekDay} accessible accessibilityLabel={`星期${WEEKDAYS[date.getDay()]}，${isToday ? '今天，' : ''}${isDone ? '已閱讀' : '尚未閱讀'}`}>
                                        <Text style={[styles.weekLabel, isToday && { color: theme.TEXT }]}>{WEEKDAYS[date.getDay()]}</Text>
                                        <View style={[styles.weekCircle, isToday && { borderColor: theme.ACC }, isDone && { backgroundColor: theme.ACC, borderColor: theme.ACC }]}>
                                            {isDone ? <AppIcon name="check" size={17} color={theme.ON_ACC} strokeWidth={1.8} /> : <Text style={[styles.weekDate, isToday && { color: theme.TEXT, fontWeight: '600' }]}>{date.getDate()}</Text>}
                                        </View>
                                        <View style={[styles.todayDot, { backgroundColor: isToday ? theme.ACC : 'transparent' }]} />
                                    </View>
                                ))}
                            </View>
                            <TouchableOpacity onPress={() => router.push('/(tabs)/read')} style={styles.progressLink} activeOpacity={0.7} accessibilityRole="button" accessibilityLabel="查看完整讀經日曆">
                                <Text style={styles.meta}>已讀 {done} 天，讓每一次累積都有意義。</Text>
                                <AppIcon name="chevron-right" size={16} color={theme.MUTED} />
                            </TouchableOpacity>
                        </View>
                        {!!teamId && members.length > 0 && (
                            <TouchableOpacity style={styles.teamRow} onPress={() => router.push('/(tabs)/team')} activeOpacity={0.7} accessibilityRole="button" accessibilityLabel="查看讀經小隊">
                                <AppIcon name="users" size={20} color={theme.SUB} />
                                <View style={{ flex: 1, gap: 4 }}><Text style={styles.sectionTitle}>有人與你一起讀</Text><Text style={styles.meta}>小隊今日已有 {members.filter(m => m.doneToday).length} 人完成閱讀</Text></View>
                                <AppIcon name="chevron-right" size={17} color={theme.MUTED} />
                            </TouchableOpacity>
                        )}
                        <View style={styles.yearSection}>
                            <TouchableOpacity onPress={() => setShowYear(v => !v)} style={styles.yearToggle} activeOpacity={0.7} accessibilityRole="button" accessibilityLabel={showYear ? '收起年度足跡' : '展開年度足跡'} accessibilityState={{ expanded: showYear }}>
                                <Text style={styles.sectionTitle}>這一年的足跡</Text>
                                <View style={styles.yearValue}><Text style={styles.meta}>{done} / 365</Text><View style={{ transform: [{ rotate: showYear ? '90deg' : '0deg' }] }}><AppIcon name="chevron-right" size={16} color={theme.MUTED} /></View></View>
                            </TouchableOpacity>
                            <View style={styles.progressTrack}><View style={[styles.progressFill, { width: `${Math.min(done / 365 * 100, 100)}%` }]} /></View>
                            {showYear && <View style={styles.yearGrid}>
                                {Array.from({ length: 365 }, (_, i) => <View key={i} accessible accessibilityLabel={`第 ${i + 1} 天，${completed.has(i + 1) ? '已讀' : '未讀'}`} style={{ width: layout.yearCell, height: layout.yearCell, borderRadius: 2, backgroundColor: completed.has(i + 1) ? theme.ACC : i + 1 === currentDay ? theme.ACCM : theme.BORDER }} />)}
                            </View>}
                        </View>
                        </>}
                    </View>
                </View>
                <ReadingStatus />
                <TouchableOpacity onPress={user ? () => router.push('/(tabs)/profile') : login} disabled={loading} activeOpacity={0.7} style={styles.syncRow} accessibilityRole="button" accessibilityLabel={user ? '查看個人設定' : '使用 LINE 登入並同步閱讀進度'}>
                    <AppIcon name={user ? 'check' : 'user'} size={15} color={theme.MUTED} />
                    <Text style={styles.syncText}>{user ? `${user.name}，查看同步與閱讀設定` : loading ? '正在登入…' : '登入 LINE，同步完成紀錄'}</Text>
                    <AppIcon name="chevron-right" size={14} color={theme.MUTED} />
                </TouchableOpacity>
                <Text style={styles.footer}>一天一點，讓話語走進生活。</Text>
                <PublicResourceLinks />
            </ScrollView>
        </SafeAreaView>
    );
}

const createStyles = (t: ThemeColors) => StyleSheet.create({
    safe: { flex: 1, backgroundColor: t.BG },
    scroll: { width: '100%', alignSelf: 'center', paddingTop: 20, paddingBottom: 32 },
    columns: { flexDirection: 'row', alignItems: 'flex-start', paddingTop: 8 },
    dailyColumn: { flex: 1, minWidth: 0 },
    progressColumn: { flexShrink: 0, minWidth: 0 },
    tabletTitle: { fontSize: 32, lineHeight: 44 },
    tabletImage: { height: 224 },
    tabletVerse: { fontSize: 19, lineHeight: 34, maxWidth: 700 },
    appBar: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
    brand: { flexDirection: 'row', alignItems: 'center', gap: 9 },
    brandName: { fontSize: 15, fontWeight: '600', letterSpacing: 1, color: t.TEXT },
    date: { fontSize: 12, color: t.MUTED },
    welcome: { paddingTop: 32, paddingBottom: 22, gap: 9 },
    title: { fontSize: 25, lineHeight: 36, fontWeight: '600', letterSpacing: 0.2, color: t.TEXT },
    subtitle: { fontSize: 14, lineHeight: 22, color: t.SUB },
    morningImage: { width: '100%', height: 162, borderRadius: 12, backgroundColor: t.ACCL },
    verseSection: { paddingTop: 22, paddingBottom: 24, borderBottomWidth: 1, borderColor: t.BORDER, gap: 10 },
    verseText: { fontSize: 17, lineHeight: 30, letterSpacing: 0.6, fontWeight: '400', color: t.TEXT },
    verseReference: { fontSize: 12, color: t.MUTED },
    readingSection: { paddingTop: 26, paddingBottom: 26, gap: 14 },
    sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 },
    sectionTitle: { fontSize: 15, fontWeight: '600', lineHeight: 23, color: t.TEXT },
    meta: { fontSize: 12, lineHeight: 19, color: t.MUTED },
    passage: { fontSize: 16, lineHeight: 26, color: t.SUB },
    readButton: { minHeight: 56, borderRadius: 12, backgroundColor: t.ACC, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, paddingHorizontal: 18, paddingVertical: 14 },
    readButtonText: { flex: 1, fontSize: 15, fontWeight: '600', color: t.ON_ACC, textAlign: 'center' },
    weekSection: { paddingVertical: 23, borderTopWidth: 1, borderBottomWidth: 1, borderColor: t.BORDER },
    weekRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 21, marginBottom: 9 },
    weekDay: { alignItems: 'center', gap: 8 },
    weekLabel: { fontSize: 11, color: t.MUTED },
    weekCircle: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'transparent', backgroundColor: t.ACCL },
    weekDate: { fontSize: 12, color: t.MUTED },
    todayDot: { width: 3, height: 3, borderRadius: 2 },
    progressLink: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 8, minHeight: 44 },
    teamRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 23, borderBottomWidth: 1, borderColor: t.BORDER },
    yearSection: { paddingTop: 12, paddingBottom: 23 },
    yearToggle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48 },
    yearValue: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    progressTrack: { height: 3, borderRadius: 2, backgroundColor: t.BORDER, overflow: 'hidden' },
    progressFill: { height: '100%', backgroundColor: t.ACC },
    yearGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 20 },
    syncRow: { flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 44, justifyContent: 'center' },
    syncText: { flexShrink: 1, fontSize: 12, lineHeight: 20, color: t.MUTED },
    footer: { textAlign: 'center', color: t.MUTED, fontSize: 11, marginTop: 18, lineHeight: 18 },
});
