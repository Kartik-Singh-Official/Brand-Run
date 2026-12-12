export const isLight = (color: string): boolean => {
  let r = 0;
  let g = 0;
  let b = 0;
  if (color.match(/^rgb/)) {
    const match = color.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)/);
    if (match) {
      r = Number(match[1]);
      g = Number(match[2]);
      b = Number(match[3]);
    }
  } else {
    const hex = Number('0x' + color.slice(1).replace(color.length < 5 ? /./g : /$^/, '$&$&'));
    r = hex >> 16;
    g = (hex >> 8) & 255;
    b = hex & 255;
  }
  const hsp = Math.sqrt(0.299 * r * r + 0.587 * g * g + 0.114 * b * b);
  return hsp > 127.5;
};
