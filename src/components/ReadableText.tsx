import { createContext, useContext } from 'react';
import { Text as NativeText, TextInput as NativeTextInput, StyleSheet, type TextProps, type TextInputProps } from 'react-native';
import { useSettingsStore } from '../store/useSettingsStore';
import { readableTypography } from '../utils/readability';

const NestedText = createContext(false);
export function Text({ style, numberOfLines, children, ...props }: TextProps) {
    const easy = useSettingsStore(s => s.easyRead);
    const nested = useContext(NestedText);
    const original = StyleSheet.flatten(style) ?? {};
    const sizing = easy && (!nested || original.fontSize) ? readableTypography(original.fontSize, original.lineHeight) : undefined;
    return <NestedText.Provider value={true}><NativeText {...props} style={[style, sizing]} numberOfLines={easy ? undefined : numberOfLines}>{children}</NativeText></NestedText.Provider>;
}
export function TextInput({ style, ...props }: TextInputProps) {
    const easy = useSettingsStore(s => s.easyRead);
    const original = StyleSheet.flatten(style) ?? {};
    return <NativeTextInput {...props} style={[style, easy && { ...readableTypography(original.fontSize, original.lineHeight), minHeight: 56 }]} />;
}
