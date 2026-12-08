import Svg, { Path } from 'react-native-svg';
import { BRAND_INK, BRAND_PATHS } from '../constants/brand';

/** Brand identity, separate from the functional book icons in navigation. */
export default function BrandMark({ size = 24, color = BRAND_INK }: { size?: number; color?: string }) {
    return <Svg width={size} height={size} viewBox="8 7 48 48" accessible={false}>
        {BRAND_PATHS.map((d, i) => <Path key={i} d={d} fill={color} fillRule="evenodd" />)}
    </Svg>;
}
