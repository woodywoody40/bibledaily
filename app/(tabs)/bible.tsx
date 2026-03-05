import { useState, useRef, useEffect, useMemo } from 'react';
import {
    View, Text, StyleSheet, ScrollView,
    TouchableOpacity, TextInput, FlatList,
    Animated, Dimensions, Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { OT_BOOKS, NT_BOOKS, type BibleBook } from '../../src/constants/bibleBooks';
import { getChapterVerses, type Verse } from '../../src/utils/bibleApi';
import { useTheme, type ThemeColors } from '../../src/store/useThemeStore';

const { width: W } = Dimensions.get('window');

function getLiftedStyle(SHD: string) {
    return {
        shadowColor: SHD, shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.20, shadowRadius: 36, elevation: 12,
        borderTopWidth: 0.8, borderTopColor: 'rgba(255,255,255,0.05)',
        borderLeftWidth: 0.5, borderLeftColor: 'rgba(255,255,255,0.05)',
        borderRightWidth: 0, borderBottomWidth: 0,
    } as const;
}

// ── Icons ─────────────────────────────────────────────────────────────────────
function SearchIcon({ color = '#9A7A90', size = 18 }: { color?: string; size?: number }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M11 19A8 8 0 1 0 11 3a8 8 0 0 0 0 16zM21 21l-4.35-4.35"
                stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
    );
}
function ChevR({ color = '#9A7A90', size = 14 }: { color?: string; size?: number }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M9 18l6-6-6-6" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
    );
}
function ChevL({ color = '#1A0A14', size = 20 }: { color?: string; size?: number }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M15 18l-6-6 6-6" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
    );
}

// ── FadeUp ────────────────────────────────────────────────────────────────────
function FadeUp({ children, delay = 0, fillFlex = false }: { children: React.ReactNode; delay?: number; fillFlex?: boolean }) {
    const anim = useRef(new Animated.Value(0)).current;
    useEffect(() => {
        Animated.spring(anim, { toValue: 1, delay, friction: 8, tension: 50, useNativeDriver: true }).start();
    }, []);
    return (
        <Animated.View style={[
            { opacity: anim, transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }] },
            fillFlex && { flex: 1 },
        ]}>
            {children}
        </Animated.View>
    );
}

type Screen = { type: 'books' } | { type: 'chapters'; book: BibleBook } | { type: 'text'; book: BibleBook; ch: number };

export default function BibleScreen() {
    const theme = useTheme();
    const { GRAD, GRAD_LOC, GRAD_START, GRAD_END, ACC, TEXT, MUTED, SHD } = theme;
    const styles = useMemo(() => createStyles(theme), [theme]);
    const lifted = useMemo(() => getLiftedStyle(SHD), [SHD]);

    const [screen, setScreen] = useState<Screen>({ type: 'books' });
    const [testament, setTestament] = useState<'OT' | 'NT'>('OT');
    const [query, setQuery] = useState('');
    const [verses, setVerses] = useState<Verse[]>([]);
    const [loading, setLoading] = useState(false);

    const books = testament === 'OT' ? OT_BOOKS : NT_BOOKS;
    const filtered = query.trim()
        ? [...OT_BOOKS, ...NT_BOOKS].filter(b => b.name.includes(query.trim()))
        : books;

    function goBook(book: BibleBook) { setScreen({ type: 'chapters', book }); }

    function goChapter(book: BibleBook, ch: number) {
        setScreen({ type: 'text', book, ch });
        setLoading(true);
        setVerses([]);
        setTimeout(() => {
            try { setVerses(getChapterVerses(book.name, ch)); }
            catch { setVerses([{ verseNum: '1', text: `暫無資料。` }]); }
            setLoading(false);
        }, 60);
    }

    function back() {
        if (screen.type === 'text') setScreen({ type: 'chapters', book: screen.book });
        else setScreen({ type: 'books' });
    }

    // ── Book list ──────────────────────────────────────────────────────────────
    if (screen.type === 'books') return (
        <LinearGradient colors={[...GRAD] as [string, string, ...string[]]} locations={GRAD_LOC} start={GRAD_START} end={GRAD_END} style={styles.gradient}>
            <SafeAreaView style={styles.safe}>
                <Text style={styles.pageTitle}>查經</Text>
                <FadeUp delay={0}>
                    <View style={[styles.searchWrap, lifted]}>
                        <SearchIcon color={MUTED} />
                        <TextInput value={query} onChangeText={setQuery}
                            placeholder="搜尋書卷名稱…" placeholderTextColor={MUTED}
                            style={styles.searchInput} />
                        {query.length > 0 && (
                            <TouchableOpacity onPress={() => setQuery('')}>
                                <Text style={styles.clearBtn}>✕</Text>
                            </TouchableOpacity>
                        )}
                    </View>
                </FadeUp>
                {!query && (
                    <View style={styles.segRow}>
                        {(['OT', 'NT'] as const).map(t => (
                            <TouchableOpacity key={t} onPress={() => setTestament(t)}
                                style={[styles.segBtn, testament === t && styles.segActive]}>
                                <Text style={[styles.segText, testament === t && styles.segTextActive]}>
                                    {t === 'OT' ? '舊約' : '新約'}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                )}
                <FlatList data={filtered} keyExtractor={b => b.abbr}
                    contentContainerStyle={styles.listContent}
                    showsVerticalScrollIndicator={false}
                    renderItem={({ item }) => (
                        <TouchableOpacity onPress={() => goBook(item)} activeOpacity={0.75}
                            style={[styles.bookRow, lifted]}>
                            <View style={styles.bookLeft}>
                                <View style={styles.abbrBadge}>
                                    <Text style={styles.abbrText}>{item.abbr}</Text>
                                </View>
                                <Text style={styles.bookName}>{item.name}</Text>
                            </View>
                            <View style={styles.bookRight}>
                                <Text style={styles.chCount}>{item.chapters} 章</Text>
                                <ChevR color={MUTED} />
                            </View>
                        </TouchableOpacity>
                    )}
                />
            </SafeAreaView>
        </LinearGradient>
    );

    // ── Chapter grid ───────────────────────────────────────────────────────────
    if (screen.type === 'chapters') {
        const { book } = screen;
        const COLS = 5;
        const cellW = Math.floor((W - 40 - 32 - 8 * (COLS - 1)) / COLS);
        return (
            <LinearGradient colors={[...GRAD] as [string, string, ...string[]]} locations={GRAD_LOC} start={GRAD_START} end={GRAD_END} style={styles.gradient}>
                <SafeAreaView style={styles.safe}>
                    <View style={styles.subHeader}>
                        <TouchableOpacity onPress={back} style={styles.backBtn}><ChevL color="#fff" /></TouchableOpacity>
                        <Text style={styles.subTitle}>{book.name}</Text>
                        <View style={{ width: 44 }} />
                    </View>
                    <FadeUp delay={0} fillFlex>
                        <ScrollView contentContainerStyle={styles.chGrid} showsVerticalScrollIndicator={false}>
                            {Array.from({ length: book.chapters }, (_, i) => i + 1).map(ch => (
                                <TouchableOpacity key={ch} onPress={() => goChapter(book, ch)} activeOpacity={0.75}
                                    style={[styles.chCell, { width: cellW, height: cellW }, lifted]}>
                                    <Text style={styles.chNum}>{ch}</Text>
                                </TouchableOpacity>
                            ))}
                            <View style={{ height: 40 }} />
                        </ScrollView>
                    </FadeUp>
                </SafeAreaView>
            </LinearGradient>
        );
    }

    // ── Text view ──────────────────────────────────────────────────────────────
    const { book, ch } = screen;
    return (
        <LinearGradient colors={GRAD} locations={GRAD_LOC} start={GRAD_START} end={GRAD_END} style={styles.gradient}>
            <SafeAreaView style={styles.safe}>
                <View style={styles.subHeader}>
                    <TouchableOpacity onPress={back} style={styles.backBtn}><ChevL color="#fff" /></TouchableOpacity>
                    <Text style={styles.subTitle}>{book.name} {ch} 章</Text>
                    <View style={{ width: 44 }} />
                </View>
                <FadeUp delay={0} fillFlex>
                    <ScrollView contentContainerStyle={styles.textContent} showsVerticalScrollIndicator={false}>
                        <View style={[styles.textCard, lifted]}>
                            <Text style={styles.textRef}>{book.name} 第 {ch} 章</Text>
                            <View style={styles.textDivider} />
                            {loading ? (
                                <Text style={[styles.textBody, { color: MUTED }]}>載入中…</Text>
                            ) : (
                                <View style={styles.versesWrap}>
                                    {verses.map((v, vi) => (
                                        <View key={vi} style={styles.verseRow}>
                                            <Text style={styles.textBody}>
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
                                style={[styles.chNavBtn, lifted, ch <= 1 && { opacity: 0.3 }]}>
                                <ChevL color={ACC} size={16} />
                                <Text style={[styles.chNavText, { color: ACC }]}>上一章</Text>
                            </TouchableOpacity>
                            <TouchableOpacity onPress={() => goChapter(book, ch + 1)} disabled={ch >= book.chapters}
                                style={[styles.chNavBtn, lifted, ch >= book.chapters && { opacity: 0.3 }]}>
                                <Text style={[styles.chNavText, { color: ACC }]}>下一章</Text>
                                <ChevR color={ACC} size={14} />
                            </TouchableOpacity>
                        </View>
                        <View style={{ height: 20 }} />
                    </ScrollView>
                </FadeUp>
            </SafeAreaView>
        </LinearGradient>
    );
}

const createStyles = (t: ThemeColors) => StyleSheet.create({
    gradient: { flex: 1 },
    safe: { flex: 1 },
    pageTitle: {
        fontSize: 22, fontWeight: '800', color: '#fff', textAlign: 'center', paddingVertical: 12,
        textShadowColor: 'rgba(0,0,0,0.12)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 4
    },
    subHeader: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 10, paddingBottom: 12 },
    subTitle: {
        flex: 1, fontSize: 20, fontWeight: '800', color: '#fff', textAlign: 'center',
        textShadowColor: 'rgba(0,0,0,0.12)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 4
    },
    backBtn: { width: 44, height: 44, justifyContent: 'center' },
    searchWrap: {
        flexDirection: 'row', alignItems: 'center', gap: 10,
        backgroundColor: t.CARD, marginHorizontal: 20,
        paddingHorizontal: 16, paddingVertical: 12, borderRadius: 16, marginBottom: 10,
    },
    searchInput: { flex: 1, fontSize: 15, color: t.TEXT },
    clearBtn: { fontSize: 14, color: t.MUTED, paddingHorizontal: 4 },
    segRow: {
        flexDirection: 'row', marginHorizontal: 20, marginBottom: 12,
        backgroundColor: 'rgba(255,255,255,0.25)', borderRadius: 12, padding: 3,
    },
    segBtn: { flex: 1, paddingVertical: 8, borderRadius: 9, alignItems: 'center' },
    segActive: { backgroundColor: t.CARD },
    segText: { fontSize: 13, fontWeight: '600', color: 'rgba(255,255,255,0.8)' },
    segTextActive: { color: t.TEXT, fontWeight: '800' },
    listContent: { paddingHorizontal: 20, gap: 8, paddingBottom: 24 },
    bookRow: { backgroundColor: t.CARD, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    bookLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    abbrBadge: { backgroundColor: t.ACCL, width: 44, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
    abbrText: { fontSize: 11, fontWeight: '800', color: t.ACC },
    bookName: { fontSize: 15, fontWeight: '700', color: t.TEXT },
    bookRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    chCount: { fontSize: 12, fontWeight: '600', color: t.MUTED },
    chGrid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 20, paddingTop: 4, gap: 8, justifyContent: 'center' },
    chCell: { backgroundColor: t.CARD, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    chNum: { fontSize: 15, fontWeight: '700', color: t.TEXT },
    textContent: { paddingHorizontal: 20, paddingTop: 4, gap: 16 },
    textCard: { backgroundColor: t.CARD, borderRadius: 22, padding: 26, gap: 14 },
    textRef: { fontSize: 11, fontWeight: '700', letterSpacing: 2, textTransform: 'uppercase', color: t.MUTED },
    textDivider: { height: 1, backgroundColor: 'rgba(0,0,0,0.06)' },
    textBody: {
        fontSize: Platform.OS === 'ios' ? 17 : 15,
        lineHeight: Platform.OS === 'ios' ? 32 : 28,
        color: t.TEXT, fontWeight: '400', letterSpacing: 0.2,
        ...(Platform.OS === 'ios' ? { fontFamily: 'Georgia' } : {}),
    },
    versesWrap: { gap: 16, marginTop: 4 },
    verseRow: {},
    verseHighlight: {
        fontSize: Platform.OS === 'ios' ? 15 : 13,
        fontWeight: '800',
        color: t.ACC,
        letterSpacing: 1,
    },
    chNav: { flexDirection: 'row', justifyContent: 'space-between' },
    chNavBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: t.CARD, paddingHorizontal: 18, paddingVertical: 12, borderRadius: 12 },
    chNavText: { fontSize: 13, fontWeight: '700' },
});
