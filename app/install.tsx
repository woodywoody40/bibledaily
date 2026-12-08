import { Text } from '../src/components/ReadableText';
import { useMemo, useState } from 'react';
import { Image, Linking, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import AppIcon, { type AppIconName } from '../src/components/AppIcon';
import { useTheme, type ThemeColors } from '../src/store/useThemeStore';
import { APPLE_INSTALL_HELP, INSTALL_SITE_URL } from '../src/utils/installGuide';

const STEPS: { title: string; body: string; icon: AppIconName; action: string }[] = [
    { title: '先用 Safari 開啟', body: '在 iPhone 或 iPad 的 Safari 開啟每日讀經。如果從 LINE、IG 或其他 App 進來，先用右上角選單在 Safari 開啟，或複製下方網址貼到 Safari。', icon: 'external', action: 'Safari' },
    { title: '打開分享選單', body: '點一下「分享」圖示。依 Safari 的版面，它可能在上方、下方，或藏在「更多」選單裡。', icon: 'share', action: '分享' },
    { title: '選「加入主畫面」', body: '在分享選單往下找「加入主畫面」。若沒看到，可以在選單底部的「編輯動作」找找。', icon: 'plus-square', action: '加入主畫面' },
    { title: '確認名稱，點「加入」', body: '名稱保留「每日讀經」。若出現以網頁 App 開啟的選項，請保持開啟，再點「加入」。之後就能從主畫面的書本圖示打開。', icon: 'check', action: '加入' },
];

export default function InstallGuideScreen() {
    const theme = useTheme();
    const s = useMemo(() => styles(theme), [theme]);
    const router = useRouter();
    const [copyState, setCopyState] = useState('');
    async function copyUrl() {
        try { await Clipboard.setStringAsync(INSTALL_SITE_URL); setCopyState('網址已複製，請貼到 Safari 開啟。'); }
        catch { setCopyState('請長按上方網址，選擇複製，再貼到 Safari。'); }
    }
    return <SafeAreaView style={s.safe}>
        <View style={s.header}>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel="返回上一頁" onPress={() => router.canGoBack() ? router.back() : router.replace('/(tabs)/profile')} style={s.back}>
                <AppIcon name="chevron-left" size={23} color={theme.TEXT} />
            </TouchableOpacity>
            <Text accessibilityRole="header" style={s.headerTitle}>加到主畫面</Text><View style={s.back} />
        </View>
        <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
            <View style={s.intro}>
                <Image source={require('../web/icons/apple-touch-icon.png')} style={s.logo} accessibilityLabel="每日讀經晨光聖經圖示" />
                <View style={{ flex: 1, gap: 7 }}>
                    <Text style={s.title}>讓讀經，離你更近一點。</Text>
                    <Text style={s.body}>iPhone／iPad 安裝教學{ '\n' }加到主畫面，下次點圖示就能開始。</Text>
                </View>
            </View>
            <View style={s.urlSection}>
                <Text selectable style={s.url}>{INSTALL_SITE_URL}</Text>
                <TouchableOpacity style={s.copy} accessibilityRole="button" accessibilityLabel="複製每日讀經網址" onPress={copyUrl}>
                    <AppIcon name="copy" size={16} color={theme.TEXT} /><Text style={s.copyText}>複製網址</Text>
                </TouchableOpacity>
            </View>
            {!!copyState && <Text accessibilityLiveRegion="polite" style={s.body}>{copyState}</Text>}
            {STEPS.map((step, index) => <View key={step.title} style={s.step}>
                <Text style={s.number}>{index + 1}</Text>
                <View style={{ flex: 1, gap: 12 }}>
                    <Text accessibilityRole="header" style={s.stepTitle}>{step.title}</Text>
                    <Text style={s.body}>{step.body}</Text>
                    <View style={s.action}><AppIcon name={step.icon} size={22} color={theme.TEXT} /><Text style={s.actionText}>{step.action}</Text></View>
                </View>
            </View>)}
            <View style={s.note}>
                <Text style={s.stepTitle}>原本的圖示沒有更新？</Text>
                <Text style={s.body}>先在 Safari 重新開啟這個網站，再依上方步驟加入。請先保留原有捷徑，確認新圖示與閱讀紀錄正常後，再自行整理舊捷徑。</Text>
            </View>
            <TouchableOpacity accessibilityRole="link" accessibilityLabel="查看 Apple 官方加入主畫面說明" onPress={() => void Linking.openURL(APPLE_INSTALL_HELP)} style={s.source}>
                <Text style={s.copyText}>Apple 官方說明</Text><AppIcon name="external" size={15} color={theme.SUB} />
            </TouchableOpacity>
        </ScrollView>
    </SafeAreaView>;
}

const styles = (t: ThemeColors) => StyleSheet.create({
    safe: { flex: 1, backgroundColor: t.BG },
    header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, borderBottomWidth: 1, borderColor: t.BORDER },
    back: { width: 48, height: 48, justifyContent: 'center' }, headerTitle: { flex: 1, textAlign: 'center', fontSize: 18, fontWeight: '600', color: t.TEXT },
    content: { padding: 24, paddingBottom: 36 },
    intro: { flexDirection: 'row', alignItems: 'center', gap: 18, marginBottom: 24 }, logo: { width: 64, height: 64, borderRadius: 14 },
    title: { fontSize: 20, lineHeight: 29, fontWeight: '600', color: t.TEXT }, body: { fontSize: 16, lineHeight: 26, color: t.SUB },
    urlSection: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingVertical: 12, borderTopWidth: 1, borderBottomWidth: 1, borderColor: t.BORDER },
    url: { fontSize: 14, color: t.TEXT, lineHeight: 22, flexShrink: 1 }, copy: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 7 }, copyText: { fontSize: 13, color: t.SUB },
    step: { flexDirection: 'row', gap: 14, paddingVertical: 24, borderBottomWidth: 1, borderColor: t.BORDER },
    number: { fontSize: 18, lineHeight: 27, fontWeight: '500', color: t.MUTED, minWidth: 20 }, stepTitle: { fontSize: 16, lineHeight: 25, color: t.TEXT, fontWeight: '600' },
    action: { alignSelf: 'flex-start', flexDirection: 'row', gap: 12, alignItems: 'center', backgroundColor: t.ACCL, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 12 }, actionText: { fontSize: 14, color: t.TEXT },
    note: { gap: 10, marginTop: 26 }, source: { flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 48, marginTop: 12 },
});
