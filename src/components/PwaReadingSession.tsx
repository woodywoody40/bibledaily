export interface PwaReadingSessionProps {
    day: number;
    isToday: boolean;
    onComplete: () => void | Promise<void>;
    onBack: () => void;
}

/** Native builds keep the existing reader; Metro selects the .web implementation for PWA. */
export default function PwaReadingSession(_props: PwaReadingSessionProps) {
    return null;
}
