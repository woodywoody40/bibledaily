import { Image, type ImageProps } from 'react-native';
import { useTheme } from '../store/useThemeStore';

/** Consistent photographic tone; readable UI copy lives outside the photograph. */
export default function EditorialImage(props: ImageProps) {
    const theme = useTheme();
    return <Image {...props} accessible={props.accessible ?? false}
        style={[{ backgroundColor: theme.ACCL }, props.style]} />;
}
