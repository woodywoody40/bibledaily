/**
 * Shared UI helpers — unified visual language across screens.
 */

/** Member avatar palette (index by member rank/position). */
export const AVATAR_COLORS = ['#617460', '#677783', '#89715F', '#6D7869', '#7F6D79', '#74745E'];

/** Semantic "done" / "idle" status colors. */
export const SUCCESS_GREEN = '#6B8067';
export const IDLE_GRAY = '#B7B8AA';

/**
 * Consistent "lifted card" depth recipe.
 * Warm shadow from theme + faint top-light edge → used on every floating card.
 */
export function getLiftedStyle(SHD: string) {
    return {
        shadowColor: SHD,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0,
        shadowRadius: 8,
        elevation: 0,
    } as const;
}
