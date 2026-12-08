import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

/** Honor the native setting and the browser's live reduced-motion preference. */
export function useReducedMotion() {
    const [reduced, setReduced] = useState(true);
    useEffect(() => {
        if (Platform.OS === 'web' && typeof window !== 'undefined') {
            const query = window.matchMedia('(prefers-reduced-motion: reduce)');
            setReduced(query.matches);
            const change = () => setReduced(query.matches);
            query.addEventListener('change', change);
            return () => query.removeEventListener('change', change);
        }
        let active = true;
        void AccessibilityInfo.isReduceMotionEnabled().then(value => { if (active) setReduced(value); });
        const listener = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
        return () => { active = false; listener.remove(); };
    }, []);
    return reduced;
}
