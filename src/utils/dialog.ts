import { Alert, Platform } from 'react-native';

const isWeb = Platform.OS === 'web' && typeof window !== 'undefined';

export function alertDialog(title: string, message?: string): void {
    if (isWeb) {
        window.alert(message ? `${title}\n\n${message}` : title);
        return;
    }
    Alert.alert(title, message);
}

export function confirmDialog({
    title,
    message,
    confirmText = '確定',
    cancelText = '取消',
    destructive = false,
    onConfirm,
}: {
    title: string;
    message?: string;
    confirmText?: string;
    cancelText?: string;
    destructive?: boolean;
    onConfirm: () => void;
}): void {
    if (isWeb) {
        if (window.confirm(message ? `${title}\n\n${message}` : title)) onConfirm();
        return;
    }
    Alert.alert(title, message, [
        { text: cancelText, style: 'cancel' },
        {
            text: confirmText,
            style: destructive ? 'destructive' : 'default',
            onPress: onConfirm,
        },
    ]);
}
