import { Text } from '../src/components/ReadableText';
import { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Image, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { useTheme } from '../src/store/useThemeStore';
import EditorialImage from '../src/components/EditorialImage';
import { EDITORIAL } from '../src/constants/editorial';
import AppIcon, { type AppIconName } from '../src/components/AppIcon';
import BrandMark from '../src/components/BrandMark';

const ONBOARDING_KEY = 'bibledaily_onboarding_done';
export async function hasSeenOnboarding(): Promise<boolean> {
    return (await AsyncStorage.getItem(ONBOARDING_KEY)) === 'true';
}
export async function markOnboardingDone(): Promise<void> {
    await AsyncStorage.setItem(ONBOARDING_KEY, 'true');
}

const SLIDES: { title: string; description: string; icon: AppIconName }[] = [
    { title: '給每天，一段安靜的時間。', description: '一天一點，慢慢讀完聖經。\n每日閱讀計畫已為你安排好，\n從今天的第一段經文開始。', icon: 'book-open' },
    { title: '小小的堅持，也值得記得。', description: '把每一次閱讀留在日曆上。\n不急著追趕，用自己的步調，\n讓話語慢慢走進生活。', icon: 'calendar-check' },
    { title: '這一段路，可以一起走。', description: '邀請朋友成為讀經小隊。\n一起閱讀、分享進度，\n在彼此的陪伴裡持續前行。', icon: 'users' },
];

export default function OnboardingScreen() {
    const theme = useTheme();
    const router = useRouter();
    const [current, setCurrent] = useState(0);
    const slide = SLIDES[current];
    async function finish() {
        try { await markOnboardingDone(); } catch { /* Reading remains available if storage is unavailable. */ }
        router.replace('/(tabs)/');
    }
    return (
        <SafeAreaView style={[styles.safe, { backgroundColor: theme.BG }]}>
            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                <View style={styles.brand}><BrandMark size={26} color={theme.TEXT} /><Text style={[styles.brandText, { color: theme.TEXT }]}>每日讀經</Text></View>
                <EditorialImage source={current === 2 ? EDITORIAL.shared : current === 1 ? EDITORIAL.water : theme.SCHEME === 'dark' ? EDITORIAL.night : EDITORIAL.morning} style={styles.photo} resizeMode="cover" />
                <View style={styles.copy}>
                    <AppIcon name={slide.icon} size={26} color={theme.SUB} strokeWidth={1.5} />
                    <Text accessibilityRole="header" style={[styles.title, { color: theme.TEXT }]}>{slide.title}</Text>
                    <Text style={[styles.description, { color: theme.SUB }]}>{slide.description}</Text>
                </View>
                <View style={styles.footer}>
                    <View style={styles.dots}>{SLIDES.map((_, index) => <TouchableOpacity key={index} onPress={() => setCurrent(index)} accessibilityRole="button" accessibilityLabel={`第 ${index + 1} 頁介紹`} accessibilityState={{ selected: current === index }} style={styles.dotTarget}><View style={[styles.dot, { backgroundColor: index === current ? theme.ACC : theme.BORDER, width: index === current ? 20 : 5 }]} /></TouchableOpacity>)}</View>
                    <TouchableOpacity onPress={() => current === SLIDES.length - 1 ? void finish() : setCurrent(current + 1)} style={[styles.primary, { backgroundColor: theme.ACC }]} activeOpacity={0.82} accessibilityRole="button" accessibilityLabel={current === SLIDES.length - 1 ? '完成介紹並開始使用' : '下一個介紹頁面'}>
                        <Text style={[styles.primaryText, { color: theme.ON_ACC }]}>{current === SLIDES.length - 1 ? '開始我的讀經旅程' : '繼續'}</Text><AppIcon name="arrow-right" size={18} color={theme.ON_ACC} />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={finish} style={styles.skip} accessibilityRole="button" accessibilityLabel="跳過介紹"><Text style={[styles.skipText, { color: theme.MUTED }]}>直接開始閱讀</Text></TouchableOpacity>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1 },
    content: { flexGrow: 1, paddingHorizontal: 28, paddingTop: 26, paddingBottom: 20 },
    brand: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 28 },
    brandText: { fontSize: 15, fontWeight: '600', letterSpacing: 1 },
    photo: { width: '100%', height: 210, borderRadius: 12 },
    copy: { paddingTop: 32, paddingBottom: 22, gap: 18 },
    title: { fontSize: 26, lineHeight: 39, fontWeight: '600' },
    description: { fontSize: 15, lineHeight: 28 },
    footer: { marginTop: 'auto', paddingTop: 12 },
    dots: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
    dotTarget: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
    dot: { height: 5, borderRadius: 3 },
    primary: { minHeight: 52, borderRadius: 12, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 12, paddingHorizontal: 16, paddingVertical: 14 },
    primaryText: { fontSize: 15, fontWeight: '600', color: '#FFFFFF' },
    skip: { minHeight: 48, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
    skipText: { fontSize: 13 },
});
