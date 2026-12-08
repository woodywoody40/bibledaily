import { useEffect, useState } from 'react';
import { TouchableOpacity, View } from 'react-native';
import { Text } from './ReadableText';
import { useRouter } from 'expo-router';
import { useTheme } from '../store/useThemeStore';
import { useBibleStore } from '../store/useBibleStore';
import { useListeningStore } from '../store/useListeningStore';
import { buildReadingCards } from '../utils/readingPlan';
import type { SpeechVerse } from '../utils/speechPlayback';
import { startListening } from '../services/listening.web';
import AppIcon from './AppIcon';

export default function ListenTodayButton() {
    const theme = useTheme(); const router = useRouter();
    const { currentDay, startDate } = useBibleStore();
    const saved = useListeningStore(s => s.positions[`${startDate}:${currentDay}`]);
    const finished = useListeningStore(s => s.finished[`${startDate}:${currentDay}`]);
    const [verses, setVerses] = useState<SpeechVerse[]>([]);
    const [error, setError] = useState(false);
    const [attempt, setAttempt] = useState(0);
    useEffect(() => {
        let active = true; setVerses([]); setError(false);
        buildReadingCards(currentDay).then(cards => { if (active) setVerses(cards.flatMap(card => card.verses.map(v => ({ ...v, book: card.book, chapter: card.chapter })))); }).catch(() => { if (active) setError(true); });
        return () => { active = false; };
    }, [currentDay, attempt]);
    return <View style={{ gap: 10 }}><TouchableOpacity accessibilityRole="button" accessibilityLabel={error ? '重新準備聽經' : saved && !finished ? '接續聽今天的經文' : '聽今天的經文'} disabled={!verses.length && !error} onPress={() => {
        if (error) { setAttempt(a => a + 1); return; }
        startListening(startDate, currentDay, verses);
        router.push({ pathname: '/(tabs)/read', params: { day: String(currentDay) } });
    }} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, minHeight: 56, borderRadius: 12, borderWidth: 1, borderColor: theme.ACC, padding: 14, opacity: !verses.length && !error ? .5 : 1 }}>
        <AppIcon name="volume" size={22} color={theme.TEXT} /><Text style={{ fontSize: 16, fontWeight: '600', color: theme.TEXT }}>{error ? '重新準備聽經' : !verses.length ? '正在準備聽經…' : saved && !finished ? '接續聽今天的經文' : '聽今天的經文'}</Text>
    </TouchableOpacity></View>;
}
