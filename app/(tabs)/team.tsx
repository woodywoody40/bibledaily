import { useState, useRef, useEffect } from 'react';
import {
    View, Text, StyleSheet, ScrollView, TouchableOpacity,
    TextInput, Alert, Dimensions, Platform, Animated,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Circle, Rect } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Clipboard from 'expo-clipboard';
import { useTeamStore, type TeamMember } from '../../src/store/useTeamStore';
import { useBibleStore } from '../../src/store/useBibleStore';
import { ACC, ACCL, CARD, TEXT, SUB, MUTED, SHD, GRAD, GRAD_LOC, GRAD_START, GRAD_END } from '../../src/constants/theme';

const { width: W } = Dimensions.get('window');

// ── Palette ───────────────────────────────────────────────────────────────────
const lifted = {
    shadowColor: SHD, shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.20, shadowRadius: 36, elevation: 12,
    borderTopWidth: 0.8, borderTopColor: 'rgba(255,255,255,0.95)',
    borderLeftWidth: 0.5, borderLeftColor: 'rgba(255,255,255,0.60)',
    borderRightWidth: 0, borderBottomWidth: 0,
};

// ── Avatar colors by index ────────────────────────────────────────────────────
const AVATAR_COLORS = ['#6366F1', '#EC4899', '#F59E0B', '#10B981', '#3B82F6', '#EF4444'];

// ── FadeUp ────────────────────────────────────────────────────────────────────
function FadeUp({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
    const anim = useRef(new Animated.Value(0)).current;
    useEffect(() => {
        Animated.spring(anim, { toValue: 1, delay, friction: 8, tension: 50, useNativeDriver: true }).start();
    }, []);
    return (
        <Animated.View style={{
            opacity: anim,
            transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }],
        }}>
            {children}
        </Animated.View>
    );
}

// ── Icons ─────────────────────────────────────────────────────────────────────
function UsersIcon({ color = MUTED, size = 24 }: { color?: string; size?: number }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
            <Circle cx="9" cy="7" r="4" stroke={color} strokeWidth={1.8} />
            <Path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
        </Svg>
    );
}
function CopyIcon({ size = 16 }: { size?: number }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Rect x="9" y="9" width="13" height="13" rx="2" stroke={ACC} strokeWidth={1.8} />
            <Path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" stroke={ACC} strokeWidth={1.8} strokeLinecap="round" />
        </Svg>
    );
}
function TrophyIcon({ size = 18, color = '#F59E0B' }: { size?: number; color?: string }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M12 15c-4.97 0-9-4.03-9-9V3h18v3c0 4.97-4.03 9-9 9zM8.21 15H15.8M12 15v4M8 21h8" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
            <Path d="M3 3H1v3a5 5 0 0 0 5 5M21 3h2v3a5 5 0 0 1-5 5" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
        </Svg>
    );
}

// ── Rank badge ────────────────────────────────────────────────────────────────
function RankBadge({ rank }: { rank: number }) {
    const colors = ['#F59E0B', '#94A3B8', '#CD7C2F'];
    if (rank <= 3) return (
        <View style={[styles.rankBadge, { backgroundColor: colors[rank - 1] + '22', borderColor: colors[rank - 1] }]}>
            <Text style={[styles.rankText, { color: colors[rank - 1] }]}>{rank}</Text>
        </View>
    );
    return (
        <View style={[styles.rankBadge, { backgroundColor: '#F1F5F9', borderColor: '#E2E8F0' }]}>
            <Text style={[styles.rankText, { color: MUTED }]}>{rank}</Text>
        </View>
    );
}

// ── Member Card ───────────────────────────────────────────────────────────────
function MemberCard({ member, rank, total }: { member: TeamMember; rank: number; total: number }) {
    const pct = (member.completedCount / 365) * 100;
    const color = AVATAR_COLORS[rank % AVATAR_COLORS.length];
    return (
        <View style={[styles.memberCard, lifted, member.isMe && { borderLeftWidth: 3, borderLeftColor: ACC }]}>
            <View style={styles.memberRow}>
                {/* Rank */}
                <RankBadge rank={rank} />
                {/* Avatar */}
                <View style={[styles.avatar, { backgroundColor: color + '22' }]}>
                    <Text style={[styles.avatarText, { color }]}>{member.name[0]}</Text>
                </View>
                {/* Info */}
                <View style={styles.memberInfo}>
                    <View style={styles.memberTitleRow}>
                        <Text style={[styles.memberName, member.isMe && { color: ACC }]}>
                            {member.name}{member.isMe ? ' (我)' : ''}
                        </Text>
                        <View style={styles.streakChip}>
                            <Text style={styles.streakChipText}>🔥 {member.streak}天</Text>
                        </View>
                    </View>
                    <Text style={styles.memberDay}>第 {member.currentDay} 天 ・ {pct.toFixed(1)}%</Text>
                    {/* Progress bar */}
                    <View style={styles.barTrack}>
                        <View style={[styles.barFill, { width: `${pct}%`, backgroundColor: member.isMe ? ACC : color }]} />
                    </View>
                </View>
            </View>
        </View>
    );
}
// ── Activity Item ─────────────────────────────────────────────────────────────
function ActivityCard({ activity }: { activity: any }) {
    const timeStr = new Date(activity.time * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    return (
        <View style={styles.activityCard}>
            <View style={styles.activityDot} />
            <Text style={styles.activityText}>
                <Text style={{ fontWeight: '800' }}>{activity.user}</Text> 剛讀完了第 <Text style={{ color: ACC, fontWeight: '800' }}>{activity.day}</Text> 天的進度
            </Text>
            <Text style={styles.activityTime}>{timeStr}</Text>
        </View>
    );
}

// ── Setup Flow ────────────────────────────────────────────────────────────────
type SetupMode = 'choose' | 'create' | 'join';

function SetupView() {
    const [mode, setMode] = useState<SetupMode>('choose');
    const [teamName, setTeamName] = useState('');
    const [code, setCode] = useState('');
    const { createTeam, joinTeam, loading, error } = useTeamStore();

    async function handleCreate() {
        if (!teamName.trim()) { Alert.alert('請填寫團隊名稱'); return; }
        await createTeam(teamName.trim());
    }

    async function handleJoin() {
        if (!code.trim()) { Alert.alert('請填寫邀請碼'); return; }
        await joinTeam(code.trim().toUpperCase());
    }

    if (mode === 'choose') return (
        <View style={styles.setupWrap}>
            <FadeUp delay={0}>
                <View style={styles.setupHero}>
                    <UsersIcon size={52} color={ACC} />
                    <Text style={styles.setupTitle}>一起讀經</Text>
                    <Text style={styles.setupSub}>邀請好友組成讀經小組{'\n'}互相激勵，一起在一年內讀完全本聖經</Text>
                </View>
            </FadeUp>
            <FadeUp delay={100}>
                <TouchableOpacity onPress={() => setMode('create')} style={styles.primaryBtn} activeOpacity={0.85}>
                    <Text style={styles.primaryBtnText}>建立新團隊</Text>
                </TouchableOpacity>
            </FadeUp>
            <FadeUp delay={180}>
                <TouchableOpacity onPress={() => setMode('join')} style={styles.secondaryBtn} activeOpacity={0.85}>
                    <Text style={styles.secondaryBtnText}>輸入邀請碼加入</Text>
                </TouchableOpacity>
            </FadeUp>
        </View>
    );

    if (mode === 'create') return (
        <View style={styles.setupWrap}>
            <FadeUp>
                <TouchableOpacity onPress={() => setMode('choose')} style={styles.backLink}>
                    <Text style={styles.backLinkText}>← 返回</Text>
                </TouchableOpacity>
                <Text style={styles.setupFormTitle}>建立團隊</Text>
                <View style={[styles.inputCard, lifted]}>
                    <Text style={styles.inputLabel}>團隊名稱</Text>
                    <TextInput value={teamName} onChangeText={setTeamName}
                        placeholder="例如：靈光讀書會" placeholderTextColor={MUTED}
                        style={styles.input} maxLength={20} />
                </View>
                {error && <Text style={{ color: 'red', marginTop: 8 }}>{error}</Text>}
                <TouchableOpacity onPress={handleCreate} disabled={loading} style={[styles.primaryBtn, { marginTop: 24, opacity: loading ? 0.7 : 1 }]} activeOpacity={0.85}>
                    <Text style={styles.primaryBtnText}>{loading ? '建立中...' : '建立並取得邀請碼'}</Text>
                </TouchableOpacity>
            </FadeUp>
        </View>
    );

    return ( // join
        <View style={styles.setupWrap}>
            <FadeUp>
                <TouchableOpacity onPress={() => setMode('choose')} style={styles.backLink}>
                    <Text style={styles.backLinkText}>← 返回</Text>
                </TouchableOpacity>
                <Text style={styles.setupFormTitle}>加入團隊</Text>
                <View style={[styles.inputCard, lifted]}>
                    <Text style={styles.inputLabel}>邀請碼（6位）</Text>
                    <TextInput value={code} onChangeText={t => setCode(t.toUpperCase())}
                        placeholder="例如：A1B2C3" placeholderTextColor={MUTED}
                        style={[styles.input, { letterSpacing: 4, fontSize: 18, fontWeight: '800' }]}
                        maxLength={6} autoCapitalize="characters" />
                </View>
                {error && <Text style={{ color: 'red', marginTop: 8 }}>{error}</Text>}
                <TouchableOpacity onPress={handleJoin} disabled={loading} style={[styles.primaryBtn, { marginTop: 24, opacity: loading ? 0.7 : 1 }]} activeOpacity={0.85}>
                    <Text style={styles.primaryBtnText}>{loading ? '加入中...' : '加入團隊'}</Text>
                </TouchableOpacity>
            </FadeUp>
        </View>
    );
}

// ── Team Dashboard ────────────────────────────────────────────────────────────
function TeamDashboard() {
    const { teamName, teamId: inviteCode, members, leaveTeam, refreshTeam, loading } = useTeamStore();
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        refreshTeam(); // refresh on mount
    }, []);

    async function copyCode() {
        if (!inviteCode) return;
        await Clipboard.setStringAsync(inviteCode);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    }

    const totalCompleted = members.reduce((s, m) => s + m.completedCount, 0);
    const teamAvgDay = members.length ? Math.round(members.reduce((s, m) => s + m.currentDay, 0) / members.length) : 0;

    return (
        <ScrollView contentContainerStyle={styles.dashScroll} showsVerticalScrollIndicator={false}>

            {/* Team header */}
            <FadeUp delay={0}>
                <View style={[styles.card, lifted]}>
                    <View style={styles.teamHeaderRow}>
                        <View>
                            <Text style={styles.teamName}>{teamName}{loading ? ' ↻' : ''}</Text>
                            <Text style={styles.memberCount}>{members.length} 位成員</Text>
                        </View>
                        <TouchableOpacity onPress={copyCode} style={styles.codeChip} activeOpacity={0.75}>
                            <Text style={styles.codeLabel}>邀請碼</Text>
                            <Text style={styles.codeValue}>{inviteCode}</Text>
                            <CopyIcon size={14} />
                            {copied && <Text style={styles.copiedText}>已複製</Text>}
                        </TouchableOpacity>
                    </View>
                </View>
            </FadeUp>

            {/* Team stats */}
            <FadeUp delay={80}>
                <View style={[styles.statsRow]}>
                    {[
                        { label: '成員', value: String(members.length) },
                        { label: '平均進度', value: `第${teamAvgDay}天` },
                        { label: '累計完成', value: `${totalCompleted}章` },
                    ].map(({ label, value }) => (
                        <View key={label} style={[styles.statCard, lifted]}>
                            <Text style={styles.statValue}>{value}</Text>
                            <Text style={styles.statLabel}>{label}</Text>
                        </View>
                    ))}
                </View>
            </FadeUp>

            {/* Leaderboard */}
            <FadeUp delay={160}>
                <View style={styles.sectionHead}>
                    <TrophyIcon />
                    <Text style={styles.sectionTitle}>排行榜</Text>
                </View>
                {members.map((member, i) => (
                    <MemberCard key={member.id} member={member} rank={i + 1} total={members.length} />
                ))}
            </FadeUp>

            {/* Activity Feed */}
            {useTeamStore.getState().activities.length > 0 && (
                <FadeUp delay={200}>
                    <View style={styles.sectionHead}>
                        <Text style={styles.sectionTitle}>團隊動態</Text>
                    </View>
                    <View style={[styles.card, lifted, { padding: 12 }]}>
                        {useTeamStore.getState().activities.map((a, i) => (
                            <View key={i}>
                                <ActivityCard activity={a} />
                                {i < useTeamStore.getState().activities.length - 1 && <View style={styles.activityDivider} />}
                            </View>
                        ))}
                    </View>
                </FadeUp>
            )}

            {/* Leave */}
            <FadeUp delay={250}>
                <TouchableOpacity onPress={() => Alert.alert('離開團隊', '確定要離開這個讀經小組嗎？', [
                    { text: '取消', style: 'cancel' },
                    { text: '離開', style: 'destructive', onPress: leaveTeam },
                ])} style={styles.leaveBtn} activeOpacity={0.75}>
                    <Text style={styles.leaveBtnText}>離開團隊</Text>
                </TouchableOpacity>
            </FadeUp>

            <View style={{ height: 20 }} />
        </ScrollView>
    );
}

// ── Screen ────────────────────────────────────────────────────────────────────
import { useAuthStore } from '../../src/services/auth';

export default function TeamScreen() {
    const { teamId } = useTeamStore();
    const { user, login } = useAuthStore();

    if (!user) {
        return (
            <LinearGradient colors={GRAD} locations={GRAD_LOC} start={GRAD_START} end={GRAD_END} style={styles.gradient}>
                <SafeAreaView style={[styles.safe, { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 }]}>
                    <UsersIcon size={64} color={ACC} />
                    <Text style={[styles.setupTitle, { marginTop: 24 }]}>登入加入團隊</Text>
                    <Text style={[styles.setupSub, { marginTop: 12, marginBottom: 32 }]}>
                        請先使用 LINE 登入，即可建立或加入讀經小組，與好友一起讀經。
                    </Text>
                    <TouchableOpacity onPress={login} style={[styles.primaryBtn, { width: '100%' }]} activeOpacity={0.85}>
                        <Text style={styles.primaryBtnText}>使用 LINE 登入</Text>
                    </TouchableOpacity>
                </SafeAreaView>
            </LinearGradient>
        );
    }

    return (
        <LinearGradient colors={GRAD} locations={GRAD_LOC} start={GRAD_START} end={GRAD_END} style={styles.gradient}>
            <SafeAreaView style={styles.safe}>
                <Text style={styles.pageTitle}>團隊讀經</Text>
                {teamId ? <TeamDashboard /> : <SetupView />}
            </SafeAreaView>
        </LinearGradient>
    );
}

// ── Styles ────────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
    gradient: { flex: 1 },
    safe: { flex: 1 },
    pageTitle: { fontSize: 22, fontWeight: '800', color: TEXT, textAlign: 'center', paddingVertical: 12 },

    // Setup
    setupWrap: { flex: 1, paddingHorizontal: 24, paddingTop: 8 },
    setupHero: { alignItems: 'center', gap: 12, paddingVertical: 32 },
    setupTitle: {
        fontSize: 28, fontWeight: '900', color: TEXT, letterSpacing: -0.5,
        ...(Platform.OS === 'ios' ? { fontFamily: 'Georgia' } : {}),
    },
    setupSub: { fontSize: 14, color: SUB, textAlign: 'center', lineHeight: 22 },
    primaryBtn: {
        backgroundColor: ACC, borderRadius: 18, paddingVertical: 18,
        alignItems: 'center',
        shadowColor: ACC, shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.4, shadowRadius: 16, elevation: 10,
    },
    primaryBtnText: { color: '#fff', fontSize: 16, fontWeight: '800' },
    secondaryBtn: { marginTop: 12, backgroundColor: CARD, borderRadius: 18, paddingVertical: 18, alignItems: 'center', ...lifted },
    secondaryBtnText: { color: TEXT, fontSize: 16, fontWeight: '700' },
    backLink: { paddingVertical: 8, marginBottom: 8 },
    backLinkText: { fontSize: 15, color: ACC, fontWeight: '600' },
    setupFormTitle: { fontSize: 22, fontWeight: '800', color: TEXT, marginBottom: 16 },
    inputCard: { backgroundColor: CARD, borderRadius: 16, paddingHorizontal: 18, paddingVertical: 16, gap: 8 },
    inputLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 1.5, textTransform: 'uppercase', color: MUTED },
    input: { fontSize: 16, color: TEXT, fontWeight: '600', paddingVertical: 4 },

    // Dashboard
    dashScroll: { paddingHorizontal: 20, gap: 12, paddingTop: 4, paddingBottom: 24 },
    card: { backgroundColor: CARD, borderRadius: 22, padding: 20 },
    teamHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
    teamName: { fontSize: 20, fontWeight: '900', color: TEXT },
    memberCount: { fontSize: 12, color: MUTED, fontWeight: '600', marginTop: 2 },
    codeChip: {
        backgroundColor: ACCL, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8,
        alignItems: 'center', gap: 4,
    },
    codeLabel: { fontSize: 9, fontWeight: '700', color: ACC, letterSpacing: 1.5, textTransform: 'uppercase' },
    codeValue: { fontSize: 18, fontWeight: '900', color: ACC, letterSpacing: 4 },
    copiedText: { fontSize: 10, color: ACC, fontWeight: '700' },

    statsRow: { flexDirection: 'row', gap: 10 },
    statCard: { flex: 1, backgroundColor: CARD, borderRadius: 16, paddingVertical: 14, alignItems: 'center', gap: 4 },
    statValue: { fontSize: 15, fontWeight: '900', color: TEXT },
    statLabel: { fontSize: 10, fontWeight: '600', color: MUTED },

    sectionHead: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 },
    sectionTitle: { fontSize: 15, fontWeight: '800', color: TEXT },

    memberCard: { backgroundColor: CARD, borderRadius: 18, padding: 16, marginBottom: 8 },
    memberRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    rankBadge: { width: 28, height: 28, borderRadius: 8, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
    rankText: { fontSize: 12, fontWeight: '900' },
    avatar: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    avatarText: { fontSize: 18, fontWeight: '900' },
    memberInfo: { flex: 1, gap: 4 },
    memberTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    memberName: { fontSize: 15, fontWeight: '800', color: TEXT },
    streakChip: { backgroundColor: '#FEF3C7', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
    streakChipText: { fontSize: 11, fontWeight: '700', color: '#92400E' },
    memberDay: { fontSize: 11, color: MUTED, fontWeight: '600' },
    barTrack: { height: 5, backgroundColor: '#F1F5F9', borderRadius: 3, overflow: 'hidden' },
    barFill: { height: 5, borderRadius: 3 },

    leaveBtn: {
        marginTop: 8, padding: 16, borderRadius: 16, alignItems: 'center',
        backgroundColor: '#FEF2F2',
    },
    leaveBtnText: { color: '#DC2626', fontSize: 14, fontWeight: '700' },

    // Activity
    activityCard: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, paddingHorizontal: 4, gap: 10 },
    activityDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: ACC },
    activityText: { flex: 1, fontSize: 13, color: TEXT },
    activityTime: { fontSize: 11, color: MUTED, fontWeight: '500' },
    activityDivider: { height: 1, backgroundColor: '#F1F5F9', marginHorizontal: 4 },
});
