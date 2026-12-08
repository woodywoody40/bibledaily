/** Whole-interface sizing; scripture uses its own measured pagination. */
export function readableTypography(fontSize = 16, lineHeight?: number) {
    const size = Math.max(18, Math.round(fontSize * 1.12));
    return { fontSize: size, lineHeight: Math.ceil(Math.max(lineHeight ? lineHeight / fontSize : 1.5, 1.5) * size) };
}
