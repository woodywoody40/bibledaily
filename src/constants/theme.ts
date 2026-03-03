/**
 * App-wide design tokens
 * Background: diagonal mesh gradient (crimson → peach → gold → teal)
 * Accent: deep crimson — pairs with the warm gradient
 */

// ── Gradient ──────────────────────────────────────────────────────────────────
/** 4-stop diagonal gradient mimicking the mesh reference */
export const GRAD: [string, string, string, string] =
    ['#DC2449', '#F5908A', '#F0CC84', '#82CFC9'];
export const GRAD_LOC: [number, number, number, number] = [0, 0.33, 0.66, 1];
/** top-right → bottom-left (diagonal, like the reference image) */
export const GRAD_START = { x: 0.9, y: 0.0 };
export const GRAD_END = { x: 0.1, y: 1.0 };

// ── Accent (crimson) ──────────────────────────────────────────────────────────
export const ACC = '#C21E3C'; // deep crimson
export const ACCM = '#E85C78'; // rose
export const ACCL = '#FFE8EC'; // blush light

// ── Neutrals ──────────────────────────────────────────────────────────────────
export const CARD = '#FFFFFF';
export const TEXT = '#1A0A14'; // near-black with warm tint
export const SUB = '#6A4860'; // warm purple-gray
export const MUTED = '#9A7A90'; // muted warm

// ── Shadow (warm rose instead of cool blue) ────────────────────────────────────
export const SHD = '#A05870'; // warm rose shadow
