import { useState, useRef, useEffect, useMemo } from 'react';
import {
    View, Text, StyleSheet, ScrollView, TouchableOpacity,
    TextInput, Alert, Dimensions, Platform, Animated, Share,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Circle, Rect } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Clipboard from 'expo-clipboard';
import { useTeamStore, type TeamMember } from '../../src/store/useTeamStore';
import { useBibleStore } from '../../src/store/useBibleStore';
import { useAuthStore } from '../../src/services/auth';
import { useTheme, type ThemeColors } from '../../src/store/useThemeStore';
import * as API from '../../src/services/api';

const { width: W } = Dimensions.get('window');

// ── Palette ───────────────────────────────────────────────────────────────────
function getLiftedStyle(SHD: string) {
    return {
        shadowColor: SHD, shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.20, shadowRadius: 36, elevation: 12,
        borderTopWidth: 0.8, borderTopColor: 'rgba(255,255,255,0.25)',
        borderLeftWidth: 0.5, borderLeftColor: 'rgba(255,255,255,0.15)',
        borderRightWidth: 0, borderBottomWidth: 0,
    } as const;
}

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
function UsersIcon({ color = '#9A7A90', size = 24 }: { color?: string; size?: number }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
            <Circle cx="9" cy="7" r="4" stroke={color} strokeWidth={1.8} />
            <Path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
        </Svg>
    );
}
function CopyIcon({ size = 16, color }: { size?: number; color: string }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Rect x="9" y="9" width="13" height="13" rx="2" stroke={color} strokeWidth={1.8} />
            <Path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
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
function BellIcon({ color = '#6366F1', size = 14 }: { color?: string; size?: number }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0"
                stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
    );
}
function StarIcon({ color = '#F59E0B', size = 14 }: { color?: string; size?: number }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
            <Path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
                stroke={color} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
    );
}
function FlameIcon({ size = 14, color = '#F97316' }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
            <Path d="M12.96 2.286a.75.75 0 0 0-1.071-.136 9.742 9.742 0 0 0-3.539 6.177A7.547 7.547 0 0 1 6.648 6.61a.75.75 0 0 0-1.152-.082A9 9 0 1 0 15.68 4.534a7.46 7.46 0 0 1-2.717-2.248zM15.75 14.25a3.75 3.75 0 1 1-7.313-1.172c.628.465 1.35.81 2.133 1a5.99 5.99 0 0 1 1.925-3.545 3.75 3.75 0 0 1 3.255 3.717z" />
        </Svg>
    );
}
function ClapIcon({ size = 16, color = '#F59E0B' }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M10 15v-6a2 2 0 1 1 4 0v6M14 15v-4a2 2 0 1 1 4 0v4M18 15v-2a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-3.8 0-7.3-2.1-8.9-5.5L4.8 17c-.6-1.3.1-2.8 1.4-3.4 1.2-.5 2.6.1 3.2 1.3L10 17.5V5a2 2 0 1 1 4 0v10" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
    );
}
function PrayIcon({ size = 16, color = '#3B82F6' }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M14 12v5a2 2 0 0 1-4 0v-5M10 12V7a2 2 0 1 1 4 0v5M14 12V9a2 2 0 1 1 4 0v5M18 14a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-4a8 8 0 0 1-8-8v-6a2 2 0 1 1 4 0v-2M6 14V9a2 2 0 1 1 4 0v5" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
    );
}

// ── Rank badge ────────────────────────────────────────────────────────────────
function RankBadge({ rank, t, s }: { rank: number; t: ThemeColors; s: any }) {
    const colors = ['#F59E0B', '#94A3B8', '#CD7C2F'];
    if (rank <= 3) return (
        <View style={[s.rankBadge, { backgroundColor: colors[rank - 1] + '22', borderColor: colors[rank - 1] }]}>
            <Text style={[s.rankText, { color: colors[rank - 1] }]}>{rank}</Text>
        </View>
    );
    return (
        <View style={[s.rankBadge, { backgroundColor: t.CARD, borderColor: 'rgba(0,0,0,0.1)' }]}>
            <Text style={[s.rankText, { color: t.MUTED }]}>{rank}</Text>
        </View>
    );
}

// ── Member Interactions ────────────────────────────────────────────────────────
function InteractionButtons({
    member, inviteCode, currentDay, t, s,
}: {
    member: TeamMember;
    inviteCode: string;
    currentDay: number;
    t: ThemeColors;
    s: any;
}) {
    const [reactedLabel, setReactedLabel] = useState('');
    const scale = useRef(new Animated.Value(1)).current;

    // Is this me? If so, no interactions.
    if (member.isMe) return null;

    const doneToday = member.currentDay > currentDay;

    async function handleReact(type: string, label: string) {
        if (reactedLabel) return;
        Animated.sequence([
            Animated.timing(scale, { toValue: 0.88, duration: 80, useNativeDriver: true }),
            Animated.spring(scale, { toValue: 1, friction: 5, tension: 80, useNativeDriver: true }),
        ]).start();

        setReactedLabel(label);
        try {
            await API.nudgeTeammate(inviteCode, member.id, type);
        } catch (_) {
            // Silently fail — it's best-effort
        }
    }

    if (reactedLabel) {
        return (
            <Animated.View style={[s.reactedPill, { transform: [{ scale }] }]}>
                <Text style={s.reactedPillText}>已發送 {reactedLabel}</Text>
            </Animated.View>
        );
    }

    if (doneToday) {
        // They completed today's reading. Cheer for them!
        return (
            <View style={{ flexDirection: 'row', gap: 6 }}>
                <TouchableOpacity onPress={() => handleReact('clap', '拍手')} style={s.miniInterBtn} activeOpacity={0.7}>
                    <ClapIcon size={14} color={t.ACC} />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => handleReact('fire', '火力支援')} style={s.miniInterBtn} activeOpacity={0.7}>
                    <FlameIcon size={14} color="#F97316" />
                </TouchableOpacity>
            </View>
        );
    }

    // They haven't completed it yet. Pray or nudge.
    return (
        <View style={{ flexDirection: 'row', gap: 6 }}>
            <TouchableOpacity onPress={() => handleReact('nudge', '提醒')} style={[s.nudgeBtn, { backgroundColor: `${t.ACC}15`, borderColor: `${t.ACC}40` }]} activeOpacity={0.7}>
                <BellIcon color={t.ACC} size={11} />
                <Text style={[s.nudgeBtnText, { color: t.ACC }]}>戳一下</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => handleReact('pray', '禱告')} style={s.miniInterBtn} activeOpacity={0.7}>
                <PrayIcon size={14} color={t.ACC} />
            </TouchableOpacity>
        </View>
    );
}

// ── Member Card ───────────────────────────────────────────────────────────────
function MemberCard({
    member, rank, total, t, s, lifted, inviteCode, currentDay,
}: {
    member: TeamMember; rank: number; total: number; t: ThemeColors;
    s: any; lifted: any; inviteCode: string; currentDay: number;
}) {
    const pct = (member.completedCount / 365) * 100;
    const color = AVATAR_COLORS[rank % AVATAR_COLORS.length];
    const doneToday = member.currentDay > currentDay;

    return (
        <View style={[s.memberCard, lifted, member.isMe && { borderLeftWidth: 3, borderLeftColor: t.ACC }]}>
            <View style={s.memberRow}>
                {/* Rank */}
                <RankBadge rank={rank} t={t} s={s} />
                {/* Avatar with today done indicator */}
                <View style={{ position: 'relative' }}>
                    <View style={[s.avatar, { backgroundColor: color + '22' }]}>
                        <Text style={[s.avatarText, { color }]}>{member.name[0]}</Text>
                    </View>
                    <View style={[
                        s.readDot,
                        { backgroundColor: doneToday ? '#22C55E' : '#D1D5DB' },
                    ]} />
                </View>
                {/* Info */}
                <View style={s.memberInfo}>
                    <View style={s.memberTitleRow}>
                        <Text style={[s.memberName, member.isMe && { color: t.ACC }]}>
                            {member.name}{member.isMe ? ' (我)' : ''}
                        </Text>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                            <View style={s.streakChip}>
                                <FlameIcon size={11} color="#92400E" />
                                <Text style={s.streakChipText}>{member.streak}天</Text>
                            </View>
                            <InteractionButtons
                                member={member}
                                inviteCode={inviteCode}
                                currentDay={currentDay}
                                t={t}
                                s={s}
                            />
                        </View>
                    </View>
                    <Text style={s.memberDay}>第 {member.currentDay} 天 ・ {pct.toFixed(1)}%</Text>
                    {/* Progress bar */}
                    <View style={s.barTrack}>
                        <View style={[s.barFill, { width: `${pct}%`, backgroundColor: member.isMe ? t.ACC : color }]} />
                    </View>
                </View>
            </View>
        </View>
    );
}

// ── Activity Item ─────────────────────────────────────────────────────────────
function ActivityCard({ activity, t, s }: { activity: any; t: ThemeColors; s: any }) {
    const timeStr = new Date(activity.time * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    return (
        <View style={s.activityCard}>
            <View style={s.activityDot} />
            <Text style={s.activityText}>
                <Text style={{ fontWeight: '800' }}>{activity.user}</Text> 剛讀完了第 <Text style={{ color: t.ACC, fontWeight: '800' }}>{activity.day}</Text> 天的進度
            </Text>
            <Text style={s.activityTime}>{timeStr}</Text>
        </View>
    );
}

// ── Perfect Week Badge ────────────────────────────────────────────────────────
function PerfectWeekBadge({ t, s }: { t: ThemeColors; s: any }) {
    const pulse = useRef(new Animated.Value(1)).current;
    useEffect(() => {
        Animated.loop(
            Animated.sequence([
                Animated.timing(pulse, { toValue: 1.04, duration: 1200, useNativeDriver: true }),
                Animated.timing(pulse, { toValue: 1, duration: 1200, useNativeDriver: true }),
            ])
        ).start();
    }, []);

    return (
        <Animated.View style={[s.perfectWeekBadge, { transform: [{ scale: pulse }] }]}>
            <StarIcon color="#F59E0B" size={16} />
            <Text style={s.perfectWeekText}>完美的一週</Text>
            <StarIcon color="#F59E0B" size={16} />
        </Animated.View>
    );
}

// ── Setup Flow ────────────────────────────────────────────────────────────────
type SetupMode = 'choose' | 'create' | 'join';

function SetupView({ t, s, lifted }: { t: ThemeColors; s: any; lifted: any }) {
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
        <View style={s.setupWrap}>
            <FadeUp delay={0}>
                <View style={s.setupHero}>
                    <UsersIcon size={52} color={t.ACC} />
                    <Text style={s.setupTitle}>一起讀經</Text>
                    <Text style={s.setupSub}>邀請好友組成讀經小組{'\n'}互相激勵，一起在一年內讀完全本聖經</Text>
                </View>
            </FadeUp>
            <FadeUp delay={100}>
                <TouchableOpacity onPress={() => setMode('create')} style={s.primaryBtn} activeOpacity={0.85}>
                    <Text style={s.primaryBtnText}>建立新團隊</Text>
                </TouchableOpacity>
            </FadeUp>
            <FadeUp delay={180}>
                <TouchableOpacity onPress={() => setMode('join')} style={s.secondaryBtn} activeOpacity={0.85}>
                    <Text style={s.secondaryBtnText}>輸入邀請碼加入</Text>
                </TouchableOpacity>
            </FadeUp>
        </View>
    );

    if (mode === 'create') return (
        <View style={s.setupWrap}>
            <FadeUp>
                <TouchableOpacity onPress={() => setMode('choose')} style={s.backLink}>
                    <Text style={s.backLinkText}>← 返回</Text>
                </TouchableOpacity>
                <Text style={s.setupFormTitle}>建立團隊</Text>
                <View style={[s.inputCard, lifted]}>
                    <Text style={s.inputLabel}>團隊名稱</Text>
                    <TextInput value={teamName} onChangeText={setTeamName}
                        placeholder="例如：靈光讀書會" placeholderTextColor={t.MUTED}
                        style={s.input} maxLength={20} />
                </View>
                {error && <Text style={{ color: 'red', marginTop: 8 }}>{error}</Text>}
                <TouchableOpacity onPress={handleCreate} disabled={loading} style={[s.primaryBtn, { marginTop: 24, opacity: loading ? 0.7 : 1 }]} activeOpacity={0.85}>
                    <Text style={s.primaryBtnText}>{loading ? '建立中...' : '建立並取得邀請碼'}</Text>
                </TouchableOpacity>
            </FadeUp>
        </View>
    );

    return ( // join
        <View style={s.setupWrap}>
            <FadeUp>
                <TouchableOpacity onPress={() => setMode('choose')} style={s.backLink}>
                    <Text style={s.backLinkText}>← 返回</Text>
                </TouchableOpacity>
                <Text style={s.setupFormTitle}>加入團隊</Text>
                <View style={[s.inputCard, lifted]}>
                    <Text style={s.inputLabel}>邀請碼（6位）</Text>
                    <TextInput value={code} onChangeText={t => setCode(t.toUpperCase())}
                        placeholder="例如：A1B2C3" placeholderTextColor={t.MUTED}
                        style={[s.input, { letterSpacing: 4, fontSize: 18, fontWeight: '800' }]}
                        maxLength={6} autoCapitalize="characters" />
                </View>
                {error && <Text style={{ color: 'red', marginTop: 8 }}>{error}</Text>}
                <TouchableOpacity onPress={handleJoin} disabled={loading} style={[s.primaryBtn, { marginTop: 24, opacity: loading ? 0.7 : 1 }]} activeOpacity={0.85}>
                    <Text style={s.primaryBtnText}>{loading ? '加入中...' : '加入團隊'}</Text>
                </TouchableOpacity>
            </FadeUp>
        </View>
    );
}

// ── Team Dashboard ────────────────────────────────────────────────────────────
function TeamDashboard({ t, s, lifted }: { t: ThemeColors; s: any; lifted: any }) {
    const { teamName, teamId: inviteCode, members, activities, leaveTeam, refreshTeam, loading } = useTeamStore();
    const { currentDay } = useBibleStore();
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        refreshTeam(); // refresh on mount
    }, []);

    // ── Perfect week detection: all members done today ─────────────────────
    const allDoneToday = members.length > 0 && members.every(m => m.currentDay > currentDay);

    async function copyCode() {
        if (!inviteCode) return;
        await Clipboard.setStringAsync(inviteCode);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    }

    async function shareCode() {
        if (!inviteCode) return;
        try {
            await Share.share({
                message: `加入我的讀經小組「${teamName}」！\n邀請碼：${inviteCode}\n下載 BibleDaily App 後輸入邀請碼即可加入`,
                title: '邀請你加入讀經小組',
            });
        } catch (_) { }
    }

    const totalCompleted = members.reduce((sum, m) => sum + m.completedCount, 0);
    const teamAvgDay = members.length ? Math.round(members.reduce((sum, m) => sum + m.currentDay, 0) / members.length) : 0;

    return (
        <ScrollView contentContainerStyle={s.dashScroll} showsVerticalScrollIndicator={false}>

            {/* ── Perfect week banner ── */}
            {allDoneToday && (
                <FadeUp delay={0}>
                    <PerfectWeekBadge t={t} s={s} />
                </FadeUp>
            )}

            {/* Team header */}
            <FadeUp delay={0}>
                <View style={[s.card, lifted]}>
                    <View style={s.teamHeaderRow}>
                        <View style={{ flex: 1 }}>
                            <Text style={s.teamName}>{teamName}{loading ? ' ↻' : ''}</Text>
                            <Text style={s.memberCount}>{members.length} 位成員</Text>
                        </View>
                    </View>
                    {/* Invite code row */}
                    <View style={s.inviteRow}>
                        <TouchableOpacity onPress={copyCode} style={[s.codeChip, { flex: 1 }]} activeOpacity={0.75}>
                            <Text style={s.codeLabel}>邀請碼</Text>
                            <Text style={s.codeValue}>{inviteCode}</Text>
                            <CopyIcon size={14} color={t.ACC} />
                            {copied && <Text style={s.copiedText}>已複製</Text>}
                        </TouchableOpacity>
                        <TouchableOpacity onPress={shareCode} style={[s.shareBtn, { backgroundColor: t.ACC }]} activeOpacity={0.85}>
                            <Text style={s.shareBtnText}>分享 ↗</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </FadeUp>

            {/* Team stats */}
            <FadeUp delay={80}>
                <View style={[s.statsRow]}>
                    {[
                        { label: '成員', value: String(members.length) },
                        { label: '平均進度', value: `第${teamAvgDay}天` },
                        { label: '累計完成', value: `${totalCompleted}章` },
                    ].map(({ label, value }) => (
                        <View key={label} style={[s.statCard, lifted]}>
                            <Text style={s.statValue}>{value}</Text>
                            <Text style={s.statLabel}>{label}</Text>
                        </View>
                    ))}
                </View>
            </FadeUp>

            {/* Leaderboard */}
            <FadeUp delay={160}>
                <View style={s.sectionHead}>
                    <TrophyIcon color={t.ACC} />
                    <Text style={s.sectionTitle}>排行榜</Text>
                    <View style={{ flex: 1 }} />
                    {/* Today's read status summary */}
                    <View style={s.todayStatusRow}>
                        {members.map((m, i) => {
                            const done = m.currentDay > currentDay;
                            return (
                                <View key={m.id} style={[
                                    s.todayDot,
                                    { backgroundColor: done ? '#22C55E' : '#D1D5DB' },
                                ]} />
                            );
                        })}
                    </View>
                </View>
                {members.map((member, i) => (
                    <MemberCard
                        key={member.id}
                        member={member}
                        rank={i + 1}
                        total={members.length}
                        t={t}
                        s={s}
                        lifted={lifted}
                        inviteCode={inviteCode ?? ''}
                        currentDay={currentDay}
                    />
                ))}
            </FadeUp>

            {/* Activity Feed */}
            {activities.length > 0 && (
                <FadeUp delay={200}>
                    <View style={s.sectionHead}>
                        <Text style={s.sectionTitle}>團隊動態</Text>
                    </View>
                    <View style={[s.card, lifted, { padding: 12 }]}>
                        {activities.map((a, i) => (
                            <View key={i}>
                                <ActivityCard activity={a} t={t} s={s} />
                                {i < activities.length - 1 && <View style={s.activityDivider} />}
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
                ])} style={s.leaveBtn} activeOpacity={0.75}>
                    <Text style={s.leaveBtnText}>離開團隊</Text>
                </TouchableOpacity>
            </FadeUp>

            <View style={{ height: 20 }} />
        </ScrollView>
    );
}

// ── Screen ────────────────────────────────────────────────────────────────────

export default function TeamScreen() {
    const theme = useTheme();
    const { GRAD, GRAD_LOC, GRAD_START, GRAD_END, ACC, TEXT, MUTED, CARD, SHD, ACCL } = theme;
    const s = useMemo(() => createStyles(theme), [theme]);
    const liftedStyle = useMemo(() => getLiftedStyle(SHD), [SHD]);

    const { teamId } = useTeamStore();
    const { user, login } = useAuthStore();

    if (!user) {
        return (
            <LinearGradient colors={GRAD as readonly [string, string, ...string[]]} locations={GRAD_LOC} start={GRAD_START} end={GRAD_END} style={s.gradient}>
                <SafeAreaView style={[s.safe, { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 }]}>
                    <UsersIcon size={64} color={ACC} />
                    <Text style={[s.setupTitle, { marginTop: 24 }]}>登入加入團隊</Text>
                    <Text style={[s.setupSub, { marginTop: 12, marginBottom: 32 }]}>
                        請先使用 LINE 登入，即可建立或加入讀經小組，與好友一起讀經。
                    </Text>
                    <TouchableOpacity onPress={login} style={[s.primaryBtn, { width: '100%', shadowColor: ACC }]} activeOpacity={0.85}>
                        <Text style={s.primaryBtnText}>使用 LINE 登入</Text>
                    </TouchableOpacity>
                </SafeAreaView>
            </LinearGradient>
        );
    }

    return (
        <LinearGradient colors={[...GRAD] as [string, string, ...string[]]} locations={GRAD_LOC} start={GRAD_START} end={GRAD_END} style={s.gradient}>
            <SafeAreaView style={s.safe}>
                <Text style={s.pageTitle}>團隊讀經</Text>
                {teamId ? <TeamDashboard t={theme} s={s} lifted={liftedStyle} /> : <SetupView t={theme} s={s} lifted={liftedStyle} />}
            </SafeAreaView>
        </LinearGradient>
    );
}

// ── Styles ────────────────────────────────────────────────────────────────────
const createStyles = (t: ThemeColors) => StyleSheet.create({
    gradient: { flex: 1 },
    safe: { flex: 1 },
    pageTitle: { fontSize: 22, fontWeight: '800', color: t.TEXT, textAlign: 'center', paddingVertical: 12 },

    // Setup
    setupWrap: { flex: 1, paddingHorizontal: 24, paddingTop: 8 },
    setupHero: { alignItems: 'center', gap: 12, paddingVertical: 32 },
    setupTitle: {
        fontSize: 28, fontWeight: '900', color: t.TEXT, letterSpacing: -0.5,
        ...(Platform.OS === 'ios' ? { fontFamily: 'Georgia' } : {}),
    },
    setupSub: { fontSize: 14, color: t.SUB, textAlign: 'center', lineHeight: 22 },
    primaryBtn: {
        backgroundColor: t.ACC, borderRadius: 18, paddingVertical: 18,
        alignItems: 'center',
        shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.4, shadowRadius: 16, elevation: 10,
    },
    primaryBtnText: { color: '#fff', fontSize: 16, fontWeight: '800' },
    secondaryBtn: { marginTop: 12, backgroundColor: t.CARD, borderRadius: 18, paddingVertical: 18, alignItems: 'center' },
    secondaryBtnText: { color: t.TEXT, fontSize: 16, fontWeight: '700' },
    backLink: { paddingVertical: 8, marginBottom: 8 },
    backLinkText: { fontSize: 15, color: t.ACC, fontWeight: '600' },
    setupFormTitle: { fontSize: 22, fontWeight: '800', color: t.TEXT, marginBottom: 16 },
    inputCard: { backgroundColor: t.CARD, borderRadius: 16, paddingHorizontal: 18, paddingVertical: 16, gap: 8 },
    inputLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 1.5, textTransform: 'uppercase', color: t.MUTED },
    input: { fontSize: 16, color: t.TEXT, fontWeight: '600', paddingVertical: 4 },

    // Dashboard
    dashScroll: { paddingHorizontal: 20, gap: 12, paddingTop: 4, paddingBottom: 24 },
    card: { backgroundColor: t.CARD, borderRadius: 22, padding: 20 },
    teamHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
    teamName: { fontSize: 20, fontWeight: '900', color: t.TEXT },
    memberCount: { fontSize: 12, color: t.MUTED, fontWeight: '600', marginTop: 2 },
    codeChip: {
        backgroundColor: t.ACCL, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10,
        flexDirection: 'row', alignItems: 'center', gap: 8,
    },
    codeLabel: { fontSize: 11, fontWeight: '700', color: t.ACC, letterSpacing: 1 },
    codeValue: { fontSize: 15, fontWeight: '900', color: t.ACC, letterSpacing: 3, flex: 1 },
    copiedText: { fontSize: 10, color: t.ACC, fontWeight: '700' },
    inviteRow: { flexDirection: 'row', gap: 10, marginTop: 14, alignItems: 'center' },
    shareBtn: { borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, alignItems: 'center', justifyContent: 'center' },
    shareBtnText: { color: '#fff', fontSize: 13, fontWeight: '800' },

    statsRow: { flexDirection: 'row', gap: 10 },
    statCard: { flex: 1, backgroundColor: t.CARD, borderRadius: 16, paddingVertical: 14, alignItems: 'center', gap: 4 },
    statValue: { fontSize: 15, fontWeight: '900', color: t.TEXT },
    statLabel: { fontSize: 10, fontWeight: '600', color: t.MUTED },

    sectionHead: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 },
    sectionTitle: { fontSize: 15, fontWeight: '800', color: t.TEXT },

    memberCard: { backgroundColor: t.CARD, borderRadius: 18, padding: 16, marginBottom: 8 },
    memberRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    rankBadge: { width: 28, height: 28, borderRadius: 8, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
    rankText: { fontSize: 12, fontWeight: '900' },
    avatar: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    avatarText: { fontSize: 18, fontWeight: '900' },
    readDot: {
        position: 'absolute', bottom: -2, right: -2,
        width: 12, height: 12, borderRadius: 6,
        borderWidth: 2, borderColor: '#fff',
    },
    memberInfo: { flex: 1, gap: 4 },
    memberTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    memberName: { fontSize: 15, fontWeight: '800', color: t.TEXT },
    streakChip: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: '#FEF3C7', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
    streakChipText: { fontSize: 11, fontWeight: '700', color: '#92400E' },
    memberDay: { fontSize: 11, color: t.MUTED, fontWeight: '600' },
    barTrack: { height: 5, backgroundColor: 'rgba(0,0,0,0.06)', borderRadius: 3, overflow: 'hidden' },
    barFill: { height: 5, borderRadius: 3 },

    // Interactions
    nudgeBtn: {
        flexDirection: 'row', alignItems: 'center', gap: 4,
        borderRadius: 8, borderWidth: 1,
        paddingHorizontal: 8, paddingVertical: 4,
    },
    nudgeBtnText: { fontSize: 10, fontWeight: '800' },
    miniInterBtn: {
        backgroundColor: 'rgba(0,0,0,0.04)', borderWidth: 1, borderColor: 'rgba(0,0,0,0.06)',
        borderRadius: 8, paddingHorizontal: 6, paddingVertical: 4,
        alignItems: 'center', justifyContent: 'center',
    },
    reactedPill: {
        backgroundColor: '#F0FDF4', borderColor: '#22C55E', borderWidth: 1,
        borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4,
    },
    reactedPillText: {
        color: '#16A34A', fontSize: 10, fontWeight: '800'
    },

    // Today dot row in section header
    todayStatusRow: { flexDirection: 'row', gap: 5, alignItems: 'center' },
    todayDot: { width: 8, height: 8, borderRadius: 4 },

    // Perfect week badge
    perfectWeekBadge: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
        backgroundColor: '#FEF3C7',
        borderRadius: 18, paddingVertical: 14, paddingHorizontal: 24,
        borderWidth: 1.5, borderColor: '#FCD34D',
    },
    perfectWeekText: { fontSize: 16, fontWeight: '900', color: '#92400E', letterSpacing: -0.3 },

    leaveBtn: {
        marginTop: 8, padding: 16, borderRadius: 16, alignItems: 'center',
        backgroundColor: '#FEF2F2',
    },
    leaveBtnText: { color: '#DC2626', fontSize: 14, fontWeight: '700' },

    // Activity
    activityCard: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, paddingHorizontal: 4, gap: 10 },
    activityDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: t.ACC },
    activityText: { flex: 1, fontSize: 13, color: t.TEXT },
    activityTime: { fontSize: 11, color: t.MUTED, fontWeight: '500' },
    activityDivider: { height: 1, backgroundColor: 'rgba(0,0,0,0.05)', marginHorizontal: 4 },
});
