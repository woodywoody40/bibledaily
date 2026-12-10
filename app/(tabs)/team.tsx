import { TAB_CONTENT_EDGES } from '../../src/utils/tabBar';
import { Text, TextInput } from '../../src/components/ReadableText';
import { useState, useRef, useEffect, useMemo } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, Platform, Animated, Share, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Clipboard from 'expo-clipboard';
import { useTeamStore, type TeamMember } from '../../src/store/useTeamStore';
import { useAuthStore } from '../../src/services/auth';
import { useTheme, type ThemeColors } from '../../src/store/useThemeStore';
import * as API from '../../src/services/api';
import AppIcon from '../../src/components/AppIcon';
import EditorialImage from '../../src/components/EditorialImage';
import { EDITORIAL } from '../../src/constants/editorial';
import FadeUp from '../../src/components/FadeUp';
import { getLiftedStyle, AVATAR_COLORS, SUCCESS_GREEN, IDLE_GRAY } from '../../src/utils/ui';
import { alertDialog, confirmDialog } from '../../src/utils/dialog';

// ── Rank badge ────────────────────────────────────────────────────────────────
function RankBadge({ rank, t, s }: { rank: number; t: ThemeColors; s: any }) {
    const colors = [t.SUB, t.SUB, t.SUB];
    if (rank <= 3) return (
        <View style={[s.rankBadge, { backgroundColor: colors[rank - 1] + '22', borderColor: colors[rank - 1] }]}>
            <Text style={[s.rankText, { color: colors[rank - 1] }]}>{rank}</Text>
        </View>
    );
    return (
        <View style={[s.rankBadge, { backgroundColor: t.CARD, borderColor: t.BORDER }]}>
            <Text style={[s.rankText, { color: t.MUTED }]}>{rank}</Text>
        </View>
    );
}

// ── Member Interactions ────────────────────────────────────────────────────────
function InteractionButtons({
    member, inviteCode, t, s,
}: {
    member: TeamMember;
    inviteCode: string;
    t: ThemeColors;
    s: any;
}) {
    const [reactedLabel, setReactedLabel] = useState('');
    const scale = useRef(new Animated.Value(1)).current;

    // Is this me? If so, no interactions.
    if (member.isMe) return null;

    const doneToday = member.doneToday ?? false;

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
                <TouchableOpacity onPress={() => handleReact('clap', '拍手')} style={s.miniInterBtn} activeOpacity={0.7} accessibilityRole="button" accessibilityLabel={`為 ${member.name} 拍手`}>
                    <AppIcon name="heart" size={14} color={t.ACC} filled />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => handleReact('fire', '火力支援')} style={s.miniInterBtn} activeOpacity={0.7} accessibilityRole="button" accessibilityLabel={`為 ${member.name} 加油`}>
                    <AppIcon name="flame" size={14} color={t.SUB} filled />
                </TouchableOpacity>
            </View>
        );
    }

    // They haven't completed it yet. Pray or nudge.
    return (
        <View style={{ flexDirection: 'row', gap: 6 }}>
            <TouchableOpacity onPress={() => handleReact('nudge', '提醒')} style={[s.nudgeBtn, { backgroundColor: `${t.ACC}15`, borderColor: `${t.ACC}40` }]} activeOpacity={0.7} accessibilityRole="button" accessibilityLabel={`提醒 ${member.name} 今天讀經`}>
                <AppIcon name="bell" color={t.ACC} size={12} />
                <Text style={[s.nudgeBtnText, { color: t.ACC }]}>戳一下</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => handleReact('pray', '禱告')} style={s.miniInterBtn} activeOpacity={0.7} accessibilityRole="button" accessibilityLabel={`為 ${member.name} 禱告`}>
                <AppIcon name="hands" size={14} color={t.ACC} />
            </TouchableOpacity>
        </View>
    );
}

// ── Member Card ───────────────────────────────────────────────────────────────
function MemberCard({
    member, rank, total, t, s, lifted, inviteCode,
}: {
    member: TeamMember; rank: number; total: number; t: ThemeColors;
    s: any; lifted: any; inviteCode: string;
}) {
    const pct = (member.completedCount / 365) * 100;
    const color = AVATAR_COLORS[rank % AVATAR_COLORS.length];
    const doneToday = member.doneToday ?? false;

    return (
        <View style={[s.memberCard, lifted, member.isMe && { borderLeftWidth: 3, borderLeftColor: t.ACC }]}>
            <View style={s.memberRow}>
                {/* Rank */}
                <RankBadge rank={rank} t={t} s={s} />
                {/* Avatar with today done indicator */}
                <View style={{ position: 'relative' }}>
                    <View style={[s.avatar, { backgroundColor: color + '22' }]}>
                        <Text style={[s.avatarText, { color: t.TEXT }]}>{member.name[0]}</Text>
                    </View>
                    <View style={[
                        s.readDot,
                        { backgroundColor: doneToday ? SUCCESS_GREEN : IDLE_GRAY },
                    ]} />
                </View>
                {/* Info */}
                <View style={s.memberInfo}>
                    <View style={s.memberTitleRow}>
                        <Text numberOfLines={1} style={[s.memberName, member.isMe && { color: t.ACC }]}>
                            {member.name}{member.isMe ? ' (我)' : ''}
                        </Text>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                            <View style={s.streakChip}>
                                <AppIcon name="flame" size={11} color={t.SUB} filled />
                                <Text style={s.streakChipText}>{member.streak}天</Text>
                            </View>
                            <InteractionButtons
                                member={member}
                                inviteCode={inviteCode}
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
                <Text style={{ fontWeight: '600' }}>{activity.user}</Text> 剛讀完了第 <Text style={{ color: t.ACC, fontWeight: '600' }}>{activity.day}</Text> 天的進度
            </Text>
            <Text style={s.activityTime}>{timeStr}</Text>
        </View>
    );
}

// ── Perfect Week Badge ────────────────────────────────────────────────────────
function PerfectWeekBadge({ t, s }: { t: ThemeColors; s: any }) {
    return (
        <View style={s.perfectWeekBadge}>
            <AppIcon name="star" color={t.SUB} size={16} filled />
            <Text style={s.perfectWeekText}>今日全隊完成</Text>
            <AppIcon name="star" color={t.SUB} size={16} filled />
        </View>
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
        if (!teamName.trim()) { alertDialog('請填寫團隊名稱'); return; }
        await createTeam(teamName.trim());
    }

    async function handleJoin() {
        if (!code.trim()) { alertDialog('請填寫邀請碼'); return; }
        await joinTeam(code.trim().toUpperCase());
    }

    if (mode === 'choose') return (
        <View style={s.setupWrap}>
            <FadeUp delay={0}>
                <View style={s.setupHero}>
                    <EditorialImage source={EDITORIAL.shared} style={{ width: '100%', height: 156, borderRadius: 12, marginBottom: 12 }} resizeMode="cover" />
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
                <TouchableOpacity onPress={() => setMode('choose')} style={s.backLink} accessibilityRole="button" accessibilityLabel="返回">
                    <AppIcon name="chevron-left" size={15} color={t.ACC} strokeWidth={2.2} />
                    <Text style={s.backLinkText}>返回</Text>
                </TouchableOpacity>
                <Text style={s.setupFormTitle}>建立團隊</Text>
                <View style={[s.inputCard, lifted]}>
                    <Text style={s.inputLabel}>團隊名稱</Text>
                    <TextInput value={teamName} onChangeText={setTeamName}
                        placeholder="例如：靈光讀書會" placeholderTextColor={t.MUTED}
                        style={s.input} maxLength={20} />
                </View>
                {error && <Text style={s.errorText} accessibilityRole="alert">{error}</Text>}
                <TouchableOpacity onPress={handleCreate} disabled={loading} style={[s.primaryBtn, { marginTop: 24, opacity: loading ? 0.7 : 1 }]} activeOpacity={0.85}>
                    <Text style={s.primaryBtnText}>{loading ? '建立中...' : '建立並取得邀請碼'}</Text>
                </TouchableOpacity>
            </FadeUp>
        </View>
    );

    return ( // join
        <View style={s.setupWrap}>
            <FadeUp>
                <TouchableOpacity onPress={() => setMode('choose')} style={s.backLink} accessibilityRole="button" accessibilityLabel="返回">
                    <AppIcon name="chevron-left" size={15} color={t.ACC} strokeWidth={2.2} />
                    <Text style={s.backLinkText}>返回</Text>
                </TouchableOpacity>
                <Text style={s.setupFormTitle}>加入團隊</Text>
                <View style={[s.inputCard, lifted]}>
                    <Text style={s.inputLabel}>邀請碼（6位）</Text>
                    <TextInput value={code} onChangeText={t => setCode(t.toUpperCase())}
                        placeholder="例如：A1B2C3" placeholderTextColor={t.MUTED}
                        style={[s.input, { letterSpacing: 4, fontSize: 18, fontWeight: '600' }]}
                        maxLength={6} autoCapitalize="characters" />
                </View>
                {error && <Text style={s.errorText} accessibilityRole="alert">{error}</Text>}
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
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        refreshTeam(); // refresh on mount
    }, []);

    // ── Perfect week detection: all members done today ─────────────────────
    const allDoneToday = members.length > 0 && members.every(m => m.doneToday ?? false);

    async function copyCode() {
        if (!inviteCode) return;
        await Clipboard.setStringAsync(inviteCode);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    }

    async function shareCode() {
        if (!inviteCode) return;
        const message = `加入我的讀經小組「${teamName}」！\n邀請碼：${inviteCode}\n開啟 BibleDaily 並輸入邀請碼即可加入`;
        try {
            if (Platform.OS === 'web') {
                if (typeof navigator !== 'undefined' && navigator.share) {
                    await navigator.share({ title: '邀請你加入讀經小組', text: message });
                    return;
                }
                await Clipboard.setStringAsync(message);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
                alertDialog('邀請訊息已複製', '貼到 LINE 或其他通訊軟體，傳給朋友即可加入。');
                return;
            }
            await Share.share({ message, title: '邀請你加入讀經小組' });
        } catch (error) {
            if ((error as { name?: string })?.name !== 'AbortError') {
                await Clipboard.setStringAsync(message).catch(() => { });
                alertDialog('邀請訊息已複製', '貼到通訊軟體傳給朋友即可加入。');
            }
        }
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
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                <Text style={s.teamName}>{teamName}</Text>
                                {loading && <ActivityIndicator size="small" color={t.ACC} />}
                            </View>
                            <Text style={s.memberCount}>{members.length} 位成員</Text>
                        </View>
                    </View>
                    {/* Invite code row */}
                    <View style={s.inviteRow}>
                        <TouchableOpacity onPress={copyCode} style={[s.codeChip, { flex: 1 }]} activeOpacity={0.75} accessibilityRole="button" accessibilityLabel={`複製邀請碼 ${inviteCode}`}>
                            <Text style={s.codeLabel}>邀請碼</Text>
                            <Text style={s.codeValue}>{inviteCode}</Text>
                            <AppIcon name="copy" size={14} color={t.ACC} />
                            {copied && <Text style={s.copiedText}>已複製</Text>}
                        </TouchableOpacity>
                        <TouchableOpacity onPress={shareCode} style={[s.shareBtn, { backgroundColor: t.ACC }]} activeOpacity={0.85} accessibilityRole="button" accessibilityLabel="分享團隊邀請碼">
                            <Text style={s.shareBtnText}>分享</Text>
                            <AppIcon name="external" size={14} color={t.ON_ACC} />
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
                    <AppIcon name="trophy" color={t.ACC} size={19} filled />
                    <Text style={s.sectionTitle}>排行榜</Text>
                    <View style={{ flex: 1 }} />
                    {/* Today's read status summary */}
                    <View style={s.todayStatusRow}>
                        {members.map((m, i) => {
                            const done = m.doneToday ?? false;
                            return (
                                <View key={m.id} style={[
                                    s.todayDot,
                                    { backgroundColor: done ? SUCCESS_GREEN : IDLE_GRAY },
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
                <TouchableOpacity onPress={() => confirmDialog({
                    title: '離開團隊',
                    message: '確定要離開這個讀經小組嗎？',
                    confirmText: '離開',
                    destructive: true,
                    onConfirm: () => { void leaveTeam(); },
                })} style={s.leaveBtn} activeOpacity={0.75} accessibilityRole="button" accessibilityLabel="離開團隊">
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
    const { user, login, loading } = useAuthStore();

    if (!user) {
        return (
            <LinearGradient colors={GRAD as readonly [string, string, ...string[]]} locations={GRAD_LOC} start={GRAD_START} end={GRAD_END} style={s.gradient}>
                <SafeAreaView edges={TAB_CONTENT_EDGES} style={[s.safe, { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 }]}>
                    <EditorialImage source={EDITORIAL.shared} style={{ width: '100%', height: 184, borderRadius: 12 }} resizeMode="cover" />
                    <Text style={[s.setupTitle, { marginTop: 24 }]}>一起讀，走得更遠</Text>
                    <Text style={[s.setupSub, { marginTop: 12, marginBottom: 32 }]}>
                        與朋友分享進度，也分享一路上的領受。
登入 LINE，建立或加入你的讀經小隊。
                    </Text>
                    <TouchableOpacity onPress={login} disabled={loading} style={[s.primaryBtn, { width: '100%', shadowColor: ACC, opacity: loading ? 0.65 : 1 }]} activeOpacity={0.85} accessibilityRole="button" accessibilityLabel="使用 LINE 登入">
                        <Text style={s.primaryBtnText}>{loading ? '登入中...' : '使用 LINE 登入'}</Text>
                    </TouchableOpacity>
                </SafeAreaView>
            </LinearGradient>
        );
    }

    return (
        <LinearGradient colors={[...GRAD] as [string, string, ...string[]]} locations={GRAD_LOC} start={GRAD_START} end={GRAD_END} style={s.gradient}>
            <SafeAreaView edges={TAB_CONTENT_EDGES} style={s.safe}>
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
    pageTitle: { fontSize: 25, fontWeight: '600', color: t.TEXT, paddingHorizontal: 24, paddingTop: 26, paddingBottom: 24 },

    // Setup
    setupWrap: { flex: 1, paddingHorizontal: 24, paddingTop: 8 },
    setupHero: { alignItems: 'center', gap: 12, paddingVertical: 32 },
    setupTitle: {
        fontSize: 25, fontWeight: '600', color: t.TEXT, letterSpacing: -0.5,

    },
    setupSub: { fontSize: 14, color: t.SUB, textAlign: 'center', lineHeight: 22 },
    emptyHeroIcon: { width: 88, height: 88, borderRadius: 44, backgroundColor: t.ACCL, alignItems: 'center', justifyContent: 'center' },
    primaryBtn: {
        backgroundColor: t.ACC, borderRadius: 12, paddingVertical: 18,
        alignItems: 'center',
        shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0, shadowRadius: 16, elevation: 0,
    },
    primaryBtnText: { color: t.ON_ACC, fontSize: 16, fontWeight: '600' },
    secondaryBtn: { marginTop: 12, backgroundColor: t.CARD, borderRadius: 12, paddingVertical: 18, alignItems: 'center' },
    secondaryBtnText: { color: t.TEXT, fontSize: 16, fontWeight: '700' },
    backLink: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 8, marginBottom: 8 },
    backLinkText: { fontSize: 15, color: t.ACC, fontWeight: '600' },
    setupFormTitle: { fontSize: 22, fontWeight: '600', color: t.TEXT, marginBottom: 16 },
    inputCard: { backgroundColor: t.CARD, borderRadius: 16, paddingHorizontal: 18, paddingVertical: 16, gap: 8 },
    inputLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 1.5, textTransform: 'uppercase', color: t.MUTED },
    input: { fontSize: 16, color: t.TEXT, fontWeight: '600', paddingVertical: 4 },
    errorText: { color: '#DC2626', fontSize: 13, fontWeight: '600', lineHeight: 19, marginTop: 10 },

    // Dashboard
    dashScroll: { paddingHorizontal: 24, gap: 18, paddingTop: 4, paddingBottom: 32 },
    card: { backgroundColor: t.CARD, borderRadius: 12, padding: 20 },
    teamHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
    teamName: { fontSize: 20, fontWeight: '600', color: t.TEXT },
    memberCount: { fontSize: 12, color: t.MUTED, fontWeight: '600', marginTop: 2 },
    codeChip: {
        backgroundColor: t.ACCL, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10,
        flexDirection: 'row', alignItems: 'center', gap: 8,
    },
    codeLabel: { fontSize: 11, fontWeight: '700', color: t.ACC, letterSpacing: 1 },
    codeValue: { fontSize: 15, fontWeight: '600', color: t.ACC, letterSpacing: 3, flex: 1 },
    copiedText: { fontSize: 11, color: t.ACC, fontWeight: '700' },
    inviteRow: { flexDirection: 'row', gap: 10, marginTop: 14, alignItems: 'center' },
    shareBtn: { flexDirection: 'row', gap: 6, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, alignItems: 'center', justifyContent: 'center' },
    shareBtnText: { color: t.ON_ACC, fontSize: 13, fontWeight: '600' },

    statsRow: { flexDirection: 'row', gap: 10 },
    statCard: { flex: 1, backgroundColor: t.CARD, borderRadius: 16, paddingVertical: 14, alignItems: 'center', gap: 4 },
    statValue: { fontSize: 15, fontWeight: '600', color: t.TEXT },
    statLabel: { fontSize: 11, fontWeight: '600', color: t.MUTED },

    sectionHead: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 },
    sectionTitle: { fontSize: 15, fontWeight: '600', color: t.TEXT },

    memberCard: { backgroundColor: t.CARD, borderRadius: 12, padding: 16, marginBottom: 8 },
    memberRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    rankBadge: { width: 28, height: 28, borderRadius: 8, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
    rankText: { fontSize: 12, fontWeight: '600' },
    avatar: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    avatarText: { fontSize: 18, fontWeight: '600' },
    readDot: {
        position: 'absolute', bottom: -2, right: -2,
        width: 12, height: 12, borderRadius: 6,
        borderWidth: 2, borderColor: t.CARD,
    },
    memberInfo: { flex: 1, gap: 4, minWidth: 0 },
    memberTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
    memberName: { flexShrink: 1, minWidth: 0, fontSize: 15, fontWeight: '600', color: t.TEXT },
    streakChip: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: t.ACCL, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
    streakChipText: { fontSize: 11, fontWeight: '700', color: t.SUB },
    memberDay: { fontSize: 11, color: t.MUTED, fontWeight: '600' },
    barTrack: { height: 5, backgroundColor: t.BORDER, borderRadius: 3, overflow: 'hidden' },
    barFill: { height: 5, borderRadius: 3 },

    // Interactions
    nudgeBtn: {
        flexDirection: 'row', alignItems: 'center', gap: 4,
        borderRadius: 8, borderWidth: 1,
        paddingHorizontal: 8, paddingVertical: 4,
    },
    nudgeBtnText: { fontSize: 11, fontWeight: '600' },
    miniInterBtn: {
        backgroundColor: t.BORDER, borderWidth: 1, borderColor: t.BORDER,
        borderRadius: 8, paddingHorizontal: 6, paddingVertical: 4,
        alignItems: 'center', justifyContent: 'center',
    },
    reactedPill: {
        backgroundColor: t.ACCL, borderColor: t.BORDER, borderWidth: 1,
        borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4,
    },
    reactedPillText: {
        color: t.SUB, fontSize: 11, fontWeight: '600'
    },

    // Today dot row in section header
    todayStatusRow: { flexDirection: 'row', gap: 5, alignItems: 'center' },
    todayDot: { width: 8, height: 8, borderRadius: 4 },

    // Perfect week badge
    perfectWeekBadge: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
        backgroundColor: t.ACCL,
        borderRadius: 12, paddingVertical: 14, paddingHorizontal: 24,
        borderWidth: 1.5, borderColor: t.BORDER,
    },
    perfectWeekText: { fontSize: 16, fontWeight: '600', color: t.SUB, letterSpacing: -0.3 },

    leaveBtn: {
        marginTop: 8, padding: 16, borderRadius: 16, alignItems: 'center',
        backgroundColor: t.DANGER_BG,
    },
    leaveBtnText: { color: t.DANGER, fontSize: 14, fontWeight: '700' },

    // Activity
    activityCard: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, paddingHorizontal: 4, gap: 10 },
    activityDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: t.ACC },
    activityText: { flex: 1, fontSize: 13, color: t.TEXT },
    activityTime: { fontSize: 11, color: t.MUTED, fontWeight: '500' },
    activityDivider: { height: 1, backgroundColor: t.BORDER, marginHorizontal: 4 },
});
