import { useEffect, useMemo, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Animated,
    Easing,
    Image,
    ScrollView,
    type ImageSourcePropType,
    Platform,
    StyleSheet,
    Text,
    TouchableOpacity,
    useWindowDimensions,
    View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import * as Sharing from 'expo-sharing';
import ViewShot, { type ViewShotRef } from 'react-native-view-shot';
import { useTheme, type ThemeColors } from '../store/useThemeStore';
import { getScriptureCardChoices, type ScriptureCardChoice } from '../utils/scriptureCards';
import { alertDialog } from '../utils/dialog';
import AppIcon from './AppIcon';
import BrandMark from './BrandMark';
import { useReducedMotion } from '../utils/motion';
import EditorialImage from './EditorialImage';
import { EDITORIAL } from '../constants/editorial';

type CoverTheme = {
    name: string;
    source: ImageSourcePropType;
    background: string;
    card: string;
    text: string;
    muted: string;
};

const PAPER_CARD = { background: '#F0F0E9', card: '#FBFBF6', text: '#30352F', muted: '#6B7267' };
const COVER_LIBRARY: readonly CoverTheme[] = [
    { ...PAPER_CARD, name: '晨光', source: EDITORIAL.morning },
    { ...PAPER_CARD, name: '靜水', source: EDITORIAL.water },
    { ...PAPER_CARD, name: '橄欖', source: EDITORIAL.olive },
    { ...PAPER_CARD, name: '夜讀', source: EDITORIAL.night },
    { ...PAPER_CARD, name: '共讀', source: EDITORIAL.shared },
];

function getCoverForDay(day: number, choiceIndex: number, theme: ThemeColors): CoverTheme {
    const cover = COVER_LIBRARY[(day * 3 + choiceIndex * 2) % COVER_LIBRARY.length];
    return { ...cover, background: theme.CANVAS, card: theme.CARD, text: theme.TEXT, muted: theme.MUTED };
}

const FALLBACK_CHOICES: ScriptureCardChoice[] = [
    { id: 'fallback-1', text: '你的話是我腳前的燈，是我路上的光。', reference: '詩篇 119:105' },
    { id: 'fallback-2', text: '你要專心仰賴耶和華，不可倚靠自己的聰明。', reference: '箴言 3:5' },
    { id: 'fallback-3', text: '我們愛，因為神先愛我們。', reference: '約翰一書 4:19' },
];

function DrawChoice({
    index,
    theme,
    drawingIndex,
    ready,
    cover,
    onSelect,
}: {
    index: number;
    theme: ThemeColors;
    drawingIndex: number | null;
    ready: boolean;
    cover: CoverTheme;
    onSelect: (index: number) => void;
}) {
    const reducedMotion = useReducedMotion();
    const entrance = useRef(new Animated.Value(0)).current;
    const selection = useRef(new Animated.Value(0)).current;
    const stackOffset = (1 - index) * 118;

    useEffect(() => {
        if (reducedMotion) { entrance.setValue(1); return; }
        entrance.setValue(0);
        Animated.sequence([
            Animated.delay(120 + index * 90),
            Animated.spring(entrance, {
                toValue: 1,
                friction: 8,
                tension: 72,
                useNativeDriver: true,
            }),
        ]).start();
    }, [entrance, index, reducedMotion]);

    useEffect(() => {
        Animated.timing(selection, {
            toValue: drawingIndex === null ? 0 : drawingIndex === index ? 1 : -1,
            duration: reducedMotion ? 0 : drawingIndex === null ? 180 : 250,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
        }).start();
    }, [drawingIndex, index, selection, reducedMotion]);

    const translateY = Animated.add(
        entrance.interpolate({ inputRange: [0, 1], outputRange: [stackOffset, 0] }),
        selection.interpolate({ inputRange: [-1, 0, 1], outputRange: [index === 0 ? -24 : 24, 0, -8] }),
    );
    const translateX = selection.interpolate({
        inputRange: [-1, 0, 1],
        outputRange: [index === 1 ? 42 : index === 0 ? -38 : 38, 0, 0],
    });
    const rotate = entrance.interpolate({
        inputRange: [0, 1],
        outputRange: [`${(index - 1) * 3}deg`, '0deg'],
    });
    const rotateY = selection.interpolate({ inputRange: [-1, 0, 1], outputRange: ['0deg', '0deg', '10deg'] });
    const scale = Animated.multiply(
        entrance.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }),
        selection.interpolate({ inputRange: [-1, 0, 1], outputRange: [0.94, 1, 1.035] }),
    );
    const opacity = Animated.multiply(
        entrance,
        selection.interpolate({ inputRange: [-1, 0, 1], outputRange: [0, 1, 1] }),
    );
    const isDrawing = drawingIndex === index;

    return (
        <Animated.View style={{ opacity, transform: [{ translateX }, { translateY }, { rotate }, { rotateY }, { scale }] }}>
            <TouchableOpacity
                onPress={() => onSelect(index)}
                disabled={!ready || drawingIndex !== null}
                activeOpacity={0.9}
                style={[
                    styles.choice,
                    {
                        backgroundColor: theme.CARD,
                        borderColor: theme.BORDER,
                        shadowColor: theme.SHD,
                    },
                    isDrawing && { borderColor: theme.ACC, borderWidth: 1.5 },
                ]}
                accessibilityRole="button"
                accessibilityLabel={`抽取第 ${index + 1} 張經文卡`}
                accessibilityState={{ disabled: !ready || drawingIndex !== null }}
            >
                <EditorialImage source={cover.source} style={styles.choiceArt} resizeMode="cover" />
                <View style={styles.choiceMeta}>
                    <Text numberOfLines={1} style={[styles.choiceTitle, { color: theme.TEXT }]}>{isDrawing ? '正在翻開這句話…' : cover.name}</Text>
                    <View style={styles.choiceStatusRow}>
                        <Text style={[styles.choiceStatus, { color: theme.MUTED }]}>{isDrawing ? '請稍候' : '輕觸，收下一句話'}</Text>
                    </View>
                </View>
                <View style={[styles.choiceAction, { backgroundColor: theme.ACCL }]}>
                    {isDrawing
                        ? <ActivityIndicator size="small" color={theme.ACC} />
                        : <AppIcon name="book-open" size={19} color={theme.ACC} strokeWidth={2.1} />}
                </View>
            </TouchableOpacity>
        </Animated.View>
    );
}

function ShareCard({
    choice,
    cover,
    day,
    streak,
    canvasWidth,
    artError,
    onArtReady,
    onArtError,
}: {
    choice: ScriptureCardChoice;
    cover: CoverTheme;
    day: number;
    streak: number;
    canvasWidth: number;
    artError?: boolean;
    onArtReady?: () => void;
    onArtError?: () => void;
}) {
    const cardTheme = cover;
    const verseSize = (choice.text.length > 54 ? 15 : 17) * canvasWidth / 300;
    const cardWidth = Math.round(canvasWidth * 0.84);
    const artSize = cardWidth - 28;

    return (
        <View style={[shareStyles.exportCanvas, { backgroundColor: cardTheme.background }]}>
            <View style={[shareStyles.shareCard, { width: cardWidth, backgroundColor: cardTheme.card }]}>
                <EditorialImage
                    source={cardTheme.source}
                    style={[shareStyles.albumArt, { width: artSize, height: Math.round(artSize * 0.72) }, artError && shareStyles.albumArtHidden]}
                    resizeMode="cover"
                    onLoadEnd={onArtReady}
                    onError={onArtError}
                />

                <View style={shareStyles.cardCopy}>
                    <Text
                        style={[shareStyles.verse, { color: cardTheme.text, fontSize: verseSize, lineHeight: verseSize * 1.8 }]}
                    >
                        {choice.text}
                    </Text>
                    <Text style={[shareStyles.reference, { color: cardTheme.muted }]}>{choice.reference}</Text>
                </View>

                <View style={[shareStyles.brandRow, { borderTopColor: cardTheme.muted + '40' }]}>
                    <View style={shareStyles.brandLockup}>
                        <View style={shareStyles.brandMark}>
                            <BrandMark size={17} color={cardTheme.text} />
                        </View>
                        <Text style={[shareStyles.brandName, { color: cardTheme.text }]}>BibleDaily</Text>
                    </View>
                    <Text style={[shareStyles.dayLabel, { color: cardTheme.muted }]}>DAY {String(day).padStart(3, '0')}</Text>
                </View>
            </View>
        </View>
    );
}

interface Props {
    day: number;
    streak: number;
    onClose: () => void;
    onDone: () => void;
}

export default function ScriptureCardDraw({ day, streak, onClose, onDone }: Props) {
    const theme = useTheme();
    const reducedMotion = useReducedMotion();
    const { width, height } = useWindowDimensions();
    const previewWidth = Math.min(width - 116, height < 760 ? 222 : 252);
    const previewHeight = Math.round(previewWidth * 16 / 9);
    const [choices, setChoices] = useState<ScriptureCardChoice[]>(FALLBACK_CHOICES);
    const [choicesReady, setChoicesReady] = useState(false);
    useEffect(() => {
        let active = true;
        setChoicesReady(false);
        getScriptureCardChoices(day)
            .then(dailyChoices => {
                if (active && dailyChoices.length === 3) setChoices(dailyChoices);
            })
            .catch(() => { })
            .finally(() => { if (active) setChoicesReady(true); });
        return () => { active = false; };
    }, [day]);
    const [drawingIndex, setDrawingIndex] = useState<number | null>(null);
    const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
    const [deckReady, setDeckReady] = useState(false);
    const [deckCycle, setDeckCycle] = useState(0);
    const [sharing, setSharing] = useState(false);
    const [artReady, setArtReady] = useState(false);
    const [artError, setArtError] = useState(false);
    const [shareNotice, setShareNotice] = useState('');
    const reveal = useRef(new Animated.Value(0)).current;
    const revealTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const deckTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const shareRef = useRef<ViewShotRef>(null);

    useEffect(() => () => {
        if (revealTimer.current) clearTimeout(revealTimer.current);
        if (deckTimer.current) clearTimeout(deckTimer.current);
    }, []);

    useEffect(() => {
        setDeckReady(false);
        if (deckTimer.current) clearTimeout(deckTimer.current);
        if (!choicesReady) return;
        deckTimer.current = setTimeout(() => setDeckReady(true), reducedMotion ? 0 : 250);
        return () => {
            if (deckTimer.current) clearTimeout(deckTimer.current);
        };
    }, [day, deckCycle, reducedMotion, choicesReady]);

    useEffect(() => {
        setDrawingIndex(null);
        setSelectedIndex(null);
        setSharing(false);
        setArtReady(false);
        setArtError(false);
        setShareNotice('');
    }, [day]);

    useEffect(() => {
        if (selectedIndex === null) return;
        if (reducedMotion) { reveal.setValue(1); return; }
        reveal.setValue(0);
        Animated.spring(reveal, {
            toValue: 1,
            friction: 9,
            tension: 62,
            useNativeDriver: true,
        }).start();
    }, [reveal, selectedIndex, reducedMotion]);

    function selectCard(index: number) {
        if (!deckReady || drawingIndex !== null) return;
        setDrawingIndex(index);
        if (Platform.OS !== 'web') void Haptics.selectionAsync();
        revealTimer.current = setTimeout(() => {
            setArtReady(false);
            setSelectedIndex(index);
            setDrawingIndex(null);
            if (Platform.OS !== 'web') void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }, reducedMotion ? 0 : 260);
    }

    function resetDraw() {
        setSelectedIndex(null);
        setDrawingIndex(null);
        setDeckReady(false);
        setDeckCycle(cycle => cycle + 1);
        setArtReady(false);
        setShareNotice('');
    }

    async function shareToInstagram() {
        if (selectedIndex === null || !shareRef.current || sharing || !artReady) return;
        setSharing(true);
        try {
            if (Platform.OS === 'web') {
                const dataUrl = await shareRef.current.capture();
                const blob = await (await fetch(dataUrl)).blob();
                const fileName = `bibledaily-day-${day}.png`;
                const file = new File([blob], fileName, { type: 'image/png' });
                const nav = navigator as Navigator & {
                    canShare?: (data: ShareData) => boolean;
                };
                const shareData: ShareData = {
                    files: [file],
                    title: '每日讀經',
                    text: '今天的經文卡',
                };

                if (nav.share && (!nav.canShare || nav.canShare(shareData))) {
                    try {
                        await nav.share(shareData);
                        setShareNotice('已開啟分享選單');
                        return;
                    } catch (error) {
                        if ((error as { name?: string })?.name === 'AbortError') return;
                    }
                }

                const url = URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = url;
                link.download = fileName;
                document.body.appendChild(link);
                link.click();
                link.remove();
                setTimeout(() => URL.revokeObjectURL(url), 10_000);
                setShareNotice('經文卡已下載，可分享到限時動態');
                return;
            }

            const canShare = await Sharing.isAvailableAsync();
            if (!canShare) {
                alertDialog('無法開啟分享', '目前裝置不支援系統分享功能。');
                return;
            }

            const uri = await shareRef.current.capture();
            const fileUri = uri.startsWith('file://') ? uri : `file://${uri}`;
            await Sharing.shareAsync(fileUri, {
                mimeType: 'image/png',
                UTI: 'public.png',
                dialogTitle: '分享到 Instagram 限時動態',
            });
        } catch (error) {
            console.error('Failed to share scripture card:', error);
            alertDialog('分享失敗', '經文卡暫時無法產生，請稍後再試。');
        } finally {
            setSharing(false);
        }
    }

    if (selectedIndex === null) {
        return (
            <ScrollView style={[styles.screen, { backgroundColor: theme.BG }]} contentContainerStyle={{ flexGrow: 1, paddingBottom: 20 }} showsVerticalScrollIndicator={false}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={onClose} style={[styles.iconButton, { backgroundColor: theme.CARD }]} accessibilityRole="button" accessibilityLabel="關閉經文卡">
                        <AppIcon name="x" size={19} color={theme.SUB} />
                    </TouchableOpacity>
                    <Text style={[styles.headerLabel, { color: theme.MUTED }]}>今日經文卡</Text>
                    <View style={styles.iconButton} />
                </View>

                <View style={[styles.intro, height < 760 && styles.introCompact]}>
                    <Text style={[styles.title, { color: theme.TEXT }]}>今天想帶走哪一句？</Text>
                    <Text style={[styles.subtitle, { color: theme.SUB }]}>{deckReady ? '三張都已準備好，憑第一眼的直覺選一張' : '正在為你整理三句安慰與力量'}</Text>
                </View>

                <View style={styles.choiceList}>
                    {choices.map((choice, index) => (
                        <DrawChoice
                            key={`${choice.id}-${deckCycle}`}
                            index={index}
                            theme={theme}
                            drawingIndex={drawingIndex}
                            ready={deckReady}
                            cover={getCoverForDay(day, index, theme)}
                            onSelect={selectCard}
                        />
                    ))}
                </View>

                <View style={styles.drawFooter}>
                    <View style={[styles.drawHint, { backgroundColor: theme.ACCL }]}>
                        <AppIcon name="hands" size={17} color={theme.ACC} />
                        <Text style={[styles.drawHintText, { color: theme.SUB }]}>{deckReady ? '輕觸一張卡片來揭曉' : '卡片展開後就可以選擇'}</Text>
                    </View>
                    <View style={styles.stepRow}>
                        <View style={[styles.stepDot, { backgroundColor: theme.ACC }]} />
                        <Text style={[styles.stepText, { color: theme.ACC }]}>選卡</Text>
                        <View style={[styles.stepLine, { backgroundColor: theme.BORDER }]} />
                        <View style={[styles.stepDot, { backgroundColor: theme.BORDER }]} />
                        <Text style={[styles.stepText, { color: theme.MUTED }]}>閱讀</Text>
                        <View style={[styles.stepLine, { backgroundColor: theme.BORDER }]} />
                        <View style={[styles.stepDot, { backgroundColor: theme.BORDER }]} />
                        <Text style={[styles.stepText, { color: theme.MUTED }]}>分享</Text>
                    </View>
                </View>
            </ScrollView>
        );
    }

    const selectedChoice = choices[selectedIndex];
    const selectedCover = getCoverForDay(day, selectedIndex, theme);
    return (
        <ScrollView style={[styles.screen, { backgroundColor: theme.BG }]} contentContainerStyle={{ flexGrow: 1, paddingBottom: 20 }} showsVerticalScrollIndicator={false}>
            <View style={styles.header}>
                <TouchableOpacity onPress={resetDraw} style={[styles.reselectButton, { backgroundColor: theme.CARD }]} accessibilityRole="button" accessibilityLabel="重新選一張經文卡">
                    <AppIcon name="chevron-left" size={21} color={theme.SUB} />
                    <Text style={[styles.reselectText, { color: theme.SUB }]}>重選</Text>
                </TouchableOpacity>
                <Text style={[styles.headerLabel, { color: theme.MUTED }]}>今日選句</Text>
                <View style={styles.headerWideSlot}>
                    <TouchableOpacity onPress={onClose} style={[styles.iconButton, { backgroundColor: theme.CARD }]} accessibilityRole="button" accessibilityLabel="關閉經文卡">
                        <AppIcon name="x" size={19} color={theme.SUB} />
                    </TouchableOpacity>
                </View>
            </View>

            <Animated.View style={{
                flex: 1,
                opacity: reveal,
                transform: [
                    { translateY: reveal.interpolate({ inputRange: [0, 1], outputRange: [28, 0] }) },
                    { scale: reveal.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }) },
                ],
            }}>
                <View style={styles.revealCopy}>
                    <Text style={[styles.revealTitle, { color: theme.TEXT }]}>現在，慢慢讀一次</Text>
                    <Text style={[styles.revealSubtitle, { color: theme.MUTED }]}>{selectedCover.name} · 第 {day} 天</Text>
                </View>

                <View style={[styles.previewFrame, { width: previewWidth, height: previewHeight }]}>
                    <ViewShot
                        ref={shareRef}
                        options={{
                            fileName: `BibleDaily-Day-${day}`,
                            format: 'png',
                            quality: 1,
                            result: Platform.OS === 'web' ? 'data-uri' : 'tmpfile',
                            width: 1080,
                            height: 1920,
                        }}
                        style={styles.previewCanvas}
                    >
                        <ShareCard
                            choice={selectedChoice}
                            cover={selectedCover}
                            day={day}
                            streak={streak}
                            canvasWidth={previewWidth}
                            artError={artError}
                            onArtReady={() => setArtReady(true)}
                            onArtError={() => {
                                setArtReady(true);
                                setArtError(true);
                                setShareNotice('封面圖載入失敗，已改用純色文字卡分享。');
                            }}
                        />
                    </ViewShot>
                </View>

                <Text style={[styles.shareHint, { color: shareNotice ? theme.ACC : theme.MUTED }]}>
                    {shareNotice || '已排成 9:16 限動尺寸；分享前仍可返回重選'}
                </Text>

                <TouchableOpacity
                    onPress={shareToInstagram}
                    disabled={sharing || !artReady}
                    activeOpacity={0.86}
                    style={[
                        styles.instagramButton,
                        { backgroundColor: theme.ACC, shadowColor: theme.ACC },
                        (sharing || !artReady) && { opacity: 0.58 },
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel="分享到 Instagram 限時動態"
                >
                    {sharing || !artReady
                        ? <ActivityIndicator color={theme.ON_ACC} />
                        : <AppIcon name="share" size={19} color={theme.ON_ACC} strokeWidth={2.1} />}
                    <Text style={[styles.instagramButtonText, { color: theme.ON_ACC }]}>{sharing ? '正在產生經文卡…' : !artReady ? '正在準備圖片…' : artError ? '以純色文字卡分享' : '分享到 Instagram 限時動態'}</Text>
                </TouchableOpacity>

                <TouchableOpacity onPress={onDone} style={styles.doneButton} accessibilityRole="button" accessibilityLabel="完成並回到閱讀記錄">
                    <Text style={[styles.doneButtonText, { color: theme.MUTED }]}>先不分享，完成閱讀</Text>
                </TouchableOpacity>
            </Animated.View>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    screen: {
        width: '100%', maxWidth: 520, flex: 1,
        alignSelf: 'center', paddingHorizontal: 20,
        paddingTop: Platform.OS === 'ios' ? 10 : 18,
        paddingBottom: 18,
    },
    header: { height: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    headerLabel: { fontSize: 12, fontWeight: '600', letterSpacing: 1.6 },
    iconButton: { width: 42, height: 42, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
    headerWideSlot: { width: 72, alignItems: 'flex-end' },
    reselectButton: { width: 72, height: 42, borderRadius: 16, flexDirection: 'row', gap: 2, alignItems: 'center', justifyContent: 'center' },
    reselectText: { fontSize: 11, fontWeight: '600' },
    intro: { alignItems: 'center', marginTop: 34, marginBottom: 28 },
    introCompact: { marginTop: 18, marginBottom: 20 },
    title: { fontSize: 27, lineHeight: 34, fontWeight: '600', letterSpacing: -0.8, textAlign: 'center' },
    subtitle: { fontSize: 13, lineHeight: 20, marginTop: 8, textAlign: 'center', fontWeight: '500' },
    choiceList: { gap: 12 },
    choice: {
        minHeight: 106, borderRadius: 16, borderWidth: 1, padding: 11,
        flexDirection: 'row', alignItems: 'center',
        shadowOffset: { width: 0, height: 9 }, shadowOpacity: 0, shadowRadius: 18, elevation: 0,
    },
    choiceArt: { width: 76, height: 76, borderRadius: 12, backgroundColor: '#E5E0DC' },
    choiceMeta: { flex: 1, minWidth: 0, marginLeft: 13, marginRight: 10 },
    choiceTitle: { fontSize: 17, lineHeight: 26, fontWeight: '600', letterSpacing: -0.2 },
    choiceStatusRow: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 8 },
    choiceStatus: { fontSize: 11, fontWeight: '700' },
    choiceAction: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
    drawFooter: { alignItems: 'center', marginTop: 22 },
    drawHint: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', alignSelf: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 999 },
    drawHintText: { fontSize: 11, fontWeight: '700' },
    stepRow: { flexDirection: 'row', alignItems: 'center', marginTop: 13 },
    stepDot: { width: 6, height: 6, borderRadius: 3, marginRight: 5 },
    stepText: { fontSize: 11, fontWeight: '600', letterSpacing: 0.25 },
    stepLine: { width: 18, height: 1, marginHorizontal: 8 },
    revealCopy: { alignItems: 'center', marginTop: 2, marginBottom: 12 },
    revealTitle: { fontSize: 20, fontWeight: '600', letterSpacing: -0.45 },
    revealSubtitle: { fontSize: 11, fontWeight: '700', letterSpacing: 0.7, marginTop: 5 },
    previewFrame: { alignSelf: 'center', borderRadius: 34, backgroundColor: 'transparent' },
    previewCanvas: { width: '100%', height: '100%', backgroundColor: 'transparent' },
    shareHint: { fontSize: 11, lineHeight: 16, textAlign: 'center', marginTop: 10, fontWeight: '600' },
    instagramButton: {
        minHeight: 52, borderRadius: 12, marginTop: 10,
        flexDirection: 'row', gap: 9, alignItems: 'center', justifyContent: 'center',
        shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0, shadowRadius: 16, elevation: 0,
    },
    instagramButtonText: { color: '#fff', fontSize: 14, fontWeight: '600' },
    doneButton: { minHeight: 38, alignItems: 'center', justifyContent: 'center', marginTop: 3 },
    doneButtonText: { fontSize: 12, fontWeight: '600' },
});

const shareStyles = StyleSheet.create({
    exportCanvas: {
        width: '100%', height: '100%',
        alignItems: 'center', justifyContent: 'center',
    },
    shareCard: {
        padding: 14, borderRadius: 0,
        shadowColor: '#000000', shadowOffset: { width: 0, height: 14 },
        shadowOpacity: 0, shadowRadius: 24, elevation: 0,
    },
    albumArt: {
        borderRadius: 11,
        backgroundColor: '#252525',
    },
    albumArtHidden: {
        display: 'none',
    },
    cardCopy: { paddingHorizontal: 1, marginTop: 12 },
    verse: { fontWeight: '400', letterSpacing: 0.5 },
    reference: { fontSize: 10, lineHeight: 16, fontWeight: '400', marginTop: 12 },
    brandRow: {
        minHeight: 30, marginTop: 20, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#E1E4D9',
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    },
    brandLockup: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    brandMark: {
        width: 20, height: 20, borderRadius: 10,
        backgroundColor: 'transparent', alignItems: 'center', justifyContent: 'center',
    },
    brandName: { fontSize: 11, lineHeight: 13, fontWeight: '600', letterSpacing: -0.15 },
    dayLabel: { fontSize: 7, lineHeight: 10, fontWeight: '600', letterSpacing: 0.8 },
});
