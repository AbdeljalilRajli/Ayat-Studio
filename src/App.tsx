import { useCallback, useMemo, useState } from 'react';
import { ChevronDown, Monitor, Smartphone, Square } from 'lucide-react';
import { formatGroups, formats, getFormat, type FormatGroup } from './data/formats';
import { defaultSettings, resolveScene, type WallpaperSettings } from './state/settings';
import { exportWallpaper, type ExportOptions } from './lib/exportWallpaper';
import { ControlPanel, Wordmark } from './components/ControlPanel';
import { DeviceStage } from './components/DeviceStage';
import { ExportMenu } from './components/ExportMenu';
import { Segmented } from './components/ui';

const groupIcons: Record<FormatGroup, typeof Smartphone> = {
  phone: Smartphone,
  square: Square,
  desktop: Monitor,
};

function App() {
  const [settings, setSettings] = useState<WallpaperSettings>(defaultSettings);
  const [exportOptions, setExportOptions] = useState<ExportOptions>({ fileType: 'png', scale: 1 });
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  // Remember the last size picked in each group, so switching away and back keeps it.
  const [lastInGroup, setLastInGroup] = useState<Record<FormatGroup, string>>({
    phone: 'story',
    square: 'square',
    desktop: 'fhd',
  });

  const update = useCallback((patch: Partial<WallpaperSettings>) => setSettings(s => ({ ...s, ...patch })), []);
  const scene = useMemo(() => resolveScene(settings), [settings]);
  const format = getFormat(settings.formatId);

  const selectFormat = (id: string) => {
    const f = getFormat(id);
    setLastInGroup(prev => ({ ...prev, [f.group]: f.id }));
    update({ formatId: f.id });
    setExportOptions(o => ({ ...o, scale: 1 }));
  };

  const handleExport = async () => {
    setIsExporting(true);
    setExportError(null);
    try {
      await exportWallpaper(scene, format, exportOptions);
    } catch (error) {
      console.error('Export failed:', error);
      setExportError('The wallpaper could not be rendered. Try a smaller resolution.');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="flex flex-col-reverse lg:flex-row min-h-screen lg:h-screen lg:overflow-hidden bg-ink-900 text-fg">
      <ControlPanel settings={settings} onChange={update} />

      {/* On phones the preview stays pinned above the controls while they scroll. */}
      <main className="sticky top-0 z-10 flex-none h-[56svh] bg-ink-900 border-b border-fg/8 lg:static lg:border-b-0 lg:flex-1 lg:h-auto min-w-0 flex flex-col">
        <header className="grid grid-cols-[1fr_auto] lg:grid-cols-[1fr_auto_1fr] items-center gap-3 min-h-14 px-4 py-2 border-b border-fg/8">
          <div className="lg:hidden"><Wordmark /></div>
          <div className="hidden lg:block" />

          <div className="col-span-2 lg:col-span-1 row-start-2 lg:row-start-auto flex items-center justify-center gap-2">
            <div className="w-[264px]">
              <Segmented
                label="Device"
                size="sm"
                value={format.group}
                onChange={g => selectFormat(lastInGroup[g])}
                options={formatGroups.map(g => {
                  const Icon = groupIcons[g.id];
                  return { value: g.id, label: <><Icon className="size-4" strokeWidth={1.5} />{g.label}</> };
                })}
              />
            </div>
            <div className="relative">
              <select
                aria-label="Size"
                value={format.id}
                onChange={e => selectFormat(e.target.value)}
                className="appearance-none h-8 ps-3 pe-8 rounded-[10px] bg-ink-800 ring-1 ring-fg/8 hover:ring-fg/16 text-xs text-fg-2 focus:outline-none transition-[box-shadow] duration-150 ease-calm cursor-pointer"
              >
                {formats.filter(f => f.group === format.group).map(f => (
                  <option key={f.id} value={f.id}>{f.label} — {f.width}×{f.height}</option>
                ))}
              </select>
              <ChevronDown aria-hidden className="pointer-events-none absolute end-2 top-1/2 -translate-y-1/2 size-4 text-fg-3" strokeWidth={1.5} />
            </div>
          </div>

          <div className="flex justify-end">
            <ExportMenu
              format={format}
              options={exportOptions}
              onOptionsChange={setExportOptions}
              onExport={handleExport}
              isExporting={isExporting}
            />
          </div>
        </header>

        <div className="relative flex-1 min-h-0 flex flex-col p-4 lg:p-10">
          <DeviceStage scene={scene} format={format} />
          {exportError && (
            <p role="alert" className="absolute bottom-4 inset-x-0 mx-auto w-fit px-3 py-2 rounded-lg bg-ink-850 ring-1 ring-fg/10 text-xs text-fg-2">
              {exportError}
            </p>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;
