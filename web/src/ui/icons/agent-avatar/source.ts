const raster = /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/;

export function agentImage(source: unknown): string | undefined {
  return typeof source === 'string' && source.length <= 65_536 && raster.test(source) ? source : undefined;
}
