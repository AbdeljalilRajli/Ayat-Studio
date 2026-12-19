export type FormatGroup = 'phone' | 'square' | 'desktop';

export interface OutputFormat {
  id: string;
  group: FormatGroup;
  label: string;
  width: number;
  height: number;
}

/**
 * Every size the wallpaper can be designed and exported at.
 * The preview always shows the selected format's exact aspect ratio,
 * so what you see is what gets exported.
 */
export const formats: OutputFormat[] = [
  { id: 'story', group: 'phone', label: 'Story 9:16', width: 1080, height: 1920 },
  { id: 'iphone', group: 'phone', label: 'iPhone', width: 1179, height: 2556 },
  { id: 'iphone-pro', group: 'phone', label: 'iPhone Pro', width: 1206, height: 2622 },
  { id: 'iphone-pro-max', group: 'phone', label: 'iPhone Pro Max', width: 1320, height: 2868 },
  { id: 'android', group: 'phone', label: 'Android 20:9', width: 1080, height: 2400 },

  { id: 'square', group: 'square', label: 'Square 1:1', width: 1080, height: 1080 },
  { id: 'portrait', group: 'square', label: 'Portrait 4:5', width: 1080, height: 1350 },

  { id: 'fhd', group: 'desktop', label: 'Full HD', width: 1920, height: 1080 },
  { id: 'qhd', group: 'desktop', label: 'QHD 1440p', width: 2560, height: 1440 },
  { id: '4k', group: 'desktop', label: '4K UHD', width: 3840, height: 2160 },
  { id: 'macbook', group: 'desktop', label: 'MacBook 16:10', width: 2880, height: 1800 },
  { id: 'ultrawide', group: 'desktop', label: 'Ultrawide 21:9', width: 3440, height: 1440 },
];

export const formatGroups: { id: FormatGroup; label: string }[] = [
  { id: 'phone', label: 'Phone' },
  { id: 'square', label: 'Post' },
  { id: 'desktop', label: 'Desktop' },
];

export function getFormat(id: string): OutputFormat {
  return formats.find(f => f.id === id) ?? formats[0];
}
