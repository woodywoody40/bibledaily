import { Text } from '../src/components/ReadableText';
import { useEffect, useState } from 'react';
import { View, TouchableOpacity, ActivityIndicator, StyleSheet, Platform } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAuthStore } from '../src/services/auth';
import { useTheme } from '../src/store/useThemeStore';

function clearWebTokenHash(): void {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    if (!window.location.hash) return;
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
}

// Capture and strip the callback fragment before the router initialises.
// Expo Router can briefly restore its initial path (including the hash), so
// the effect below also clears it after the first navigation settles.
const initialWebToken = (() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return undefined;
    const hash = new URLSearchParams(window.location.hash.slice(1));
    const token = hash.get('token') ?? undefined;
    clearWebTokenHash();
    return token;
})();

export default function AuthCallback() {
    const theme = useTheme();
    const { token: tokenParam, error: errorParam } = useLocalSearchParams<{
        token?: string | string[];
        error?: string | string[];
    }>();
    const router = useRouter();
    const completeLogin = useAuthStore(s => s.completeLogin);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        let cancelled = false;
        clearWebTokenHash();
        const clearTimer = setTimeout(clearWebTokenHash, 100);

        const token = initialWebToken ?? (Array.isArray(tokenParam) ? tokenParam[0] : tokenParam);
        const error = Array.isArray(errorParam) ? errorParam[0] : errorParam;

        (async () => {
            if (token) {
                try {
                    const ok = await completeLogin(token);
                    if (!ok) throw new Error('login_failed');
                } catch {
                    if (!cancelled) setFailed(true);
                    return;
                }
            } else if (error) {
                if (!cancelled) setFailed(true);
                return;
            }

            if (!cancelled) router.replace('/(tabs)/');
        })();

        return () => {
            cancelled = true;
            clearTimeout(clearTimer);
        };
    }, [completeLogin, errorParam, router, tokenParam]);

    if (failed) {
        return (
            <View style={[styles.container, { backgroundColor: theme.BG }]}>
                <View style={[styles.errorCard, { backgroundColor: theme.CARD, borderColor: theme.BORDER }]}>
                    <Text style={[styles.errorTitle, { color: theme.TEXT }]}>登入失敗</Text>
                    <Text style={[styles.errorBody, { color: theme.SUB }]}>無法完成 LINE 登入，請回到首頁重新嘗試。</Text>
                    <TouchableOpacity
                        onPress={() => router.replace('/(tabs)/')}
                        style={[styles.retryButton, { backgroundColor: theme.ACC }]}
                        activeOpacity={0.85}
                        accessibilityRole="button"
                        accessibilityLabel="回到首頁重新登入"
                    >
                        <Text style={[styles.retryText, { color: theme.ON_ACC }]}>回到首頁</Text>
                    </TouchableOpacity>
                </View>
            </View>
        );
    }

    return (
        <View style={[styles.container, { backgroundColor: theme.BG }]}>
            <ActivityIndicator size="large" color={theme.ACC} />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    errorCard: {
        maxWidth: 320,
        width: '86%',
        padding: 28,
        borderRadius: 12,
        borderWidth: 1,
        alignItems: 'center',
    },
    errorTitle: {
        fontSize: 20,
        fontWeight: '600',
        marginBottom: 12,
    },
    errorBody: {
        fontSize: 15,
        lineHeight: 22,
        textAlign: 'center',
        marginBottom: 24,
    },
    retryButton: {
        borderRadius: 12,
        paddingHorizontal: 24,
        paddingVertical: 12,
        minHeight: 44,
        justifyContent: 'center',
    },
    retryText: {
        color: '#fff',
        fontSize: 15,
        fontWeight: '600',
    },
});
