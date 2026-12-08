import { Text } from '../src/components/ReadableText';
import { useEffect, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Modal, ScrollView } from 'react-native';
import { useTheme } from '../src/store/useThemeStore';
import { useBibleStore } from '../src/store/useBibleStore';
import { useReducedMotion } from '../src/utils/motion';
import AppIcon from '../src/components/AppIcon';
import ScriptureCardDraw from '../src/components/ScriptureCardDraw';

interface Props {
    visible: boolean;
    day: number;
    onClose: () => void;
    onGoHome: () => void;
}

export default function CompletionModal({ visible, day, onClose, onGoHome }: Props) {
    const theme = useTheme();
    const currentStreak = useBibleStore(s => s.currentStreak);
    const reducedMotion = useReducedMotion();
    const [stage, setStage] = useState<'complete' | 'draw'>('complete');
    useEffect(() => { if (visible) setStage('complete'); }, [visible]);

    return (
        <Modal visible={visible} transparent animationType={reducedMotion ? 'none' : 'fade'} onRequestClose={() => stage === 'draw' ? setStage('complete') : onClose()}>
            <View style={[styles.backdrop, stage === 'draw' && { padding: 0, backgroundColor: theme.BG }]}>
                {stage === 'draw' ? <ScriptureCardDraw day={day} streak={currentStreak} onClose={onClose} onDone={onGoHome} /> : (
                    <>
                        <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={onClose} accessibilityRole="button" accessibilityLabel="關閉完成提示" />
                        <View style={[styles.card, { backgroundColor: theme.BG }]} accessibilityViewIsModal>
                            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                                <View style={[styles.check, { backgroundColor: theme.ACCL }]}><AppIcon name="check" size={26} color={theme.ACC} strokeWidth={1.8} /></View>
                                <Text accessibilityRole="header" style={[styles.title, { color: theme.TEXT }]}>把話語，留在心裡。</Text>
                                <Text style={[styles.body, { color: theme.SUB }]}>第 {day} 天的閱讀完成了。{ '\n' }謝謝你，為今天留了這一點時間。</Text>
                                <View style={[styles.record, { borderColor: theme.BORDER }]}>
                                    <Text style={[styles.body, { color: theme.SUB }]}>{currentStreak > 0 ? `已連續閱讀 ${currentStreak} 天` : '又完成了一天的閱讀'}</Text>
                                    <AppIcon name="book-open" size={19} color={theme.MUTED} />
                                </View>
                                <TouchableOpacity onPress={() => setStage('draw')} activeOpacity={0.82} style={[styles.primary, { backgroundColor: theme.ACC }]} accessibilityRole="button" accessibilityLabel="抽取今日經文卡">
                                    <Text style={[styles.primaryText, { color: theme.ON_ACC }]}>帶走一張經文卡</Text><AppIcon name="arrow-right" color={theme.ON_ACC} size={17} />
                                </TouchableOpacity>
                                <TouchableOpacity onPress={onGoHome} style={styles.secondary} accessibilityRole="button" accessibilityLabel="回到閱讀記錄">
                                    <Text style={[styles.body, { color: theme.SUB }]}>完成，回到閱讀記錄</Text>
                                </TouchableOpacity>
                            </ScrollView>
                        </View>
                    </>
                )}
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(29,33,28,0.46)', padding: 24 },
    card: { width: '100%', maxWidth: 380, maxHeight: '90%', borderRadius: 16 },
    content: { padding: 28, alignItems: 'center' },
    check: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
    title: { fontSize: 23, lineHeight: 34, fontWeight: '600', textAlign: 'center' },
    body: { fontSize: 14, lineHeight: 25, textAlign: 'center' },
    record: { width: '100%', marginTop: 26, marginBottom: 26, paddingVertical: 16, borderTopWidth: 1, borderBottomWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    primary: { width: '100%', minHeight: 52, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, padding: 12 },
    primaryText: { fontSize: 15, fontWeight: '600', color: '#FFFFFF' },
    secondary: { minHeight: 48, justifyContent: 'center', marginTop: 8 },
});
