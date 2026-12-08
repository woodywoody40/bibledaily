import { Text } from './ReadableText';
import { TouchableOpacity, View } from 'react-native';
import { useReaderStore } from '../store/useReaderStore';
import { useTheme } from '../store/useThemeStore';
import { READING_FONTS, type ReadingFont } from '../utils/readingPosition';

export default function ReadingFontControl() {
    const theme = useTheme();
    const font = useReaderStore(s => s.font);
    const setFont = useReaderStore(s => s.setFont);
    return <View style={{ gap: 12 }}>
        <Text style={{ fontSize: 14, fontWeight: '500', color: theme.TEXT }}>經文字級</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
            {(['small', 'standard', 'large'] as ReadingFont[]).map((option, index) => <TouchableOpacity key={option}
                onPress={() => setFont(option)} accessibilityRole="button" accessibilityLabel={`經文字級：${['小', '標準', '大'][index]}`}
                accessibilityState={{ selected: option === font }} activeOpacity={0.75}
                {...{ 'aria-pressed': option === font }}
                style={{ flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 12, borderWidth: 1,
                    borderColor: option === font ? theme.ACC : theme.BORDER, backgroundColor: option === font ? theme.ACCL : 'transparent' }}>
                <Text style={{ color: theme.TEXT, fontSize: READING_FONTS[option], fontWeight: option === font ? '600' : '400' }}>{['小', '標準', '大'][index]}</Text>
            </TouchableOpacity>)}
        </View>
    </View>;
}
