import { Text, TextInput } from '../../src/components/ReadableText';
import { useState, useEffect, useMemo } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, FlatList, ActivityIndicator, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from 'expo-router';
import { OT_BOOKS, NT_BOOKS, type BibleBook } from '../../src/constants/bibleBooks';
import { getChapterVerses, preloadBibleSearch, type Verse } from '../../src/utils/bibleApi';
import { useTheme, type ThemeColors } from '../../src/store/useThemeStore';
import AppIcon from '../../src/components/AppIcon';
import FadeUp from '../../src/components/FadeUp';
import { getLiftedStyle } from '../../src/utils/ui';
import { useAppWidth } from '../../src/utils/layout';
import { READING_MAX_WIDTH } from '../../src/utils/responsiveLayout';
import { TAB_CONTENT_EDGES, useThemedTabBarStyle } from '../../src/utils/tabBar';
import { useReaderStore } from '../../src/store/useReaderStore';
import { READING_FONTS } from '../../src/utils/readingPosition';

type Screen = { type: 'books' } | { type: 'chapters'; book: BibleBook } | { type: 'text'; book: BibleBook; ch: number };

export default function BibleScreen() {
    const W = useAppWidth();
    const navigation = useNavigation();
    const theme = useTheme();
    const { GRAD, GRAD_LOC, GRAD_START, GRAD_END, ACC, TEXT, MUTED, SHD } = theme;
    const styles = useMemo(() => createStyles(theme), [theme]);
    const lifted = useMemo(() => getLiftedStyle(SHD), [SHD]);

    const [screen, setScreen] = useState<Screen>({ type: 'books' });
    const [testament, setTestament] = useState<'OT' | 'NT'>('OT');
    const [query, setQuery] = useState('');
    const [verses, setVerses] = useState<Verse[]>([]);
    const [loading, setLoading] = useState(false);
    const tabBarStyle = useThemedTabBarStyle();
    const font = useReaderStore(s => s.font);

    useEffect(() => {
        navigation.setOptions({
            tabBarStyle: screen.type === 'text' ? { ...tabBarStyle, display: 'none' } : tabBarStyle,
        });
    }, [navigation, screen.type, tabBarStyle]);

    const books = testament === 'OT' ? OT_BOOKS : NT_BOOKS;
    const filtered = query.trim()
        ? [...OT_BOOKS, ...NT_BOOKS].filter(b => b.name.includes(query.trim()))
        : books;

    function goBook(book: BibleBook) { setScreen({ type: 'chapters', book }); }

    async function goChapter(book: BibleBook, ch: number) {
        setScreen({ type: 'text', book, ch });
        setLoading(true);
        setVerses([]);
        try {
            await preloadBibleSearch();
            setVerses(getChapterVerses(book.name, ch));
        } catch {
            setVerses([{ verseNum: '1', text: `暫無資料。` }]);
        }
        setLoading(false);
    }

    function back() {
        if (screen.type === 'text') setScreen({ type: 'chapters', book: screen.book });
        else setScreen({ type: 'books' });
    }

    // ── Book list ──────────────────────────────────────────────────────────────
    if (screen.type === 'books') return (
        <View style={[styles.gradient, { backgroundColor: theme.BG }]}>
            <SafeAreaView edges={TAB_CONTENT_EDGES} style={styles.safe}>
                <Text style={styles.pageTitle}>查經</Text>
                <FadeUp delay={0}>
                    <View style={[styles.searchWrap, lifted]}>
                        <AppIcon name="search" color={MUTED} size={19} />
                        <TextInput value={query} onChangeText={setQuery}
                            placeholder="搜尋書卷名稱…" placeholderTextColor={MUTED} accessibilityLabel="搜尋書卷名稱"
                            style={styles.searchInput} />
                        {query.length > 0 && (
                            <TouchableOpacity onPress={() => setQuery('')} accessibilityRole="button" accessibilityLabel="清除搜尋" hitSlop={8} style={styles.clearBtn}>
                                <AppIcon name="x" color={MUTED} size={16} strokeWidth={2.2} />
                            </TouchableOpacity>
                        )}
                    </View>
                </FadeUp>
                {!query && (
                    <View style={styles.segRow}>
                        {(['OT', 'NT'] as const).map(t => (
                            <TouchableOpacity key={t} onPress={() => setTestament(t)}
                                style={[styles.segBtn, testament === t && styles.segActive]}
                                accessibilityRole="tab"
                                accessibilityLabel={t === 'OT' ? '舊約' : '新約'}
                                accessibilityState={{ selected: testament === t }}
                            >
                                <Text style={[styles.segText, testament === t && styles.segTextActive]}>
                                    {t === 'OT' ? '舊約' : '新約'}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                )}
                <FlatList data={filtered} keyExtractor={b => b.abbr}
                    style={styles.list}
                    contentContainerStyle={styles.listContent}
                    showsVerticalScrollIndicator={false}
                    renderItem={({ item }) => (
                        <TouchableOpacity onPress={() => goBook(item)} activeOpacity={0.75}
                            style={[styles.bookRow, lifted]}
                            accessibilityRole="button"
                            accessibilityLabel={`${item.name}，共 ${item.chapters} 章`}
                        >
                            <View style={styles.bookLeft}>
                                <View style={styles.abbrBadge}>
                                    <Text style={styles.abbrText}>{item.abbr}</Text>
                                </View>
                                <Text style={styles.bookName}>{item.name}</Text>
                            </View>
                            <View style={styles.bookRight}>
                                <Text style={styles.chCount}>{item.chapters} 章</Text>
                                <AppIcon name="chevron-right" color={MUTED} size={15} />
                            </View>
                        </TouchableOpacity>
                    )}
                    ListEmptyComponent={
                        <View style={styles.emptyState}>
                            <View style={styles.emptyIcon}><AppIcon name="search" color={MUTED} size={28} /></View>
                            <Text style={styles.emptyTitle}>找不到這卷書</Text>
                            <Text style={styles.emptyText}>試試輸入「創世記」或切換舊約、新約。</Text>
                        </View>
                    }
                />
            </SafeAreaView>
        </View>
    );

    // ── Chapter grid ───────────────────────────────────────────────────────────
    if (screen.type === 'chapters') {
        const { book } = screen;
        const COLS = 5;
        const cellW = Math.floor((W - 40 - 32 - 8 * (COLS - 1)) / COLS);
        return (
            <View style={[styles.gradient, { backgroundColor: theme.BG }]}>
                <SafeAreaView edges={TAB_CONTENT_EDGES} style={styles.safe}>
                    <View style={styles.subHeader}>
                        <TouchableOpacity onPress={back} style={styles.backBtn} accessibilityRole="button" accessibilityLabel="返回書卷列表" hitSlop={8}>
                            <AppIcon name="chevron-left" color={TEXT} size={21} />
                        </TouchableOpacity>
                        <Text style={styles.subTitle}>{book.name}</Text>
                        <View style={{ width: 44 }} />
                    </View>
                    <FadeUp delay={0} fillFlex>
                        <ScrollView contentContainerStyle={styles.chGrid} showsVerticalScrollIndicator={false}>
                            {Array.from({ length: book.chapters }, (_, i) => i + 1).map(ch => (
                                <TouchableOpacity key={ch} onPress={() => goChapter(book, ch)} activeOpacity={0.75}
                                    style={[styles.chCell, { width: cellW, height: cellW }, lifted]}
                                    accessibilityRole="button"
                                    accessibilityLabel={`${book.name}第 ${ch} 章`}
                                >
                                    <Text style={styles.chNum}>{ch}</Text>
                                </TouchableOpacity>
                            ))}
                            <View style={{ height: 40 }} />
                        </ScrollView>
                    </FadeUp>
                </SafeAreaView>
            </View>
        );
    }

    // ── Text view ──────────────────────────────────────────────────────────────
    const { book, ch } = screen;
    return (
        <View style={[styles.gradient, { backgroundColor: theme.BG }]}>
            <SafeAreaView style={styles.safe}>
                <View style={styles.subHeader}>
                    <TouchableOpacity onPress={back} style={styles.backBtn} accessibilityRole="button" accessibilityLabel="返回章節列表" hitSlop={8}>
                        <AppIcon name="chevron-left" color={TEXT} size={21} />
                    </TouchableOpacity>
                    <Text style={styles.subTitle}>{book.name} {ch} 章</Text>
                    <View style={{ width: 44 }} />
                </View>
                <FadeUp delay={0} fillFlex>
                    <ScrollView contentContainerStyle={styles.textContent} showsVerticalScrollIndicator={false}>
                        <View style={[styles.textCard, lifted]}>
                            <Text style={styles.textRef}>{book.name} 第 {ch} 章</Text>
                            <View style={styles.textDivider} />
                            {loading ? (
                                <View style={styles.loadingState}>
                                    <ActivityIndicator color={ACC} />
                                    <Text style={[styles.loadingText, { color: MUTED }]}>載入經文中…</Text>
                                </View>
                            ) : (
                                <View style={styles.versesWrap}>
                                    {verses.map((v, vi) => (
                                        <View key={vi} style={styles.verseRow}>
                                            <Text style={[styles.textBody, { fontSize: READING_FONTS[font], lineHeight: Math.round(READING_FONTS[font] * 1.85) }]}>
                                                <Text style={styles.verseHighlight}>{v.verseNum}</Text>
                                                {'  '}{v.text}
                                            </Text>
                                        </View>
                                    ))}
                                </View>
                            )}
                        </View>
                        <View style={styles.chNav}>
                            <TouchableOpacity onPress={() => goChapter(book, ch - 1)} disabled={ch <= 1}
                                style={[styles.chNavBtn, lifted, ch <= 1 && { opacity: 0.3 }]}
                                accessibilityRole="button"
                                accessibilityLabel="上一章"
                            >
                                <AppIcon name="chevron-left" color={ACC} size={16} />
                                <Text style={[styles.chNavText, { color: ACC }]}>上一章</Text>
                            </TouchableOpacity>
                            <TouchableOpacity onPress={() => goChapter(book, ch + 1)} disabled={ch >= book.chapters}
                                style={[styles.chNavBtn, lifted, ch >= book.chapters && { opacity: 0.3 }]}
                                accessibilityRole="button"
                                accessibilityLabel="下一章"
                            >
                                <Text style={[styles.chNavText, { color: ACC }]}>下一章</Text>
                                <AppIcon name="chevron-right" color={ACC} size={15} />
                            </TouchableOpacity>
                        </View>
                        <View style={{ height: 20 }} />
                    </ScrollView>
                </FadeUp>
            </SafeAreaView>
        </View>
    );
}

const createStyles = (t: ThemeColors) => StyleSheet.create({
    gradient: { flex: 1 },
    safe: { flex: 1 },
    pageTitle: {
        fontSize: 25, fontWeight: '600', color: t.TEXT, paddingHorizontal: 24, paddingTop: 26, paddingBottom: 24,
    },
    subHeader: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 10, paddingBottom: 12 },
    subTitle: {
        flex: 1, fontSize: 20, fontWeight: '600', color: t.TEXT, textAlign: 'center',
    },
    backBtn: { width: 44, height: 44, justifyContent: 'center' },
    searchWrap: {
        flexDirection: 'row', alignItems: 'center', gap: 10,
        backgroundColor: t.CARD, marginHorizontal: 20,
        paddingHorizontal: 16, paddingVertical: 12, borderRadius: 16, marginBottom: 10,
    },
    searchInput: { flex: 1, fontSize: 16, color: t.TEXT },
    clearBtn: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center' },
    segRow: {
        flexDirection: 'row', marginHorizontal: 20, marginBottom: 12,
        backgroundColor: t.ACCL, borderRadius: 12, padding: 3,
    },
    segBtn: { flex: 1, minHeight: 44, justifyContent: 'center', paddingVertical: 8, borderRadius: 9, alignItems: 'center' },
    segActive: { backgroundColor: t.CARD },
    segText: { fontSize: 13, fontWeight: '600', color: t.MUTED },
    segTextActive: { color: t.TEXT, fontWeight: '600' },
    list: { flex: 1 },
    listContent: { paddingHorizontal: 24, gap: 0, paddingBottom: 28 },
    bookRow: { backgroundColor: 'transparent', borderBottomWidth: 1, borderBottomColor: t.BORDER, paddingHorizontal: 0, paddingVertical: 17, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    bookLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    abbrBadge: { backgroundColor: t.ACCL, width: 40, height: 38, borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
    abbrText: { fontSize: 11, fontWeight: '600', color: t.ACC },
    bookName: { fontSize: 16, fontWeight: '500', color: t.TEXT },
    bookRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    chCount: { fontSize: 12, fontWeight: '600', color: t.MUTED },
    emptyState: { alignItems: 'center', paddingHorizontal: 32, paddingVertical: 56, gap: 8 },
    emptyIcon: { width: 60, height: 60, borderRadius: 12, backgroundColor: t.ACCL, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
    emptyTitle: { fontSize: 17, fontWeight: '600', color: t.TEXT },
    emptyText: { fontSize: 13, lineHeight: 20, color: t.MUTED, textAlign: 'center' },
    chGrid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 20, paddingTop: 4, paddingBottom: 104, gap: 8, justifyContent: 'center' },
    chCell: { backgroundColor: t.CARD, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    chNum: { fontSize: 15, fontWeight: '700', color: t.TEXT },
    textContent: { width: '100%', maxWidth: READING_MAX_WIDTH, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 4, paddingBottom: 104, gap: 16 },
    textCard: { paddingVertical: 24, paddingHorizontal: 4, gap: 18 },
    textRef: { fontSize: 11, fontWeight: '700', letterSpacing: 2, textTransform: 'uppercase', color: t.MUTED },
    textDivider: { height: 1, backgroundColor: t.BORDER },
    loadingState: { alignItems: 'center', justifyContent: 'center', paddingVertical: 48, gap: 12 },
    loadingText: { fontSize: 13, fontWeight: '600' },
    textBody: {
        fontSize: 18,
        lineHeight: 34,
        color: t.TEXT, fontWeight: '400', letterSpacing: 0.2,

    },
    versesWrap: { gap: 16, marginTop: 4 },
    verseRow: {},
    verseHighlight: {
        fontSize: Platform.OS === 'ios' ? 15 : 13,
        fontWeight: '600',
        color: t.ACC,
        letterSpacing: 1,
    },
    chNav: { flexDirection: 'row', justifyContent: 'space-between' },
    chNavBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: t.CARD, paddingHorizontal: 18, paddingVertical: 12, borderRadius: 12 },
    chNavText: { fontSize: 13, fontWeight: '700' },
});
