import { Dimensions, Platform, useWindowDimensions } from 'react-native';

import { TAB_SCREEN_MAX_WIDTH } from './responsiveLayout';

// These measurements belong to the constrained non-home tab scenes.

export function getAppWidth(maxWidth = TAB_SCREEN_MAX_WIDTH): number {
    const { width } = Dimensions.get('window');
    return Platform.OS === 'web' ? Math.min(width, maxWidth) : width;
}

export function useAppWidth(maxWidth = TAB_SCREEN_MAX_WIDTH): number {
    const { width } = useWindowDimensions();
    return Platform.OS === 'web' ? Math.min(width, maxWidth) : width;
}
