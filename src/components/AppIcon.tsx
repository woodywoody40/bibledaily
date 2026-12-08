import Svg, { Circle, Line, Path, Polyline, Rect } from 'react-native-svg';

export type AppIconName =
    | 'home' | 'book-open' | 'book' | 'users' | 'search' | 'user'
    | 'arrow-right' | 'chevron-left' | 'chevron-right' | 'check' | 'x'
    | 'bell' | 'clock' | 'calendar' | 'calendar-check' | 'chart'
    | 'trash' | 'info' | 'external' | 'copy' | 'share' | 'plus-square'
    | 'star' | 'flame' | 'leaf' | 'medal' | 'trophy' | 'crown' | 'diamond'
    | 'heart' | 'hands' | 'volume' | 'pause';

interface AppIconProps {
    name: AppIconName;
    size?: number;
    color: string;
    strokeWidth?: number;
    filled?: boolean;
}

/** Consistent, rounded 24px icon family used across the app. */
export default function AppIcon({
    name,
    size = 24,
    color,
    strokeWidth = 1.9,
    filled = false,
}: AppIconProps) {
    const softFill = filled ? `${color}24` : 'none';
    const common = {
        stroke: color,
        strokeWidth,
        strokeLinecap: 'round' as const,
        strokeLinejoin: 'round' as const,
    };

    return (
        <Svg
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
        >
            {name === 'home' && <>
                <Path d="M3.5 10.2 12 3.5l8.5 6.7v9.3a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1z" fill={softFill} {...common} />
                <Path d="M9.2 20.5v-7h5.6v7" {...common} />
            </>}
            {name === 'volume' && <><Path d="M4 9h4l5-4v14l-5-4H4z" {...common} /><Path d="M17 8a6 6 0 0 1 0 8M20 5a10 10 0 0 1 0 14" {...common} /></>}
            {name === 'pause' && <><Path d="M8 5v14M16 5v14" {...common} /></>}

            {name === 'book-open' && <>
                <Path d="M3 4.5h5.5A3.5 3.5 0 0 1 12 8v12a3.5 3.5 0 0 0-3.5-3.5H3z" fill={softFill} {...common} />
                <Path d="M21 4.5h-5.5A3.5 3.5 0 0 0 12 8v12a3.5 3.5 0 0 1 3.5-3.5H21z" fill={softFill} {...common} />
            </>}

            {name === 'book' && <>
                <Path d="M5 3.5h14v17H6.5A2.5 2.5 0 0 1 4 18V6a2.5 2.5 0 0 1 2.5-2.5" fill={softFill} {...common} />
                <Path d="M4 18a2.5 2.5 0 0 1 2.5-2.5H19" {...common} />
                <Line x1="12" y1="7" x2="12" y2="12" {...common} />
                <Line x1="9.5" y1="9.5" x2="14.5" y2="9.5" {...common} />
            </>}

            {name === 'users' && <>
                <Circle cx="9" cy="8" r="3.5" fill={softFill} {...common} />
                <Path d="M2.5 20a6.5 6.5 0 0 1 13 0" {...common} />
                <Path d="M16 5.2a3.5 3.5 0 0 1 0 6.6M17 14.2A6.1 6.1 0 0 1 21.5 20" {...common} />
            </>}

            {name === 'search' && <>
                <Circle cx="10.8" cy="10.8" r="6.8" fill={softFill} {...common} />
                <Path d="m16 16 4.5 4.5" {...common} />
            </>}

            {name === 'user' && <>
                <Circle cx="12" cy="7.5" r="3.8" fill={softFill} {...common} />
                <Path d="M4.5 20a7.5 7.5 0 0 1 15 0" {...common} />
            </>}

            {name === 'arrow-right' && <>
                <Path d="M5 12h14M13 6l6 6-6 6" {...common} />
            </>}
            {name === 'chevron-left' && <Path d="m15 18-6-6 6-6" {...common} />}
            {name === 'chevron-right' && <Path d="m9 18 6-6-6-6" {...common} />}
            {name === 'check' && <Polyline points="5,12 10,17 19,7.5" {...common} />}
            {name === 'x' && <Path d="m6 6 12 12M18 6 6 18" {...common} />}
            {name === 'plus-square' && <><Rect x="4" y="4" width="16" height="16" rx="3" {...common} /><Path d="M8 12h8M12 8v8" {...common} /></>}

            {name === 'bell' && <>
                <Path d="M18 9a6 6 0 0 0-12 0c0 6-2.5 7.5-2.5 7.5h17S18 15 18 9" fill={softFill} {...common} />
                <Path d="M14.3 20a2.5 2.5 0 0 1-4.6 0" {...common} />
            </>}
            {name === 'clock' && <>
                <Circle cx="12" cy="12" r="9" fill={softFill} {...common} />
                <Path d="M12 7v5l3.5 2" {...common} />
            </>}
            {name === 'calendar' && <>
                <Rect x="3" y="5" width="18" height="16" rx="2.5" fill={softFill} {...common} />
                <Path d="M8 3v4M16 3v4M3 10h18" {...common} />
            </>}
            {name === 'calendar-check' && <>
                <Rect x="3" y="5" width="18" height="16" rx="2.5" fill={softFill} {...common} />
                <Path d="M8 3v4M16 3v4M3 10h18M8.5 15.5l2 2 4.5-5" {...common} />
            </>}
            {name === 'chart' && <>
                <Path d="M5 20v-5M12 20V9M19 20V4" {...common} />
                <Path d="M3 20.5h18" {...common} />
            </>}

            {name === 'trash' && <>
                <Path d="M4 6h16M9 6V3.5h6V6M18.5 6l-1 14h-11l-1-14" {...common} />
                <Path d="M10 10v6M14 10v6" {...common} />
            </>}
            {name === 'info' && <>
                <Circle cx="12" cy="12" r="9" fill={softFill} {...common} />
                <Path d="M12 11v5M12 8h.01" {...common} />
            </>}
            {name === 'external' && <>
                <Path d="M14 4h6v6M20 4l-9 9" {...common} />
                <Path d="M18 13v6a1.5 1.5 0 0 1-1.5 1.5h-12A1.5 1.5 0 0 1 3 19V7a1.5 1.5 0 0 1 1.5-1.5H11" {...common} />
            </>}
            {name === 'copy' && <>
                <Rect x="8" y="8" width="12" height="12" rx="2.5" fill={softFill} {...common} />
                <Path d="M16 5V4a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h1" {...common} />
            </>}

            {name === 'share' && <>
                <Path d="M12 16V4" {...common} />
                <Polyline points="7.5 8.5 12 4 16.5 8.5" {...common} />
                <Path d="M6 12.5H4.5a1.5 1.5 0 0 0-1.5 1.5v5a1.5 1.5 0 0 0 1.5 1.5h15A1.5 1.5 0 0 0 21 19v-5a1.5 1.5 0 0 0-1.5-1.5H18" {...common} />
            </>}

            {name === 'star' && <Path d="m12 2.8 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-2.9L6.4 20l1.1-6.2L3 9.4l6.2-.9z" fill={filled ? color : softFill} {...common} />}
            {name === 'flame' && <Path d="M13.2 2.5c.4 3.3-2 4.8-3.2 6.8-1-1-1.6-2-1.8-3.2C5.8 8 4.5 10.7 4.8 13.5A7.2 7.2 0 0 0 12 21a7.2 7.2 0 0 0 7.2-7.5c-.2-3.5-2.1-6.4-6-11zM12 18a3.2 3.2 0 0 1-3.2-3.2c0-1.3.7-2.5 2-3.8.2 1.4 1 2.1 1.7 2.8.7-.8 1.2-1.7 1.2-2.8 1.1 1.1 1.5 2.4 1.5 3.8A3.2 3.2 0 0 1 12 18z" fill={filled ? color : softFill} {...common} />}
            {name === 'leaf' && <>
                <Path d="M20 4C10 4 4.5 9.2 4.5 15.2c0 2.7 1.8 4.8 4.8 4.8C15.5 20 20 12.5 20 4Z" fill={softFill} {...common} />
                <Path d="M4 21c2.5-5 6.5-8.5 12-11" {...common} />
            </>}
            {name === 'medal' && <>
                <Path d="M8 3h8v6H8zM9 9l-2 3M15 9l2 3" {...common} />
                <Circle cx="12" cy="16" r="5" fill={softFill} {...common} />
                <Path d="m12 13.5.8 1.6 1.8.3-1.3 1.3.3 1.8-1.6-.9-1.6.9.3-1.8-1.3-1.3 1.8-.3z" fill={filled ? color : 'none'} {...common} />
            </>}
            {name === 'trophy' && <>
                <Path d="M7 4h10v4a5 5 0 0 1-10 0zM12 13v4M8 21h8M9 17h6" fill={softFill} {...common} />
                <Path d="M7 6H4v1a4 4 0 0 0 4 4M17 6h3v1a4 4 0 0 1-4 4" {...common} />
            </>}
            {name === 'crown' && <>
                <Path d="m3 7 4.5 4L12 4l4.5 7L21 7l-2 11H5z" fill={softFill} {...common} />
                <Path d="M5 18h14v2H5z" {...common} />
            </>}
            {name === 'diamond' && <>
                <Path d="M6 4h12l4 5-10 12L2 9z" fill={softFill} {...common} />
                <Path d="M2 9h20M6 4l4 5M18 4l-4 5M10 9l2 12 2-12" {...common} />
            </>}
            {name === 'heart' && <Path d="M20.5 5.5a5 5 0 0 0-7.1 0L12 6.9l-1.4-1.4a5 5 0 1 0-7.1 7.1L12 21l8.5-8.4a5 5 0 0 0 0-7.1Z" fill={softFill} {...common} />}
            {name === 'hands' && <>
                <Path d="M8.5 3.5v8l-2-2a1.8 1.8 0 0 0-2.6 2.5l4.4 5A5 5 0 0 0 12 18.7V21" {...common} />
                <Path d="M15.5 3.5v8l2-2a1.8 1.8 0 0 1 2.6 2.5l-4.4 5a5 5 0 0 1-3.7 1.7" {...common} />
                <Path d="M12 3v10" {...common} />
            </>}
        </Svg>
    );
}
