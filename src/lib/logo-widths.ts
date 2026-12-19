export const logoCandidateWidths = (media: {
  height?: null | number
  intrinsicHeight?: null | number
  intrinsicWidth?: null | number
  width?: null | number
}) => {
  const intrinsicWidth = media.intrinsicWidth ?? media.width
  const intrinsicHeight = media.intrinsicHeight ?? media.height
  if (!intrinsicWidth || !intrinsicHeight) return []
  const cssWidth = Math.max(1, Math.round(40 * (intrinsicWidth / intrinsicHeight)))
  return [...new Set(
    [1, 2, 3]
      .map((density) => cssWidth * density)
      .filter((width) => width <= intrinsicWidth),
  )]
}
