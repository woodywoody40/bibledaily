import { Text } from './ReadableText';
import React, { useEffect, useState } from 'react';
import { Modal, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../store/useThemeStore';

export interface AppDateTimePickerProps {
    visible: boolean;
    value: Date;
    mode: 'time' | 'date';
    onChange: (date: Date) => void;
    onClose: () => void;
}

function toInputValue(date: Date, mode: 'time' | 'date'): string {
    if (Number.isNaN(date.getTime())) return '';
    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const dd = String(date.getDate()).padStart(2, '0');
    if (mode === 'date') return `${yyyy}-${mm}-${dd}`;
    return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

function parseValue(text: string, base: Date, mode: 'time' | 'date'): Date | null {
    if (!text) return null;
    if (mode === 'date') {
        const parsed = new Date(`${text}T00:00:00`);
        return Number.isNaN(parsed.getTime()) ? null : parsed;
    }
    const [hours, minutes] = text.split(':').map(Number);
    if (Number.isNaN(hours) || Number.isNaN(minutes)) return null;
    const parsed = new Date(base);
    parsed.setHours(hours, minutes, 0, 0);
    return parsed;
}

export default function AppDateTimePicker({
    visible,
    value,
    mode,
    onChange,
    onClose,
}: AppDateTimePickerProps) {
    const theme = useTheme();
    const [text, setText] = useState(toInputValue(value, mode));

    useEffect(() => {
        if (visible) setText(toInputValue(value, mode));
    }, [visible, value, mode]);

    if (!visible) return null;

    function confirm() {
        const parsed = parseValue(text, value, mode);
        if (parsed) onChange(parsed);
        onClose();
    }

    return (
        <Modal visible transparent animationType="fade" onRequestClose={onClose}>
            <View style={styles.backdrop}>
                <View style={[styles.sheet, { backgroundColor: theme.CARD, borderColor: theme.BORDER }]}>
                    <Text style={[styles.title, { color: theme.TEXT }]}>
                        {mode === 'time' ? '選擇提醒時間' : '選擇計劃開始日期'}
                    </Text>
                    <Text style={[styles.hint, { color: theme.MUTED }]}>
                        {mode === 'time' ? '每天在這個時間提醒你讀經' : '從這一天開始計算 365 天進度'}
                    </Text>

                    {React.createElement('input', {
                        type: mode,
                        value: text,
                        onChange: (event: React.ChangeEvent<HTMLInputElement>) => setText(event.target.value),
                        style: {
                            width: '100%',
                            boxSizing: 'border-box',
                            marginTop: 18,
                            padding: '14px 16px',
                            borderRadius: 14,
                            border: `1px solid ${theme.BORDER}`,
                            background: theme.BG,
                            color: theme.TEXT,
                            fontSize: 18,
                            fontWeight: 700,
                            fontFamily: 'inherit',
                            outline: 'none',
                            colorScheme: theme.SCHEME,
                        },
                    })}

                    <View style={styles.actions}>
                        <TouchableOpacity
                            onPress={onClose}
                            style={[styles.actionBtn, { backgroundColor: theme.BG }]}
                            activeOpacity={0.8}
                            accessibilityRole="button"
                            accessibilityLabel="取消"
                        >
                            <Text style={[styles.actionText, { color: theme.SUB }]}>取消</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            onPress={confirm}
                            style={[styles.actionBtn, { backgroundColor: theme.ACC }]}
                            activeOpacity={0.85}
                            accessibilityRole="button"
                            accessibilityLabel="確定"
                        >
                            <Text style={[styles.actionText, { color: theme.ON_ACC }]}>確定</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    backdrop: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.55)',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
    },
    sheet: {
        width: '100%',
        maxWidth: 360,
        borderRadius: 24,
        padding: 24,
        borderWidth: 1,
    },
    title: { fontSize: 18, fontWeight: '800' },
    hint: { fontSize: 12, fontWeight: '500', marginTop: 4 },
    actions: { flexDirection: 'row', gap: 10, marginTop: 20 },
    actionBtn: { flex: 1, borderRadius: 14, paddingVertical: 14, alignItems: 'center' },
    actionText: { fontSize: 15, fontWeight: '800' },
});
