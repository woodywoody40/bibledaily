import { Dimensions, Platform, useWindowDimensions } from 'react-native';

/**
 * The web build is presented in a phone-sized column on large screens.
 * Components that pre-compute widths must use the same cap so cards and
 * calendars stay inside that column.
 */
export const APP_MAX_WIDTH = 640;

export function getAppWidth(): number {
    const { width } = Dimensions.get('window');
    return Platform.OS === 'web' ? Math.min(width, APP_MAX_WIDTH) : width;
}

export function useAppWidth(): number {
    const { width } = useWindowDimensions();
    return Platform.OS === 'web' ? Math.min(width, APP_MAX_WIDTH) : width;
}
