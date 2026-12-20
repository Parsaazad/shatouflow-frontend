export function coverZoom(naturalWidth, naturalHeight, diameter) {
  if (!naturalWidth || !naturalHeight || !diameter) return 1;
  return Math.max(diameter / naturalWidth, diameter / naturalHeight);
}

export function clampPan(pan, displaySize, diameter) {
  const limit = Math.max(0, (displaySize - diameter) / 2);
  return Math.min(limit, Math.max(-limit, pan));
}

export function sourceSquare({ naturalWidth, naturalHeight, zoom, panX, panY, diameter }) {
  const displayW = naturalWidth * zoom;
  const displayH = naturalHeight * zoom;
  const left = (diameter - displayW) / 2 + panX;
  const top = (diameter - displayH) / 2 + panY;
  const size = diameter / zoom;
  return {
    sx: (0 - left) / zoom,
    sy: (0 - top) / zoom,
    sw: size,
    sh: size,
    displayW,
    displayH,
  };
}
