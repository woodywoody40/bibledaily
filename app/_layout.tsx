import { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View, ActivityIndicator, Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useBibleStore } from '../src/store/useBibleStore';
import { useAuthStore } from '../src/services/auth';
import { useThemeStore, THEMES } from '../src/store/useThemeStore';
import PwaInstallPrompt from '../src/components/PwaInstallPrompt';
import PwaLifecycle from '../src/components/PwaLifecycle';
import { useReaderStore } from '../src/store/useReaderStore';
import { preloadBibleSearch } from '../src/utils/bibleApi';
import { hasSeenOnboarding } from './onboarding';
import { useSettingsStore } from '../src/store/useSettingsStore';
import { useListeningStore } from '../src/store/useListeningStore';
import PushLifecycle from '../src/components/PushLifecycle';
import SeoMetadata from '../src/components/SeoMetadata';
import { WEB_SHELL_MAX_WIDTH } from '../src/utils/responsiveLayout';

export default function RootLayout() {
    const [isReady, setIsReady] = useState(false);
    const [showOnboarding, setShowOnboarding] = useState(false);
    const syncCurrentDay = useBibleStore(s => s.syncCurrentDay);
    const pullData = useBibleStore(s => s.pullData);
    const restoreSession = useAuthStore(s => s.restoreSession);
    const themeType = useThemeStore(s => s.themeType);
    const bgColor = THEMES[themeType].BG;
    const easyRead = useSettingsStore(s => s.easyRead);

    useEffect(() => {
        (async () => {
            // Render from local storage first. Network syncing happens in the
            // background so a slow or offline network never blocks the app.
            const seen = await hasSeenOnboarding();
            await Promise.all([useBibleStore, useReaderStore, useAuthStore, useThemeStore, useSettingsStore, useListeningStore].map(store => store.persist.hasHydrated() ? undefined : store.persist.rehydrate()));
            setShowOnboarding(!seen);
            syncCurrentDay();
            setIsReady(true);

            await restoreSession();
            await pullData();
            syncCurrentDay();

            // Warm the lazy Bible chunk in the background so the reading tab
            // and offline mode are ready without delaying the initial paint.
            setTimeout(() => {
                if (Platform.OS === 'web') {
                    // Warm today's small text file without executing the large lookup bundle.
                    void import('../src/utils/readingPlan').then(({ buildReadingCards }) => {
                        const day = useBibleStore.getState().currentDay;
                        void buildReadingCards(day).catch(() => {});
                        if (day < 365) void buildReadingCards(day + 1).catch(() => {});
                    });
                } else void preloadBibleSearch().catch(() => { });
            }, 4000);
        })();
    }, []);

    // Keep the browser chrome / PWA status bar in sync with the active theme.
    useEffect(() => {
        if (Platform.OS !== 'web' || typeof document === 'undefined') return;
        const meta = document.querySelector('meta[name="theme-color"]') as HTMLMetaElement | null;
        if (meta) meta.content = bgColor;
        document.documentElement.style.backgroundColor = THEMES[themeType].CANVAS;
        document.body.style.backgroundColor = THEMES[themeType].CANVAS;
        document.documentElement.style.setProperty('--app-accent', THEMES[themeType].ACC);
        document.documentElement.style.setProperty('--app-tint', THEMES[themeType].ACCL);
        document.documentElement.style.colorScheme = THEMES[themeType].SCHEME;
        const style = document.getElementById('daily-reading-a11y') ?? document.createElement('style');
        style.id = 'daily-reading-a11y';
        style.textContent = `::selection { background: var(--app-tint); } :focus-visible { outline: 2px solid var(--app-accent) !important; outline-offset: 4px; } input, textarea { caret-color: var(--app-accent); } @media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important; } }`;
        if (!style.parentNode) document.head.appendChild(style);
    }, [bgColor, themeType]);

    useEffect(() => {
        if (Platform.OS !== 'web') return;
        document.body.dataset.easyRead = String(easyRead);
        const style = document.getElementById('easy-read-layout') ?? document.createElement('style');
        style.id = 'easy-read-layout';
        style.textContent = `body[data-easy-read="true"] :is(button, [role="button"], input, select) { min-height:56px; } body[data-easy-read="true"] [role="tab"] { min-height:64px; } body[data-easy-read="true"] :is(input,textarea) { font-size:18px; } body[data-easy-read="true"] [role="button"] { flex-shrink:0; }`;
        if (!style.parentNode) document.head.appendChild(style);
    }, [easyRead]);

    // 啟動時顯示 loading，背景色跟隨主題
    if (!isReady) {
        return (
            <View style={[styles.loading, { backgroundColor: bgColor }]}>
                <ActivityIndicator size="large" color={THEMES[themeType]?.ACC ?? '#424A43'} />
            </View>
        );
    }

    return (
        <SafeAreaProvider>
            <SeoMetadata />
            <View style={[styles.root, { backgroundColor: bgColor }]}>
                <StatusBar style={themeType === 'dark' ? 'light' : 'dark'} />
                <Stack screenOptions={{ headerShown: false }} initialRouteName={showOnboarding ? "onboarding" : "(tabs)"}>
                    <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                    <Stack.Screen name="onboarding" options={{ headerShown: false, animation: 'fade' }} />
                </Stack>
                <PwaInstallPrompt />
                <PwaLifecycle />
                <PushLifecycle />
            </View>
        </SafeAreaProvider>
    );
}

const styles = StyleSheet.create({
    root: { flex: 1, width: '100%', ...(Platform.OS === 'web' ? { maxWidth: WEB_SHELL_MAX_WIDTH, alignSelf: 'center' as const } : {}) },
    loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
