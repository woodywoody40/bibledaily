import { useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAuthStore } from '../src/services/auth';

export default function AuthCallback() {
    const { token, error } = useLocalSearchParams<{ token?: string; error?: string }>();
    const router = useRouter();
    const { login } = useAuthStore();

    useEffect(() => {
        // This file exists solely to catch the deep link from deep link redirects
        // like /--/auth or bibledaliy://auth, preventing the "Unmatched Route" error.

        // In most cases, WebBrowser.openAuthSessionAsync already intercepts the redirect
        // and resolves the promise in auth.ts. But if Expo Router catches it first,
        // we just quietly send the user back to the index page.

        // If we want to handle the token here directly (alternative to WebBrowser catching),
        // we could, but our current flow handles it in auth.ts.

        // Give WebBrowser a tiny moment to process the return, then navigate back home
        const timer = setTimeout(() => {
            if (router.canGoBack()) {
                router.back();
            } else {
                router.replace('/(tabs)/');
            }
        }, 100);

        return () => clearTimeout(timer);
    }, [router]);

    return (
        <View style={styles.container}>
            <ActivityIndicator size="large" color="#C21E3C" />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#0a0a0a',
        alignItems: 'center',
        justifyContent: 'center',
    },
});
