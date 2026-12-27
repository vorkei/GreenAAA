import type { Locator } from '@playwright/test';

/**
 * Contrast of the text as painted. A canvas turns every CSS colour format into RGBA, transparent
 * layers are blended over their parents. A background image cannot be measured this way.
 */
export async function textContrast(locator: Locator): Promise<number | 'image'> {
  return locator.evaluate(element => {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    const paint = canvas.getContext('2d', { willReadFrequently: true })!;
    const layers: { color: string; opacity: number }[] = [];
    for (let node: Element | null = element; node; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.backgroundImage !== 'none') return 'image';
      layers.unshift({ color: style.backgroundColor, opacity: Number(style.opacity) });
    }
    paint.fillStyle = '#ffffff';
    paint.fillRect(0, 0, 1, 1);
    let opacity = 1;
    for (const layer of layers) {
      opacity *= layer.opacity;
      paint.globalAlpha = opacity;
      paint.fillStyle = layer.color;
      paint.fillRect(0, 0, 1, 1);
    }
    const background = Array.from(paint.getImageData(0, 0, 1, 1).data);
    paint.fillStyle = getComputedStyle(element).color;
    paint.fillRect(0, 0, 1, 1);
    const text = Array.from(paint.getImageData(0, 0, 1, 1).data);
    const [first, second] = [background, text].map(color => {
      const [r, g, b] = color.slice(0, 3).map(value => {
        const share = value / 255;
        return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    });
    return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
  });
}
