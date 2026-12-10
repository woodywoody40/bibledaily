import { Dimensions, Platform, useWindowDimensions } from 'react-native';

import { READING_MAX_WIDTH } from './responsiveLayout';

// These measurements belong to the constrained non-home tab scenes.

export function getAppWidth(): number {
    const { width } = Dimensions.get('window');
    return Platform.OS === 'web' ? Math.min(width, READING_MAX_WIDTH) : width;
}

export function useAppWidth(): number {
    const { width } = useWindowDimensions();
    return Platform.OS === 'web' ? Math.min(width, READING_MAX_WIDTH) : width;
}
