import { useEffect, useMemo, useState } from 'react';
import { ChevronDown, Pause, Play, Monitor, Redo2, Smartphone, Square, Undo2, LayoutPanelTop } from 'lucide-react';
import { formatGroups, formats, getFormat, type FormatGroup } from './data/formats';
import { defaultSettings, resolveScene, type WallpaperSettings } from './state/settings';
import { useHistory } from './state/history';
import { loadLastSettings, storeLastSettings } from './state/storage';
import { exportWallpaper, type ExportOptions } from './lib/exportWallpaper';
import { exportVideo } from './lib/exportVideo';
import { exportRamadanSet } from './lib/ramadanSet';
import { ControlPanel, Wordmark } from './components/ControlPanel';
import { DeviceStage } from './components/DeviceStage';
import { ExportMenu } from './components/ExportMenu';
import { Segmented } from './components/ui';
import { ShareButton } from './components/ShareButton';
import { clearSharedCode, decodeDesign, sharedCode } from './lib/share';

const groupIcons: Record<FormatGroup, typeof Smartphone> = {
  phone: Smartphone,
  square: Square,
  desktop: Monitor,
};

const iconButton = 'grid place-items-center size-8 rounded-lg text-fg-3 hover:text-fg hover:bg-ink-800 disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-fg-3 transition-colors duration-150 ease-calm';

function App() {
  const history = useHistory<WallpaperSettings>(() => loadLastSettings() ?? defaultSettings);
  const { state: settings, update } = history;
  const [showScreenUi, setShowScreenUi] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [exportOptions, setExportOptions] = useState<ExportOptions>({ kind: 'image', fileType: 'png', scale: 1, intro: true });
  const [progress, setProgress] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  // Remember the last size picked in each group, so switching away and back keeps it.
  const [lastInGroup, setLastInGroup] = useState<Record<FormatGroup, string>>({
    phone: 'story',
    square: 'square',
    desktop: 'fhd',
  });

  // Open a design from a shared link, then tidy the address so a reload doesn't reapply it.
  const { replace } = history;
  useEffect(() => {
    const code = sharedCode();
    if (!code) return;
    clearSharedCode();
    decodeDesign(code)
      .then(replace)
      .catch(() => setNotice('This link could not be opened. It may have been cut short when it was copied.'));
  }, [replace]);

  // Notices clear themselves after a while.
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 6000);
    return () => clearTimeout(t);
  }, [notice]);

  // Pick up where you left off after a reload.
  useEffect(() => {
    const t = setTimeout(() => storeLastSettings(settings), 400);
    return () => clearTimeout(t);
  }, [settings]);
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
    setNotice(null);
    try {
      if (exportOptions.kind === 'video') {
        await exportVideo(scene, format, exportOptions.intro, (t, total) => setProgress(`${Math.ceil(total - t)}s left`));
      } else {
        await exportWallpaper(scene, format, exportOptions);
      }
      return true;
    } catch (error) {
      console.error('Export failed:', error);
      setNotice(exportOptions.kind === 'video'
        ? 'The video could not be recorded in this browser. Try Chrome, Edge or Safari.'
        : 'The wallpaper could not be rendered. Try a smaller resolution.');
      return false;
    } finally {
      setIsExporting(false);
      setProgress(null);
    }
  };

  const handleRamadanSet = async () => {
    setIsExporting(true);
    setNotice(null);
    try {
      await exportRamadanSet(settings, format, { ...exportOptions, kind: 'image' }, (done, total) => setProgress(`${done} of ${total}`));
      return true;
    } catch (error) {
      console.error('Ramadan set failed:', error);
      setNotice('The Ramadan set could not be rendered. Try a smaller resolution or JPG.');
      return false;
    } finally {
      setIsExporting(false);
      setProgress(null);
    }
  };

  return (
    <div className="flex flex-col-reverse lg:flex-row min-h-screen lg:h-screen lg:overflow-hidden bg-ink-900 text-fg">
      <ControlPanel settings={settings} onChange={update} onLoad={history.replace} />

      {/* On phones the preview stays pinned above the controls while they scroll. */}
      <main className="sticky top-0 z-10 flex-none h-[56svh] bg-ink-900 border-b border-fg/8 lg:static lg:border-b-0 lg:flex-1 lg:h-auto min-w-0 flex flex-col">
        <header className="grid grid-cols-[1fr_auto] lg:grid-cols-[1fr_auto_1fr] items-center gap-3 min-h-14 px-4 py-2 border-b border-fg/8">
          <div className="lg:hidden"><Wordmark /></div>
          <div className="hidden lg:flex items-center gap-1">
            <button type="button" onClick={history.undo} disabled={!history.canUndo} aria-label="Undo" title="Undo (Ctrl+Z)" className={iconButton}>
              <Undo2 className="size-4" strokeWidth={1.5} />
            </button>
            <button type="button" onClick={history.redo} disabled={!history.canRedo} aria-label="Redo" title="Redo (Ctrl+Shift+Z)" className={iconButton}>
              <Redo2 className="size-4" strokeWidth={1.5} />
            </button>
          </div>

          <div className="col-span-2 lg:col-span-1 row-start-2 lg:row-start-auto flex items-center justify-center gap-2 min-w-0">
            <div className="w-[228px] sm:w-[264px] flex-none">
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
            <div className="relative min-w-0">
              <select
                aria-label="Size"
                value={format.id}
                onChange={e => selectFormat(e.target.value)}
                className="appearance-none w-full max-w-60 truncate h-8 ps-3 pe-8 rounded-[10px] bg-ink-800 ring-1 ring-fg/8 hover:ring-fg/16 text-xs text-fg-2 focus:outline-none transition-[box-shadow] duration-150 ease-calm cursor-pointer"
              >
                {formats.filter(f => f.group === format.group).map(f => (
                  <option key={f.id} value={f.id}>{f.label} — {f.width}×{f.height}</option>
                ))}
              </select>
              <ChevronDown aria-hidden className="pointer-events-none absolute end-2 top-1/2 -translate-y-1/2 size-4 text-fg-3" strokeWidth={1.5} />
            </div>
            {format.group !== 'square' && (
              <button
                type="button"
                aria-pressed={showScreenUi}
                onClick={() => setShowScreenUi(v => !v)}
                title={format.group === 'phone' ? 'Show the lock screen clock' : 'Show the menu bar and dock'}
                className={`${iconButton} ${showScreenUi ? 'bg-ink-700 text-fg' : ''}`}
              >
                <LayoutPanelTop className="size-4" strokeWidth={1.5} />
                <span className="sr-only">{format.group === 'phone' ? 'Lock screen' : 'Desktop'} overlay</span>
              </button>
            )}
          </div>

          <div className="flex justify-end items-center gap-1">
            <button
              type="button"
              aria-pressed={playing}
              onClick={() => setPlaying(p => !p)}
              title={playing ? 'Stop the animation' : 'Play the animated wallpaper'}
              className={`${iconButton} ${playing ? 'bg-ink-700 text-fg' : ''}`}
            >
              {playing ? <Pause className="size-4" strokeWidth={1.5} /> : <Play className="size-4" strokeWidth={1.5} />}
              <span className="sr-only">Animated wallpaper</span>
            </button>
            <ShareButton settings={settings} className={iconButton} onNotice={setNotice} />
            <ExportMenu
              format={format}
              options={exportOptions}
              onOptionsChange={setExportOptions}
              onExport={handleExport}
              onExportSet={handleRamadanSet}
              isExporting={isExporting}
              progress={progress}
            />
          </div>
        </header>

        <div className="relative flex-1 min-h-0 flex flex-col p-4 lg:p-10">
          <DeviceStage scene={scene} format={format} showScreenUi={showScreenUi} playing={playing} />
          {notice && (
            <p key={notice} role="status" className="absolute bottom-4 inset-x-4 mx-auto w-fit max-w-md px-3 py-2 rounded-lg bg-ink-850 ring-1 ring-fg/10 text-xs text-fg-2 text-center motion-rise">
              {notice}
            </p>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;
