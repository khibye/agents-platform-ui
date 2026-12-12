export function contrast(foreground: string, background: string) {
  function luminance(color: string) {
    const channels = color.match(/[\d.]+/g)!.slice(0, 3).map(Number).map(x => x / 255);
    const linear = channels.map(x => x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4);
    return linear[0] * .2126 + linear[1] * .7152 + linear[2] * .0722;
  }
  const values = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (values[0] + .05) / (values[1] + .05);
}
