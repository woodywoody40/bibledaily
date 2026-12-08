import { View } from 'react-native';
import { Text } from './ReadableText';
import { useTheme } from '../store/useThemeStore';
export default function ReminderSettings() { const t = useTheme(); return <View style={{ paddingVertical: 20 }}><Text style={{ color: t.SUB }}>請使用加到主畫面的網頁 App 設定每日提醒。</Text></View>; }
