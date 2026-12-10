// Keep navigation responsive without stretching scripture lines across the screen.
export const READING_MAX_WIDTH = 640;
export const TAB_SCREEN_MAX_WIDTH = 840;
export const WEB_SHELL_MAX_WIDTH = 1120;
const TABLET_MIN_WIDTH = 700;
const TWO_COLUMN_MIN_WIDTH = 960;
const YEAR_COLUMNS = 25;
const YEAR_GAP = 4;

export function getHomeLayout(viewportWidth: number, height: number, easyRead: boolean, horizontalInsets = 0) {
    const width = Math.min(Math.min(viewportWidth, WEB_SHELL_MAX_WIDTH) - horizontalInsets, easyRead ? 760 : WEB_SHELL_MAX_WIDTH);
    const isTablet = width >= TABLET_MIN_WIDTH;
    const twoColumns = !easyRead && width >= TWO_COLUMN_MIN_WIDTH && viewportWidth > height;
    const padding = isTablet ? 32 : 24;
    const gap = twoColumns ? 32 : 0;
    const innerWidth = width - padding * 2;
    const progressWidth = twoColumns ? Math.floor((innerWidth - gap) * 0.46) : innerWidth;
    return {
        width,
        padding,
        gap,
        isTablet,
        twoColumns,
        progressWidth,
        yearCell: Math.max(1, Math.floor((progressWidth - (YEAR_COLUMNS - 1) * YEAR_GAP) / YEAR_COLUMNS)),
    };
}
