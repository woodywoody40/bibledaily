import { View } from 'react-native';

interface FadeUpProps {
    children: React.ReactNode;
    delay?: number;
    fillFlex?: boolean;
}

/** Task screens render immediately; animation is reserved for completion feedback. */
export default function FadeUp({ children, fillFlex = false }: FadeUpProps) {
    return <View style={fillFlex ? { flex: 1 } : undefined}>{children}</View>;
}
