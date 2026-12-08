import { Text } from './ReadableText';
import { Platform, TouchableOpacity, View } from 'react-native';
import { useBibleStore } from '../store/useBibleStore';
import { useDeviceStatusStore } from '../store/useDeviceStatusStore';
import { useAuthStore } from '../services/auth';
import { useTheme } from '../store/useThemeStore';
import { readingStatusText } from '../utils/readingStatus';

export default function ReadingStatus({ compact = false, day }: { compact?: boolean; day?: number }) {
    const theme = useTheme();
    const bible = useBibleStore();
    const device = useDeviceStatusStore();
    const user = useAuthStore(s => s.user);
    const text = readingStatusText({
        online: device.online, ready: !!device.offlineDays[day ?? bible.currentDay], checking: device.checkingOffline,
        storageError: Object.values(device.storageErrors).some(Boolean), signedIn: !!user,
        pending: bible.pendingSync || bible.pendingReset, syncing: bible.syncing, syncError: bible.syncError, synced: !!bible.lastSyncedAt,
    });
    if (compact) {
        const storageError = Object.values(device.storageErrors).some(Boolean);
        const summary = storageError ? text.progress : user && (bible.pendingSync || bible.pendingReset || bible.syncError) ? '位置已保存・等待同步' : user && bible.syncing ? '位置已保存・同步中' : user && bible.lastSyncedAt ? '位置已保存・已同步' : device.offlineDays[day ?? bible.currentDay] ? '位置已保存・可離線讀' : device.checkingOffline ? '位置已保存・準備經文中' : device.online ? '位置已保存・經文尚未離線備妥' : '位置已保存・目前離線';
        return <View accessibilityLiveRegion="polite"><Text style={{ fontSize: 13, lineHeight: 20, color: storageError ? theme.DANGER : theme.SUB, textAlign: 'center' }}>{summary}</Text></View>;
    }
    return <View accessibilityLiveRegion="polite" style={{ gap: compact ? 2 : 5, paddingVertical: compact ? 0 : 12 }}>
        {Platform.OS === 'web' && <Text style={{ fontSize: compact ? 11 : 12, lineHeight: compact ? 17 : 20, color: theme.SUB, textAlign: compact ? 'center' : 'left' }}>{text.offline}</Text>}
        <Text style={{ fontSize: compact ? 11 : 12, lineHeight: compact ? 17 : 20, color: theme.SUB, textAlign: compact ? 'center' : 'left' }}>{text.progress}</Text>
        {!compact && text.retry && <TouchableOpacity accessibilityRole="button" accessibilityLabel="重新同步完成紀錄" onPress={() => void bible.pullData()} style={{ minHeight: 44, alignSelf: 'flex-start', justifyContent: 'center' }}>
            <Text style={{ fontSize: 13, color: theme.TEXT, textDecorationLine: 'underline' }}>重新同步</Text>
        </TouchableOpacity>}
    </View>;
}
