import { Text } from './ReadableText';
import { useEffect, useState } from 'react';
import { StyleSheet, TouchableOpacity, View, type ViewStyle } from 'react-native';
import { usePathname, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AppIcon from './AppIcon';
import BrandMark from './BrandMark';
import { useTheme } from '../store/useThemeStore';
import { isIosDevice, isEmbeddedBrowser, showInstallBanner } from '../utils/installGuide';

const DISMISS_KEY = 'bibledaily-pwa-install-dismissed';

type InstallPromptEvent = Event & {
    prompt: () => Promise<void>;
    userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

type PromptMode = 'hidden' | 'prompt' | 'ios';

export default function PwaInstallPrompt() {
    const theme = useTheme();
    const insets = useSafeAreaInsets();
    const pathname = usePathname();
    const router = useRouter();
    const [mode, setMode] = useState<PromptMode>('hidden');
    const [installEvent, setInstallEvent] = useState<InstallPromptEvent | null>(null);
    const [inAppBrowser, setInAppBrowser] = useState(false);

    useEffect(() => {
        if (typeof window === 'undefined') return;

        const standalone =
            window.matchMedia('(display-mode: standalone)').matches ||
            (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
        if (standalone) return;

        try {
            if (window.localStorage.getItem(DISMISS_KEY) === '1') return;
        } catch (_) { /* private mode */ }

        const onBeforeInstall = (event: Event) => {
            event.preventDefault();
            setInstallEvent(event as InstallPromptEvent);
            setMode('prompt');
        };
        const onInstalled = () => {
            setInstallEvent(null);
            setMode('hidden');
        };

        window.addEventListener('beforeinstallprompt', onBeforeInstall);
        window.addEventListener('appinstalled', onInstalled);

        const ua = window.navigator.userAgent;
        const isIos = isIosDevice(window.navigator);
        setInAppBrowser(isEmbeddedBrowser(ua));

        // iOS uses a manual guide, including Safari hand-off from LINE / other browsers.
        const iosTimer = isIos
            ? setTimeout(() => setMode((current) => current === 'hidden' ? 'ios' : current), 6000)
            : null;

        return () => {
            window.removeEventListener('beforeinstallprompt', onBeforeInstall);
            window.removeEventListener('appinstalled', onInstalled);
            if (iosTimer) clearTimeout(iosTimer);
        };
    }, []);

    if (mode === 'hidden' || !showInstallBanner(pathname ?? '')) {
        return null;
    }

    function dismiss() {
        setMode('hidden');
        try {
            window.localStorage.setItem(DISMISS_KEY, '1');
        } catch (_) { /* private mode */ }
    }

    async function install() {
        if (!installEvent) return;
        try {
            await installEvent.prompt();
            const choice = await installEvent.userChoice;
            if (choice.outcome === 'dismissed') dismiss();
            else setMode('hidden');
        } catch (_) {
            dismiss();
        }
    }

    const isIos = mode === 'ios';

    function showIosHelp() {
        router.push('/install');
    }

    return (
        <View style={[styles.wrap, { bottom: 84 + insets.bottom }]} pointerEvents="box-none">
            <View style={[styles.card, { backgroundColor: theme.CARD, borderColor: theme.BORDER }]}>
                <View style={[styles.iconWrap, { backgroundColor: theme.ACCL }]}>
                    {isIos ? <AppIcon name="share" size={22} color={theme.ACC} /> : <BrandMark size={24} color={theme.ACC} />}
                </View>

                <Text numberOfLines={1} style={[styles.title, { color: theme.TEXT }]}>
                    {isIos ? inAppBrowser ? '先用 Safari 開啟' : '加到主畫面' : '安裝每日讀經'}
                </Text>

                <TouchableOpacity
                    onPress={isIos ? showIosHelp : install}
                    style={[styles.installBtn, { backgroundColor: theme.ACC }]}
                    activeOpacity={0.85}
                    accessibilityRole="button"
                    accessibilityLabel={isIos ? '查看 iPhone 安裝教學' : '安裝每日讀經'}
                >
                    <Text style={[styles.installText, { color: theme.ON_ACC }]}>{isIos ? '教學' : '安裝'}</Text>
                </TouchableOpacity>

                <TouchableOpacity
                    onPress={dismiss}
                    style={styles.closeBtn}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel="關閉安裝提示"
                >
                    <AppIcon name="x" size={15} color={theme.MUTED} />
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    wrap: {
        position: 'fixed',
        left: 12,
        right: 12,
        zIndex: 9999,
        alignItems: 'center',
    } as unknown as ViewStyle,
    card: {
        width: '100%',
        maxWidth: 430,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        paddingHorizontal: 12,
        paddingVertical: 9,
        borderRadius: 16,
        borderWidth: 1,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0,
        shadowRadius: 20,
        elevation: 0,
    },
    iconWrap: {
        width: 34,
        height: 34,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
    },
    title: { flex: 1, fontSize: 14, fontWeight: '600' },
    installBtn: { borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8 },
    installText: { color: '#fff', fontSize: 13, fontWeight: '600' },
    closeBtn: { width: 24, height: 24, alignItems: 'center', justifyContent: 'center' },
});
