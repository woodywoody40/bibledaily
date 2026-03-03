import { useState, useEffect } from 'react';
import {
    View, Text, StyleSheet, ScrollView, TouchableOpacity,
    Alert, Switch, Platform, Image,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Circle } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useAuthStore } from '../../src/services/auth';
import { useBibleStore } from '../../src/store/useBibleStore';
import { useSettingsStore } from '../../src/store/useSettingsStore';
import { ACC, CARD, TEXT, MUTED, SHD, GRAD, GRAD_LOC, GRAD_START, GRAD_END, SUB } from '../../src/constants/theme';

const lifted = {
    shadowColor: SHD, shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.20, shadowRadius: 36, elevation: 12,
    borderTopWidth: 0.8, borderTopColor: 'rgba(255,255,255,0.95)',
    borderLeftWidth: 0.5, borderLeftColor: 'rgba(255,255,255,0.60)',
    borderRightWidth: 0, borderBottomWidth: 0,
};

function UserIcon({ size = 24, color = MUTED }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
            <Circle cx="12" cy="7" r="4" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
    );
}

function BellIcon({ size = 20, color = MUTED }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
            <Path d="M13.73 21a2 2 0 0 1-3.46 0" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
    );
}

function CalIcon({ size = 20, color = MUTED }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M19 4H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2z" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
            <Path d="M16 2v4M8 2v4M3 10h18" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
    );
}

export default function ProfileScreen() {
    const { user, logout, login } = useAuthStore();
    const { startDate, resetProgress, completedDays, setStartDate } = useBibleStore();
    const { remindersEnabled, remindHour, remindMinute, setRemindersEnabled, setRemindTime } = useSettingsStore();

    const [showTimePicker, setShowTimePicker] = useState(false);
    const [showDatePicker, setShowDatePicker] = useState(false);

    const remindDate = new Date();
    remindDate.setHours(remindHour, remindMinute);

    const startD = new Date(startDate);

    async function handleLogout() {
        Alert.alert('登出', '確定要登出帳號嗎？', [
            { text: '取消', style: 'cancel' },
            { text: '登出', style: 'destructive', onPress: logout },
        ]);
    }

    async function handleReset() {
        Alert.alert('重置進度', '此操作將清除所有讀經記錄，確定要重置嗎？', [
            { text: '取消', style: 'cancel' },
            { text: '確定重置', style: 'destructive', onPress: resetProgress },
        ]);
    }

    return (
        <LinearGradient colors={GRAD} locations={GRAD_LOC} start={GRAD_START} end={GRAD_END} style={styles.gradient}>
            <SafeAreaView style={styles.safe}>
                <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

                    <Text style={styles.pageTitle}>個人設定</Text>

                    {/* User profile section */}
                    <View style={[styles.profileCard, lifted]}>
                        {user ? (
                            <View style={styles.userRow}>
                                <Image source={{ uri: user.avatar }} style={styles.avatar} />
                                <View style={styles.userInfo}>
                                    <Text style={styles.userName}>{user.name}</Text>
                                    <Text style={styles.userSub}>已連讀 {completedDays.length} 章節</Text>
                                </View>
                                <TouchableOpacity onPress={handleLogout} style={styles.logoutBtn}>
                                    <Text style={styles.logoutText}>登出</Text>
                                </TouchableOpacity>
                            </View>
                        ) : (
                            <View style={styles.guestRow}>
                                <View style={styles.guestIcon}>
                                    <UserIcon size={32} color={ACC} />
                                </View>
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.userName}>訪客模式</Text>
                                    <Text style={styles.userSub}>登入後可同步進度至雲端</Text>
                                </View>
                                <TouchableOpacity onPress={login} style={styles.loginBtn}>
                                    <Text style={styles.loginBtnText}>登入</Text>
                                </TouchableOpacity>
                            </View>
                        )}
                    </View>

                    {/* Settings Sections */}
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>通知提醒</Text>
                        <View style={[styles.settingsCard, lifted]}>
                            <View style={styles.settingRow}>
                                <View style={styles.settingLeft}>
                                    <BellIcon color={ACC} />
                                    <Text style={styles.settingLabel}>每日讀經提醒</Text>
                                </View>
                                <Switch value={remindersEnabled} onValueChange={setRemindersEnabled} trackColor={{ true: ACC, false: '#E2E8F0' }} thumbColor={remindersEnabled ? '#fff' : '#CBD5E1'} />
                            </View>
                            <View style={styles.divider} />
                            <TouchableOpacity style={styles.settingRow} onPress={() => setShowTimePicker(true)}>
                                <View style={styles.settingLeft}>
                                    <View style={{ width: 22 }} />
                                    <Text style={styles.settingLabel}>提醒時間</Text>
                                </View>
                                <Text style={styles.settingValue}>
                                    {remindHour.toString().padStart(2, '0')}:
                                    {remindMinute.toString().padStart(2, '0')}
                                </Text>
                            </TouchableOpacity>
                        </View>
                    </View>

                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>閱讀計劃</Text>
                        <View style={[styles.settingsCard, lifted]}>
                            <TouchableOpacity style={styles.settingRow} onPress={() => setShowDatePicker(true)}>
                                <View style={styles.settingLeft}>
                                    <CalIcon color={ACC} />
                                    <Text style={styles.settingLabel}>開始日期</Text>
                                </View>
                                <Text style={styles.settingValue}>{startDate}</Text>
                            </TouchableOpacity>
                            <View style={styles.divider} />
                            <TouchableOpacity style={styles.settingRow} onPress={handleReset}>
                                <View style={styles.settingLeft}>
                                    <View style={{ width: 22, height: 20 }} />
                                    <Text style={[styles.settingLabel, { color: '#DC2626' }]}>重置所有進度</Text>
                                </View>
                            </TouchableOpacity>
                        </View>
                    </View>

                    <Text style={styles.versionText}>BibleDaily v1.0.0</Text>
                </ScrollView>

                {showTimePicker && (
                    <DateTimePicker
                        value={remindDate}
                        mode="time"
                        is24Hour={true}
                        display="default"
                        onChange={(event, date) => {
                            setShowTimePicker(false);
                            if (date) setRemindTime(date.getHours(), date.getMinutes());
                        }}
                    />
                )}

                {showDatePicker && (
                    <DateTimePicker
                        value={startD}
                        mode="date"
                        display="default"
                        onChange={(event, date) => {
                            setShowDatePicker(false);
                            if (date) {
                                const iso = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
                                setStartDate(iso);
                            }
                        }}
                    />
                )}
            </SafeAreaView>
        </LinearGradient>
    );
}

const styles = StyleSheet.create({
    gradient: { flex: 1 },
    safe: { flex: 1 },
    scroll: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 40 },
    pageTitle: {
        fontSize: 22, fontWeight: '800', color: '#fff', textAlign: 'center', paddingVertical: 12,
        textShadowColor: 'rgba(0,0,0,0.12)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 4
    },
    profileCard: { backgroundColor: CARD, borderRadius: 24, padding: 20, marginBottom: 24 },
    userRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
    guestRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
    avatar: { width: 64, height: 64, borderRadius: 32, backgroundColor: '#F1F5F9' },
    guestIcon: { width: 64, height: 64, borderRadius: 32, backgroundColor: '#FFF0F3', alignItems: 'center', justifyContent: 'center' },
    userInfo: { flex: 1 },
    userName: { fontSize: 18, fontWeight: '900', color: TEXT },
    userSub: { fontSize: 13, color: MUTED, marginTop: 2, fontWeight: '500' },
    logoutBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, backgroundColor: '#FEF2F2' },
    logoutText: { fontSize: 13, fontWeight: '700', color: '#DC2626' },
    loginBtn: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12, backgroundColor: ACC },
    loginBtnText: { fontSize: 14, fontWeight: '800', color: '#fff' },

    section: { marginBottom: 24 },
    sectionTitle: { fontSize: 12, fontWeight: '800', color: 'rgba(255,255,255,0.7)', letterSpacing: 1.5, textTransform: 'uppercase', marginLeft: 4, marginBottom: 8 },
    settingsCard: { backgroundColor: CARD, borderRadius: 20, overflow: 'hidden' },
    settingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingVertical: 16 },
    settingLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    settingLabel: { fontSize: 15, fontWeight: '600', color: TEXT },
    settingValue: { fontSize: 14, fontWeight: '700', color: MUTED },
    divider: { height: 1, backgroundColor: '#F1F0F2', marginHorizontal: 18 },
    versionText: { fontSize: 12, color: 'rgba(255,255,255,0.5)', textAlign: 'center', marginTop: 10 },
});
