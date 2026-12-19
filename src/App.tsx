import { useCallback, useMemo, useState } from 'react';
import { Monitor, Smartphone, Square } from 'lucide-react';
import { verses } from './data/verses';
import { patterns } from './data/patterns';
import { gradients } from './data/gradients';
import { textGradients } from './data/textGradients';
import { formatGroups, formats, getFormat, type FormatGroup } from './data/formats';
import { defaultSettings, resolveScene, type WallpaperSettings } from './state/settings';
import { exportWallpaper, type ExportOptions } from './lib/exportWallpaper';
import { WallpaperCanvas } from './components/WallpaperCanvas';
import { Sidebar } from './components/Sidebar';

const groupIcons: Record<FormatGroup, typeof Smartphone> = {
  phone: Smartphone,
  square: Square,
  desktop: Monitor,
};

function App() {
  const [settings, setSettings] = useState<WallpaperSettings>(defaultSettings);
  const [exportOptions, setExportOptions] = useState<ExportOptions>({ fileType: 'png', scale: 1 });
  const [isExporting, setIsExporting] = useState(false);
  // Remember the last size picked in each group, so switching groups and back keeps it.
  const [lastInGroup, setLastInGroup] = useState<Record<FormatGroup, string>>({
    phone: 'story',
    square: 'square',
    desktop: 'fhd',
  });

  const set = useCallback(
    <K extends keyof WallpaperSettings>(key: K) =>
      (value: WallpaperSettings[K]) => setSettings(s => ({ ...s, [key]: value })),
    [],
  );

  const scene = useMemo(() => resolveScene(settings), [settings]);
  const format = getFormat(settings.formatId);

  const selectFormat = (id: string) => {
    const f = getFormat(id);
    setLastInGroup(prev => ({ ...prev, [f.group]: f.id }));
    setSettings(s => ({ ...s, formatId: f.id }));
    // Very large scales may not fit the new format.
    setExportOptions(o => ({ ...o, scale: 1 }));
  };

  const handleExport = async () => {
    setIsExporting(true);
    try {
      await exportWallpaper(scene, format, exportOptions);
    } catch (error) {
      console.error('Export failed:', error);
      alert('Export failed. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="flex flex-col lg:flex-row min-h-screen w-screen bg-slate-900 overflow-y-auto lg:h-screen lg:overflow-hidden">
      <Sidebar
        verses={verses}
        patterns={patterns}
        gradients={gradients}
        selectedVerseId={settings.verseId}
        onSelectVerse={set('verseId')}
        customVerse={settings.customVerse}
        onCustomVerseChange={set('customVerse')}
        backgroundImage={settings.backgroundImage}
        onBackgroundImageChange={set('backgroundImage')}
        backgroundMode={settings.backgroundMode}
        onBackgroundModeChange={set('backgroundMode')}
        backgroundColor={settings.backgroundColor}
        onBackgroundColorChange={set('backgroundColor')}
        selectedGradientId={settings.gradientId}
        onSelectGradient={set('gradientId')}
        selectedPatternId={settings.patternId}
        onSelectPattern={set('patternId')}
        patternOpacity={settings.patternOpacity}
        onPatternOpacityChange={set('patternOpacity')}
        patternColor={settings.patternColor}
        onPatternColorChange={set('patternColor')}
        vignetteIntensity={settings.vignette}
        onVignetteIntensityChange={set('vignette')}
        fontFamily={settings.fontFamily}
        onFontFamilyChange={set('fontFamily')}
        fontSize={settings.fontSize}
        onFontSizeChange={set('fontSize')}
        textColor={settings.textColor}
        onTextColorChange={set('textColor')}
        textGradientId={settings.textGradientId}
        onTextGradientChange={set('textGradientId')}
        textGradients={textGradients}
        borderType={settings.borderType}
        onBorderTypeChange={set('borderType')}
        showTranslation={settings.showTranslation}
        onShowTranslationChange={set('showTranslation')}
        format={format}
        exportOptions={exportOptions}
        onExportOptionsChange={setExportOptions}
        onExport={handleExport}
        isExporting={isExporting}
      />

      {/* Main Stage */}
      <main className="flex-1 flex flex-col relative overflow-hidden min-h-[80vh] lg:min-h-0">
        <div
          className="absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: `url('/background-canvas.jpg')` }}
        />
        <div
          className="absolute inset-0"
          style={{
            background: 'linear-gradient(to bottom, rgba(15, 23, 42, 0.7) 0%, rgba(15, 23, 42, 0.7) 60%, rgba(15, 23, 42, 0.4) 100%)'
          }}
        />

        <div className="relative z-10 flex-1 flex flex-col items-center gap-5 p-4 sm:p-8 min-h-0">
          <WallpaperCanvas scene={scene} format={format} className="flex-1 w-full min-h-0" />

          <div className="glass-light rounded-2xl p-1.5 flex flex-wrap items-center justify-center gap-1">
            {formatGroups.map(group => {
              const Icon = groupIcons[group.id];
              const active = format.group === group.id;
              return (
                <button
                  key={group.id}
                  onClick={() => selectFormat(lastInGroup[group.id])}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${active
                    ? 'bg-[#d4af37] text-slate-950'
                    : 'text-slate-200 hover:bg-white/5'
                    }`}
                >
                  <Icon className="w-4 h-4" />
                  {group.label}
                </button>
              );
            })}
            <select
              aria-label="Output size"
              value={format.id}
              onChange={e => selectFormat(e.target.value)}
              className="ml-1 bg-slate-950/50 border border-white/10 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-[#d4af37]/50"
            >
              {formats.filter(f => f.group === format.group).map(f => (
                <option key={f.id} value={f.id}>
                  {f.label} · {f.width}×{f.height}
                </option>
              ))}
            </select>
          </div>
        </div>

        {isExporting && (
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
            <div className="glass-light px-8 py-6 rounded-xl flex flex-col items-center gap-4">
              <div className="w-8 h-8 border-2 border-[#d4af37] border-t-transparent rounded-full animate-spin" />
              <p className="text-[#d4af37] font-medium">Rendering wallpaper...</p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
