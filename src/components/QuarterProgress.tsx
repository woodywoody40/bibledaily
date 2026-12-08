import { Text } from './ReadableText';
import React, { useEffect, useState, useCallback } from 'react';
import { View, StyleSheet } from 'react-native';
import { useTheme } from '../store/useThemeStore';
import { useAuthStore } from '../services/auth';
import { fetchQuarters, checkQuarters, fetchQuarterRecords, type QuarterInfo, type QuarterRecord } from '../services/api';
import AppIcon from './AppIcon';

type QuarterProgressProps = {
    onQuarterCompleted?: (labels: string[]) => void;
};

export default function QuarterProgress({ onQuarterCompleted }: QuarterProgressProps) {
    const colors = useTheme();
    const user = useAuthStore(s => s.user);

    const [quarters, setQuarters] = useState<QuarterInfo[]>([]);
    const [records, setRecords] = useState<QuarterRecord[]>([]);
    const [loading, setLoading] = useState(true);

    const loadData = useCallback(async () => {
        if (!user) { setLoading(false); return; }
        try {
            const [qRes, rRes] = await Promise.all([
                fetchQuarters(),
                fetchQuarterRecords(),
            ]);
            setQuarters(qRes.quarters);
            setRecords(rRes.records);
        } catch (e) {
            console.log('Failed to load quarter data:', e);
        } finally {
            setLoading(false);
        }
    }, [user]);

    useEffect(() => { loadData(); }, [loadData]);

    const triggerCheck = useCallback(async () => {
        if (!user) return;
        try {
            const result = await checkQuarters();
            if (result.newlyCompleted.length > 0) {
                onQuarterCompleted?.(result.newlyCompleted.map(q => q.label));
                loadData();
            }
        } catch (e) {
            console.log('Quarter check failed:', e);
        }
    }, [user, onQuarterCompleted, loadData]);

    useEffect(() => { triggerCheck(); }, [triggerCheck]);

    if (!user || loading) return null;
    if (!quarters.length) return null;
    // Map theme colors to local friendly names
    const t = {
        text: colors.TEXT,
        sub: colors.SUB,
        muted: colors.MUTED,
        card: colors.CARD,
        border: colors.BORDER,
    };

    return (
        <View style={styles.container}>
            <View style={styles.sectionHeading}>
                <View style={[styles.headingIcon, { backgroundColor: colors.ACCL }]}>
                    <AppIcon name="medal" size={18} color={colors.ACC} />
                </View>
                <View style={{ flex: 1 }}>
                    <Text style={[styles.sectionTitle, { color: t.text }]}>季度里程碑</Text>
                    <Text style={[styles.sectionSub, { color: t.muted }]}>把一年拆成四段，讓進度更有感</Text>
                </View>
            </View>
            <View style={styles.grid}>
                {quarters.filter(q => !q.is_custom).map((q) => {
                    const isDone = q.status === 'done';
                    const isSettled = q.status === 'settled';
                    return (
                        <View key={q.quarter} style={[styles.card, {
                            backgroundColor: t.card,
                            borderColor: isDone ? colors.ACC : isSettled ? t.muted : t.border,
                            borderWidth: isDone ? 2 : 1,
                        }]}>
                            {/* Status badge */}
                            <View style={styles.statusRow}>
                                <Text style={[styles.cardLabel, { color: t.text }]}>{q.label}</Text>
                                {isDone && <AppIcon name="crown" size={18} color={colors.ACC} />}
                                {isSettled && <View style={[styles.settledBadge, { backgroundColor: colors.BORDER }]}>
                                    <Text style={[styles.settledText, { color: colors.MUTED }]}>結算</Text>
                                </View>}
                            </View>

                            <Text style={[styles.cardSub, { color: t.muted }]}>
                                第 {q.start_day}–{q.end_day} 天
                            </Text>

                            {/* Progress bar */}
                            <View style={[styles.progressBg, { backgroundColor: t.border }]}>
                                <View style={[styles.progressFill, {
                                    width: `${q.pct}%`,
                                    backgroundColor: isDone ? colors.ACC : isSettled ? t.muted : colors.ACC,
                                }]} />
                            </View>

                            <View style={styles.statRow}>
                                <Text style={[styles.pctText, {
                                    color: isDone ? colors.ACC : isSettled ? t.muted : t.sub,
                                    fontWeight: isDone ? '700' : '500',
                                }]}>
                                    {q.completedCount}/{q.totalDays} 天
                                </Text>
                                {isDone ? (
                                    <View style={styles.checkWrap}>
                                        <AppIcon name="check" size={16} color={colors.ACC} strokeWidth={2.5} />
                                        <Text style={[styles.doneText, { color: colors.SUB }]}>全部完成</Text>
                                    </View>
                                ) : isSettled ? (
                                    <Text style={[styles.pctText, { color: t.muted }]}>已結算</Text>
                                ) : (
                                    <Text style={[styles.pctText, { color: t.sub }]}>{q.pct}%</Text>
                                )}
                            </View>
                        </View>
                    );
                })}
            </View>

            {/* Completion records */}
            {records.length > 0 && (
                <View style={styles.recordsSection}>
                    <View style={styles.recordsHeading}>
                        <AppIcon name="trophy" size={18} color={colors.ACC} />
                        <Text style={[styles.recordsTitle, { color: t.text }]}>結算紀錄</Text>
                    </View>
                    {records.map(r => (
                        <View key={r.id} style={[styles.recordRow, { borderColor: t.border }]}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                {r.fully_completed === 1 && <AppIcon name="crown" size={16} color={colors.ACC} />}
                                <Text style={[styles.recordLabel, {
                                    color: r.fully_completed === 1 ? colors.ACC : t.text,
                                }]}>{r.label}</Text>
                                {r.fully_completed === 1
                                    ? <Text style={{ fontSize: 11, color: colors.ACC }}>全部完成</Text>
                                    : <Text style={{ fontSize: 11, color: t.muted }}>已結算</Text>
                                }
                            </View>
                            <Text style={[styles.recordDate, { color: t.muted }]}>
                                {new Date(r.completed_at * 1000).toLocaleDateString('zh-TW')}
                            </Text>
                        </View>
                    ))}
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { paddingTop: 2, marginBottom: 20 },
    sectionHeading: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 },
    headingIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    sectionTitle: { fontSize: 17, fontWeight: '600' },
    sectionSub: { fontSize: 12, marginTop: 2 },
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    card: {
        width: '48%', minHeight: 126, borderRadius: 16,
        padding: 14, marginBottom: 4,
    },
    statusRow: {
        flexDirection: 'row', justifyContent: 'space-between',
        alignItems: 'center', marginBottom: 2,
    },
    cardLabel: { fontSize: 16, fontWeight: '700' },
    cardSub: { fontSize: 12, marginBottom: 8 },
    progressBg: { height: 6, borderRadius: 3, overflow: 'hidden', marginBottom: 8 },
    progressFill: { height: '100%', borderRadius: 3 },
    statRow: {
        flexDirection: 'row', justifyContent: 'space-between',
        alignItems: 'center',
    },
    pctText: { fontSize: 12 },
    doneText: { fontSize: 12, fontWeight: '700', color: '#56644F' },
    checkWrap: { flexDirection: 'row', alignItems: 'center', gap: 2 },
    settledBadge: {
        borderRadius: 6,
        paddingHorizontal: 6, paddingVertical: 2,
    },
    settledText: { fontSize: 11, fontWeight: '600' },
    recordsSection: { marginTop: 20 },
    recordsHeading: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
    recordsTitle: { fontSize: 16, fontWeight: '700' },
    recordRow: {
        flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
        paddingVertical: 10, borderBottomWidth: 1,
    },
    recordLabel: { fontSize: 14, fontWeight: '600' },
    recordDate: { fontSize: 13 },
});
