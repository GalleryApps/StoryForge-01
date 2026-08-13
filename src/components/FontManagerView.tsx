import React, { useState, useEffect } from 'react';
import {
  Type,
  Check,
  Sparkles,
  Sliders,
  RefreshCw,
  Layers,
  BookOpen,
  Info
} from 'lucide-react';
import { useStory } from '../context/StoryContext';
import { TypographySettings } from '../types';
import { detectSystemFonts, POPULAR_FONTS, TYPOGRAPHY_PRESETS } from '../utils/fontDetector';

export const FontManagerView: React.FC = () => {
  const { book, updateTypography } = useStory();
  const [detectedSystemFonts, setDetectedSystemFonts] = useState<string[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [previewText, setPreviewText] = useState('It is a universally acknowledged truth that Monday mornings are intolerable, but until the eighth of October, no one had suspected they were also mathematically fraudulent.');

  useEffect(() => {
    handleScanFonts();
  }, []);

  const handleScanFonts = async () => {
    setIsScanning(true);
    try {
      const fonts = await detectSystemFonts();
      setDetectedSystemFonts(fonts);
    } catch (e) {
      console.warn('Font scan error:', e);
    } finally {
      setIsScanning(false);
    }
  };

  const typography = book.typography;

  const handleApplyPreset = (presetKey: keyof typeof TYPOGRAPHY_PRESETS) => {
    updateTypography(TYPOGRAPHY_PRESETS[presetKey]);
  };

  const handleUpdateElement = (
    section: keyof TypographySettings,
    field: string,
    value: any
  ) => {
    const updated = {
      ...typography,
      [section]: typeof typography[section] === 'object'
        ? { ...(typography[section] as any), [field]: value }
        : value,
    };
    updateTypography(updated);
  };

  return (
    <div className="flex-1 flex flex-col h-[calc(100vh-85px)] overflow-hidden bg-slate-50 text-slate-800">
      {/* Top Header */}
      <div className="px-6 py-3 bg-white border-b border-slate-200 flex items-center justify-between shadow-2xs">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
            <Type className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              Typography & Font Fallback Architecture
            </h2>
            <p className="text-[11px] text-slate-500">
              Configure system fonts, web typography stacks, paragraph metrics, and page sizing for digital and print publication.
            </p>
          </div>
        </div>

        {/* Presets */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono text-slate-400">Apply Preset:</span>
          <button
            onClick={() => handleApplyPreset('literary')}
            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs text-slate-700 border border-slate-200 font-medium transition"
          >
            Literary Novel
          </button>
          <button
            onClick={() => handleApplyPreset('satirical')}
            className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-semibold hover:bg-indigo-100 transition"
          >
            Illustrated Satire
          </button>
          <button
            onClick={() => handleApplyPreset('comic')}
            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs text-slate-700 border border-slate-200 font-medium transition"
          >
            Comic & Graphic
          </button>
          <button
            onClick={() => handleApplyPreset('writing_manual')}
            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs text-slate-700 border border-slate-200 font-medium transition"
          >
            Writing Manual
          </button>
        </div>
      </div>

      {/* Main Grid: Font Configuration Panels & Live Preview */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 p-6 overflow-hidden">
        {/* Left: Font Stacks & Sliders (7 cols) */}
        <div className="lg:col-span-7 overflow-y-auto space-y-5 pr-2">
          {/* Section 1: Body Text Typography */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-xs uppercase tracking-wider text-slate-700 flex items-center gap-2">
                <BookOpen className="w-3.5 h-3.5 text-indigo-600" />
                Body Text & Paragraph Metrics
              </h3>
              <span className="text-[10px] font-mono text-slate-400">Primary Reading Engine</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">Font Family</label>
                <select
                  value={typography.bodyText.family}
                  onChange={e => handleUpdateElement('bodyText', 'family', e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-900 focus:outline-none focus:border-indigo-500 focus:bg-white"
                >
                  <optgroup label="Curated Fonts">
                    {POPULAR_FONTS.map(f => (
                      <option key={f.name} value={f.name}>
                        {f.name} ({f.category})
                      </option>
                    ))}
                  </optgroup>
                  {detectedSystemFonts.length > 0 && (
                    <optgroup label="Detected Native System Fonts">
                      {detectedSystemFonts.map(sf => (
                        <option key={sf} value={sf}>
                          {sf} (System Native)
                        </option>
                      ))}
                    </optgroup>
                  )}
                </select>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Font Size (pt): {typography.bodyText.sizePt}pt</label>
                <input
                  type="range"
                  min={8}
                  max={18}
                  step={0.5}
                  value={typography.bodyText.sizePt}
                  onChange={e => handleUpdateElement('bodyText', 'sizePt', parseFloat(e.target.value))}
                  className="w-full accent-indigo-600"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Line Height: {typography.bodyText.lineHeight}</label>
                <input
                  type="range"
                  min={1.2}
                  max={2.2}
                  step={0.05}
                  value={typography.bodyText.lineHeight}
                  onChange={e => handleUpdateElement('bodyText', 'lineHeight', parseFloat(e.target.value))}
                  className="w-full accent-indigo-600"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">First-Line Indent (mm): {typography.paragraphIndent}mm</label>
                <input
                  type="range"
                  min={0}
                  max={12}
                  step={0.5}
                  value={typography.paragraphIndent || 4}
                  onChange={e => updateTypography({ ...typography, paragraphIndent: parseFloat(e.target.value) })}
                  className="w-full accent-indigo-600"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Chapter Headings & Display */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-xs uppercase tracking-wider text-slate-700 flex items-center gap-2">
                <Type className="w-3.5 h-3.5 text-indigo-600" />
                Chapter Headings & Display Titles
              </h3>
              <span className="text-[10px] font-mono text-slate-400">Cover & Section Hierarchy</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">Heading Font Family</label>
                <select
                  value={typography.chapterHeadings.family}
                  onChange={e => handleUpdateElement('chapterHeadings', 'family', e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-900 focus:outline-none focus:border-indigo-500 focus:bg-white"
                >
                  {POPULAR_FONTS.map(f => (
                    <option key={f.name} value={f.name}>
                      {f.name} ({f.category})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Heading Size (pt): {typography.chapterHeadings.sizePt}pt</label>
                <input
                  type="range"
                  min={14}
                  max={36}
                  step={1}
                  value={typography.chapterHeadings.sizePt}
                  onChange={e => handleUpdateElement('chapterHeadings', 'sizePt', parseFloat(e.target.value))}
                  className="w-full accent-indigo-600"
                />
              </div>
            </div>
          </div>

          {/* Section 3: System Font Scanner */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 shadow-xs">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-xs uppercase tracking-wider text-slate-700 flex items-center gap-2">
                <Sliders className="w-3.5 h-3.5 text-indigo-600" />
                System Native Font Detector ({detectedSystemFonts.length} Found)
              </h3>
              <button
                onClick={handleScanFonts}
                disabled={isScanning}
                className="flex items-center gap-1 text-[11px] bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded-lg border border-slate-200 text-slate-700 font-medium transition"
              >
                <RefreshCw className={`w-3 h-3 ${isScanning ? 'animate-spin' : ''}`} />
                <span>Rescan</span>
              </button>
            </div>
            <p className="text-xs text-slate-500">
              StoryForge probes the local host system for high-grade installed publishing fonts (e.g. Garamond, Baskerville, Helvetica Neue).
            </p>
            <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
              {detectedSystemFonts.map(sf => (
                <span key={sf} className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-[10px] font-mono text-slate-700">
                  {sf}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Live Page Typesetting Preview (5 cols) */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between overflow-hidden shadow-xs">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-xs uppercase tracking-wider text-slate-700">
                Live Typesetting Preview
              </h3>
              <span className="text-[10px] font-mono text-indigo-600 font-semibold">
                {typography.bodyText.family} • {typography.bodyText.sizePt}pt
              </span>
            </div>

            <div className="mt-4 p-6 bg-[#fdfcfa] text-slate-900 rounded-lg shadow-inner border border-slate-200 min-h-[380px] space-y-4">
              <h2
                className="font-bold text-slate-950 border-b border-slate-200 pb-2"
                style={{
                  fontFamily: typography.chapterHeadings.family,
                  fontSize: `${typography.chapterHeadings.sizePt * 0.9}px`,
                }}
              >
                Chapter 1: The Discrepancy of 8:03 AM
              </h2>

              <p
                className="text-slate-800 text-justify"
                style={{
                  fontFamily: typography.bodyText.family,
                  fontSize: `${typography.bodyText.sizePt}px`,
                  lineHeight: typography.bodyText.lineHeight,
                  textIndent: `${typography.paragraphIndent || 4}mm`,
                }}
              >
                {previewText}
              </p>

              <div
                className="italic border-l-2 border-indigo-600 pl-3 py-1 text-slate-800"
                style={{
                  fontFamily: typography.dialogue.family || typography.bodyText.family,
                  fontSize: `${typography.dialogue.sizePt}px`,
                }}
              >
                <strong>ARTHUR:</strong> "Fourteen minutes. It isn't an error in the sum; it's an error in the universe."
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span className="flex items-center gap-1 text-[11px]">
              <Info className="w-3.5 h-3.5 text-indigo-600" />
              Settings persist across PDF and EPUB exports.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
