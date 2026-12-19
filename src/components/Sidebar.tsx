import { motion } from 'framer-motion';
import { Upload, Download, Image as ImageIcon, Palette, Type, Frame, BookOpen, Loader2 } from 'lucide-react';
import type { Verse } from '../data/verses';
import type { Pattern } from '../data/patterns';
import type { GradientPreset } from '../data/gradients';
import type { TextGradientPreset } from '../data/textGradients';
import type { BorderType } from '../data/borders';
import { borderTypes } from '../data/borders';
import { ColorPicker } from './ColorPicker';
import type { FontFamily } from '../data/fonts';
import type { OutputFormat } from '../data/formats';
import { exportSize, fileTypes, isScaleSupported, scales, type ExportOptions } from '../lib/exportWallpaper';

interface SidebarProps {
  verses: Verse[];
  patterns: Pattern[];
  gradients: GradientPreset[];
  selectedVerseId: string;
  onSelectVerse: (id: string) => void;
  customVerse: Verse;
  onCustomVerseChange: (verse: Verse) => void;
  backgroundImage: string | null;
  onBackgroundImageChange: (image: string | null) => void;
  backgroundMode: 'solid' | 'gradient';
  onBackgroundModeChange: (mode: 'solid' | 'gradient') => void;
  backgroundColor: string;
  onBackgroundColorChange: (color: string) => void;
  selectedGradientId: string;
  onSelectGradient: (id: string) => void;
  selectedPatternId: string;
  onSelectPattern: (id: string) => void;
  patternOpacity: number;
  onPatternOpacityChange: (opacity: number) => void;
  patternColor: string;
  onPatternColorChange: (color: string) => void;
  vignetteIntensity: number;
  onVignetteIntensityChange: (intensity: number) => void;
  fontFamily: FontFamily;
  onFontFamilyChange: (family: FontFamily) => void;
  fontSize: number;
  onFontSizeChange: (size: number) => void;
  textColor: 'gold' | 'white' | 'black' | 'gradient';
  onTextColorChange: (color: 'gold' | 'white' | 'black' | 'gradient') => void;
  textGradientId: string;
  onTextGradientChange: (id: string) => void;
  textGradients: TextGradientPreset[];
  borderType: BorderType['id'];
  onBorderTypeChange: (type: BorderType['id']) => void;
  showTranslation: boolean;
  onShowTranslationChange: (show: boolean) => void;
  format: OutputFormat;
  exportOptions: ExportOptions;
  onExportOptionsChange: (options: ExportOptions) => void;
  onExport: () => void;
  isExporting: boolean;
}

// Stagger animation variants
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.1
    }
  }
};

const sectionVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: [0.25, 0.1, 0.25, 1] as const }
  }
};

// Glass section classes
const glassSection = 'rounded-3xl bg-white/[0.06] border border-white/[0.15] backdrop-blur-xl shadow-lg shadow-black/10 p-4 space-y-3';

export function Sidebar({
  verses,
  patterns,
  gradients,
  selectedVerseId,
  onSelectVerse,
  customVerse,
  onCustomVerseChange,
  backgroundImage,
  onBackgroundImageChange,
  backgroundMode,
  onBackgroundModeChange,
  backgroundColor,
  onBackgroundColorChange,
  selectedGradientId,
  onSelectGradient,
  selectedPatternId,
  onSelectPattern,
  patternOpacity,
  onPatternOpacityChange,
  patternColor,
  onPatternColorChange,
  vignetteIntensity,
  onVignetteIntensityChange,
  fontFamily,
  onFontFamilyChange,
  fontSize,
  onFontSizeChange,
  textColor,
  onTextColorChange,
  textGradientId,
  onTextGradientChange,
  textGradients,
  borderType,
  onBorderTypeChange,
  showTranslation,
  onShowTranslationChange,
  format,
  exportOptions,
  onExportOptionsChange,
  onExport,
  isExporting
}: SidebarProps) {
  const selectedVerse = selectedVerseId === 'custom'
    ? customVerse
    : (verses.find(v => v.id === selectedVerseId) || verses[0]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        onBackgroundImageChange(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <aside className="w-full lg:w-[360px] lg:h-screen flex flex-col overflow-hidden relative shrink-0">
      {/* Background layers */}
      <div className="absolute inset-0 bg-slate-950" />
      <div
        className="absolute inset-0 opacity-100"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg width='84' height='84' viewBox='0 0 84 84' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23d4af37' fill-opacity='0.05'%3E%3Cpath d='M42 0l10.5 10.5L63 0l10.5 10.5V31.5L63 42l10.5 10.5V73.5L63 63 52.5 73.5 42 63 31.5 73.5 21 63 10.5 73.5V52.5L21 42 10.5 31.5V10.5L21 0l10.5 10.5L42 0zm0 21L31.5 31.5 42 42l10.5-10.5L42 21zm0 42L31.5 73.5 42 84l10.5-10.5L42 63z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")",
          backgroundSize: '84px 84px'
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950 via-slate-950/98 to-[#064e3b]/60" />
      <div className="absolute inset-y-0 right-0 w-px bg-gradient-to-b from-transparent via-[#d4af37]/25 to-transparent" />

      <div className="relative z-10 h-full flex flex-col">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          className="px-5 pt-6 pb-5 border-b border-[#d4af37]/15"
        >
          <div className="flex items-center gap-3">
            <div className="relative w-11 h-11 rounded-2xl bg-[#d4af37]/10 border border-[#d4af37]/25 flex items-center justify-center">
              <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-[#d4af37]/15 to-transparent" />
              <BookOpen className="w-5 h-5 text-[#d4af37] relative" />
            </div>
            <div className="flex-1">
              <h1 className="text-[18px] leading-tight font-semibold tracking-tight text-[#d4af37]">
                Ayat Studio
              </h1>
              <p className="text-[11px] text-slate-400">Create beautiful Quran wallpapers</p>
            </div>
          </div>
          <div className="mt-4 rounded-2xl bg-white/[0.04] border border-white/[0.1] px-4 py-3 backdrop-blur-xl">
            <p className="text-[11px] text-slate-400 leading-relaxed">
              A calm, modern editor inspired by Islamic geometry. Customize verse, background, patterns, typography, and borders.
            </p>
          </div>
        </motion.div>

        {/* Scrollable Content */}
        <motion.div
          className="px-5 py-5 space-y-5 lg:flex-1 lg:overflow-y-auto"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          {/* Verse Selection */}
          <motion.section variants={sectionVariants} className={glassSection}>
            <h2 className="text-sm font-semibold text-[#d4af37] flex items-center gap-2">
              <BookOpen className="w-4 h-4" />
              Select Verse
            </h2>
            <select
              value={selectedVerseId}
              onChange={(e) => onSelectVerse(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-950/40 border border-[#d4af37]/25 text-sm text-white focus:border-[#d4af37]/70 focus:outline-none focus:ring-2 focus:ring-[#d4af37]/15 transition-colors"
            >
              <option value="custom">Custom</option>
              {verses.map((verse) => (
                <option key={verse.id} value={verse.id}>
                  {verse.surah} ({verse.reference})
                </option>
              ))}
            </select>

            {selectedVerseId === 'custom' && (
              <div className="space-y-3">
                <div className="space-y-2">
                  <label className="block text-xs text-slate-400">Arabic</label>
                  <textarea
                    value={customVerse.arabic}
                    onChange={(e) => onCustomVerseChange({ ...customVerse, arabic: e.target.value })}
                    rows={3}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-950/40 border border-[#d4af37]/25 text-sm text-white focus:border-[#d4af37]/70 focus:outline-none focus:ring-2 focus:ring-[#d4af37]/15 transition-colors resize-none"
                    style={{ direction: 'rtl' }}
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-xs text-slate-400">Translation</label>
                  <textarea
                    value={customVerse.translation}
                    onChange={(e) => onCustomVerseChange({ ...customVerse, translation: e.target.value })}
                    rows={2}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-950/40 border border-[#d4af37]/25 text-sm text-white focus:border-[#d4af37]/70 focus:outline-none focus:ring-2 focus:ring-[#d4af37]/15 transition-colors resize-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-2">
                    <label className="block text-xs text-slate-400">Surah / Label</label>
                    <input
                      value={customVerse.surah}
                      onChange={(e) => onCustomVerseChange({ ...customVerse, surah: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-950/40 border border-[#d4af37]/25 text-sm text-white focus:border-[#d4af37]/70 focus:outline-none focus:ring-2 focus:ring-[#d4af37]/15 transition-colors"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="block text-xs text-slate-400">Reference</label>
                    <input
                      value={customVerse.reference}
                      onChange={(e) => onCustomVerseChange({ ...customVerse, reference: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-950/40 border border-[#d4af37]/25 text-sm text-white focus:border-[#d4af37]/70 focus:outline-none focus:ring-2 focus:ring-[#d4af37]/15 transition-colors"
                      placeholder="e.g. 2:255"
                    />
                  </div>
                </div>
              </div>
            )}

            <div className="p-4 rounded-2xl bg-gradient-to-br from-slate-950/50 to-slate-900/30 border border-[#d4af37]/10">
              <p className="font-amiri text-right text-[22px] leading-relaxed mb-2 text-[#d4af37]" style={{ direction: 'rtl' }}>
                {selectedVerse.arabic ? `${selectedVerse.arabic.slice(0, 56)}${selectedVerse.arabic.length > 56 ? '...' : ''}` : '—'}
              </p>
              <p className="text-xs text-slate-300/90 leading-relaxed">
                {selectedVerse.translation ? `${selectedVerse.translation.slice(0, 80)}${selectedVerse.translation.length > 80 ? '...' : ''}` : '—'}
              </p>
            </div>
          </motion.section>

          {/* Background */}
          <motion.section variants={sectionVariants} className={glassSection}>
            <h2 className="text-sm font-semibold text-[#d4af37] flex items-center gap-2">
              <ImageIcon className="w-4 h-4" />
              Background
            </h2>

            {/* Image Upload */}
            <div className="space-y-2">
              <label className="block text-xs text-slate-400">Upload Image</label>
              <label className="flex items-center gap-3 p-3 rounded-2xl bg-slate-950/40 border border-[#d4af37]/25 cursor-pointer hover:border-[#d4af37]/60 hover:bg-slate-950/55 transition-colors">
                <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[#d4af37]/10 border border-[#d4af37]/20">
                  <Upload className="w-4 h-4 text-[#d4af37]" />
                </span>
                <span className="text-sm text-slate-200">Choose image...</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
              {backgroundImage && (
                <button
                  onClick={() => onBackgroundImageChange(null)}
                  className="text-xs text-rose-300/90 hover:text-rose-200 transition-colors"
                >
                  Remove image
                </button>
              )}
            </div>

            {/* Solid Color */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="block text-xs text-slate-400">Background Style</label>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onBackgroundModeChange('solid')}
                  className={`py-2.5 rounded-2xl text-xs font-semibold transition-all ${backgroundMode === 'solid'
                    ? 'bg-[#d4af37] text-slate-950'
                    : 'bg-slate-950/35 border border-white/5 text-slate-200 hover:border-[#d4af37]/25'
                    }`}
                >
                  Solid
                </button>
                <button
                  type="button"
                  onClick={() => onBackgroundModeChange('gradient')}
                  className={`py-2.5 rounded-2xl text-xs font-semibold transition-all ${backgroundMode === 'gradient'
                    ? 'bg-[#d4af37] text-slate-950'
                    : 'bg-slate-950/35 border border-white/5 text-slate-200 hover:border-[#d4af37]/25'
                    }`}
                >
                  Gradient
                </button>
              </div>

              {backgroundMode === 'solid' ? (
                <>
                  <label className="block text-xs text-slate-400">Solid Color</label>
                  <ColorPicker color={backgroundColor} onChange={onBackgroundColorChange} />
                </>
              ) : (
                <>
                  <label className="block text-xs text-slate-400">Gradient Preset</label>
                  <select
                    value={selectedGradientId}
                    onChange={(e) => onSelectGradient(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-950/40 border border-[#d4af37]/25 text-sm text-white focus:border-[#d4af37]/70 focus:outline-none focus:ring-2 focus:ring-[#d4af37]/15 transition-colors"
                  >
                    {gradients.map(g => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                  <div
                    className="h-12 rounded-2xl border border-white/5"
                    style={{ backgroundImage: gradients.find(g => g.id === selectedGradientId)?.css || 'none' }}
                  />
                </>
              )}
            </div>
          </motion.section>

          {/* Pattern */}
          <motion.section variants={sectionVariants} className={glassSection}>
            <h2 className="text-sm font-semibold text-[#d4af37] flex items-center gap-2">
              <Palette className="w-4 h-4" />
              Pattern Overlay
            </h2>
            <select
              value={selectedPatternId}
              onChange={(e) => onSelectPattern(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-950/40 border border-[#d4af37]/25 text-sm text-white focus:border-[#d4af37]/70 focus:outline-none focus:ring-2 focus:ring-[#d4af37]/15 transition-colors"
            >
              {patterns.map((pattern) => (
                <option key={pattern.id} value={pattern.id}>
                  {pattern.name}
                </option>
              ))}
            </select>
            <div className="space-y-2">
              <label className="flex justify-between text-xs text-slate-400">
                <span>Pattern Intensity</span>
                <span className="text-[#d4af37] font-medium">{patternOpacity}%</span>
              </label>
              <input
                type="range"
                min="0"
                max="100"
                value={patternOpacity}
                onChange={(e) => onPatternOpacityChange(Number(e.target.value))}
                className="w-full h-1.5 bg-slate-800 rounded-full appearance-none cursor-pointer accent-[#d4af37]"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs text-slate-400">Pattern Color</label>
              <ColorPicker color={patternColor} onChange={onPatternColorChange} />
            </div>
          </motion.section>

          {/* Vignette */}
          <motion.section variants={sectionVariants} className={glassSection}>
            <h2 className="text-sm font-semibold text-[#d4af37]">Vignette Effect</h2>
            <div className="space-y-2">
              <label className="flex justify-between text-xs text-slate-400">
                <span>Darken Edges</span>
                <span className="text-[#d4af37] font-medium">{vignetteIntensity}%</span>
              </label>
              <input
                type="range"
                min="0"
                max="100"
                value={vignetteIntensity}
                onChange={(e) => onVignetteIntensityChange(Number(e.target.value))}
                className="w-full h-1.5 bg-slate-800 rounded-full appearance-none cursor-pointer accent-[#d4af37]"
              />
            </div>
          </motion.section>

          {/* Typography */}
          <motion.section variants={sectionVariants} className={glassSection}>
            <h2 className="text-sm font-semibold text-[#d4af37] flex items-center gap-2">
              <Type className="w-4 h-4" />
              Typography
            </h2>

            {/* Font Family */}
            <div className="space-y-2">
              <label className="block text-xs text-slate-400">Arabic Font</label>
              <select
                value={fontFamily}
                onChange={(e) => onFontFamilyChange(e.target.value as FontFamily)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-950/40 border border-[#d4af37]/25 text-sm text-white focus:border-[#d4af37]/70 focus:outline-none focus:ring-2 focus:ring-[#d4af37]/15 transition-colors"
              >
                <option value="Amiri">Amiri (Classical)</option>
                <option value="Lateef">Lateef (Elegant)</option>
                <option value="Scheherazade">Scheherazade New (Traditional)</option>
                <option value="Reem Kufi">Reem Kufi (Modern Kufic)</option>
                <option value="Noto Naskh">Noto Naskh (Readable)</option>
                <option value="Cairo">Cairo (Contemporary)</option>
                <option value="Tajawal">Tajawal (Modern)</option>
                <option value="Almarai">Almarai (Bold)</option>
                <option value="Noto Sans Arabic">Noto Sans Arabic (Clean)</option>
                <option value="DM Mono">DM Mono (Monospace)</option>
                <option value="Ruwudu">Ruwudu (Calligraphy)</option>
                <option value="IBM Plex Sans Arabic">IBM Plex Sans (Professional)</option>
              </select>
              {/* Font Preview */}
              <div className="p-4 rounded-2xl bg-gradient-to-br from-slate-950/45 to-slate-900/25 border border-[#d4af37]/10 text-center">
                <p
                  className="text-[26px] leading-relaxed text-[#d4af37]"
                  style={{
                    direction: 'rtl',
                    fontFamily:
                      fontFamily === 'Amiri'
                        ? 'Amiri, serif'
                        : fontFamily === 'Lateef'
                          ? 'Lateef, cursive'
                          : fontFamily === 'Scheherazade'
                            ? 'Scheherazade New, serif'
                            : fontFamily === 'Reem Kufi'
                              ? 'Reem Kufi, sans-serif'
                              : fontFamily === 'Noto Naskh'
                                ? 'Noto Naskh Arabic, serif'
                                : fontFamily === 'Cairo'
                                  ? 'Cairo, sans-serif'
                                  : fontFamily === 'Tajawal'
                                    ? 'Tajawal, sans-serif'
                                    : fontFamily === 'Almarai'
                                      ? 'Almarai, sans-serif'
                                      : fontFamily === 'Noto Sans Arabic'
                                        ? 'Noto Sans Arabic, sans-serif'
                                        : fontFamily === 'DM Mono'
                                          ? 'DM Mono, monospace'
                                          : fontFamily === 'Ruwudu'
                                            ? 'Ruwudu, serif'
                                            : 'IBM Plex Sans Arabic, sans-serif'
                  }}
                >
                  بسم الله
                </p>
                <p className="text-xs text-slate-500 mt-1">{fontFamily}</p>
              </div>
            </div>

            {/* Font Size */}
            <div className="space-y-2">
              <label className="flex justify-between text-xs text-slate-400">
                <span>Font Size</span>
                <span className="text-[#d4af37] font-medium">{fontSize}px</span>
              </label>
              <input
                type="range"
                min="24"
                max="120"
                value={fontSize}
                onChange={(e) => onFontSizeChange(Number(e.target.value))}
                className="w-full h-1.5 bg-slate-800 rounded-full appearance-none cursor-pointer accent-[#d4af37]"
              />
            </div>

            {/* Text Color - now with 4 options including gold-gradient */}
            {/* Text Color */}
            <div className="space-y-3">
              <label className="block text-xs text-slate-400">Text Color</label>
              <div className="grid grid-cols-4 gap-2">
                {(['gold', 'white', 'black', 'gradient'] as const).map((color) => (
                  <button
                    key={color}
                    onClick={() => onTextColorChange(color)}
                    className={`py-2.5 px-2 rounded-2xl text-xs capitalize transition-all active:scale-[0.99] ${textColor === color ? 'ring-2 ring-[#d4af37]/80 ring-offset-2 ring-offset-slate-950/60' : 'hover:ring-1 hover:ring-[#d4af37]/25'
                      } ${color === 'gold'
                        ? 'bg-gradient-to-br from-[#d4af37] to-[#b8941f] text-slate-950 font-semibold'
                        : color === 'white'
                          ? 'bg-white text-slate-950 font-semibold'
                          : color === 'black'
                            ? 'bg-slate-950 text-white border border-slate-700'
                            : 'bg-gradient-to-br from-slate-800 to-slate-900 border border-white/10 text-slate-200'
                      }`}
                  >
                    {color === 'gradient' ? 'Gradient' : color}
                  </button>
                ))}
              </div>

              {/* Gradient Selector - Only show when gradient is selected */}
              {textColor === 'gradient' && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="grid grid-cols-4 gap-2 pt-2"
                >
                  {textGradients.map((gradient) => (
                    <button
                      key={gradient.id}
                      onClick={() => onTextGradientChange(gradient.id)}
                      className={`group relative aspect-square rounded-xl border transition-all overflow-hidden ${textGradientId === gradient.id
                        ? 'border-[#d4af37] ring-2 ring-[#d4af37]/20 scale-105'
                        : 'border-white/10 hover:border-white/30 hover:scale-105'
                        }`}
                    >
                      <div
                        className="absolute inset-0"
                        style={{ background: gradient.css }}
                      />
                      {textGradientId === gradient.id && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                          <div className="w-1.5 h-1.5 rounded-full bg-white shadow-sm" />
                        </div>
                      )}
                    </button>
                  ))}
                </motion.div>
              )}
            </div>
          </motion.section>

          {/* Frame/Border Selection */}
          <motion.section variants={sectionVariants} className={glassSection}>
            <h2 className="text-sm font-semibold text-[#d4af37] flex items-center gap-2">
              <Frame className="w-4 h-4" />
              Border Style
            </h2>
            <select
              value={borderType}
              onChange={(e) => onBorderTypeChange(e.target.value as BorderType['id'])}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-950/40 border border-[#d4af37]/25 text-sm text-white focus:border-[#d4af37]/70 focus:outline-none focus:ring-2 focus:ring-[#d4af37]/15 transition-colors"
            >
              {borderTypes.map((border) => (
                <option key={border.id} value={border.id}>
                  {border.name} - {border.description}
                </option>
              ))}
            </select>
            <label className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-slate-950/40 border border-white/5 cursor-pointer hover:border-[#d4af37]/25 transition-colors">
              <div>
                <div className="text-sm text-slate-200">Show translation</div>
                <div className="text-xs text-slate-500">Include English below the verse</div>
              </div>
              <input
                type="checkbox"
                checked={showTranslation}
                onChange={(e) => onShowTranslationChange(e.target.checked)}
                className="w-4 h-4 rounded border-[#d4af37]/30 bg-slate-950/40 text-[#d4af37] focus:ring-[#d4af37]/30"
              />
            </label>
          </motion.section>
        </motion.div>

        {/* Export Section */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.6, ease: 'easeOut' }}
          className="px-5 py-3 border-t border-[#d4af37]/15 bg-white/[0.03] backdrop-blur-xl"
        >
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-sm font-semibold text-[#d4af37] flex items-center gap-2">
              <Download className="w-4 h-4" />
              Export
            </h2>
            <span className="text-[11px] text-slate-500 tabular-nums">
              {format.label} · {exportSize(format, exportOptions.scale).width}×{exportSize(format, exportOptions.scale).height}
            </span>
          </div>
          <div className="flex gap-2 mb-2">
            <div role="radiogroup" aria-label="File type" className="flex flex-1 rounded-xl bg-slate-950/40 border border-white/5 p-0.5">
              {fileTypes.map(t => (
                <button
                  key={t.id}
                  role="radio"
                  aria-checked={exportOptions.fileType === t.id}
                  onClick={() => onExportOptionsChange({ ...exportOptions, fileType: t.id })}
                  className={`flex-1 rounded-[10px] py-1.5 text-[11px] font-semibold transition-colors ${exportOptions.fileType === t.id ? 'bg-[#d4af37]/15 text-[#d4af37]' : 'text-slate-400 hover:text-slate-200'}`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <div role="radiogroup" aria-label="Resolution" className="flex rounded-xl bg-slate-950/40 border border-white/5 p-0.5">
              {scales.map(s => {
                const supported = isScaleSupported(format, s);
                return (
                  <button
                    key={s}
                    role="radio"
                    aria-checked={exportOptions.scale === s}
                    disabled={!supported}
                    title={supported ? `${exportSize(format, s).width}×${exportSize(format, s).height}` : 'Too large for the browser to render'}
                    onClick={() => onExportOptionsChange({ ...exportOptions, scale: s })}
                    className={`w-9 rounded-[10px] py-1.5 text-[11px] font-semibold transition-colors disabled:opacity-30 disabled:cursor-not-allowed ${exportOptions.scale === s ? 'bg-[#d4af37]/15 text-[#d4af37]' : 'text-slate-400 hover:text-slate-200'}`}
                  >
                    {s}×
                  </button>
                );
              })}
            </div>
          </div>
          <motion.button
            onClick={() => !isExporting && onExport()}
            disabled={isExporting}
            whileTap={isExporting ? {} : { scale: 0.98 }}
            className="w-full flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold bg-[#d4af37] text-slate-950 hover:bg-[#e0bd4a] transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isExporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            {isExporting ? 'Rendering…' : 'Download wallpaper'}
          </motion.button>
        </motion.div>
      </div>
    </aside>
  );
}
