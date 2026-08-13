import React, { useState } from 'react';
import { Type, Check, Sliders, Lock, HelpCircle, Eye } from 'lucide-react';
import { useStory } from '../../context/StoryContext';
import { StyleApplicationScope, TextHierarchyStyleItem, TextHierarchyStyles } from '../../types';
import { POPULAR_FONTS } from '../../utils/fontDetector';

interface TypographyPanelProps {
  selectedScope: StyleApplicationScope;
}

export const TypographyPanel: React.FC<TypographyPanelProps> = ({ selectedScope }) => {
  const { masterStyle, updateMasterStyle } = useStory();
  const typo = masterStyle.typographyHierarchy;

  const [selectedTag, setSelectedTag] = useState<keyof TextHierarchyStyles>('body');

  const updateItem = (tag: keyof TextHierarchyStyles, patch: Partial<TextHierarchyStyleItem>) => {
    updateMasterStyle(prev => ({
      ...prev,
      typographyHierarchy: {
        ...prev.typographyHierarchy,
        [tag]: {
          ...prev.typographyHierarchy[tag],
          ...patch
        }
      }
    }));
  };

  const currentItem = typo[selectedTag];

  const tagsList: { key: keyof TextHierarchyStyles; label: string; group: string }[] = [
    { key: 'h1', label: 'Heading 1 (Book / Title)', group: 'Headings' },
    { key: 'h2', label: 'Heading 2 (Chapter Title)', group: 'Headings' },
    { key: 'h3', label: 'Heading 3 (Section / Scene)', group: 'Headings' },
    { key: 'h4', label: 'Heading 4 (Subheading)', group: 'Headings' },
    { key: 'body', label: 'Body Text', group: 'Prose & Reading' },
    { key: 'leadParagraph', label: 'Lead Paragraph (Opening)', group: 'Prose & Reading' },
    { key: 'dialogue', label: 'Dialogue Lines', group: 'Prose & Reading' },
    { key: 'quote', label: 'Blockquote / Epigraph', group: 'Prose & Reading' },
    { key: 'pullQuote', label: 'Editorial Pull Quote', group: 'Prose & Reading' },
    { key: 'caption', label: 'Image Caption', group: 'Annotation & Meta' },
    { key: 'footnote', label: 'Footnote / Citation', group: 'Annotation & Meta' },
    { key: 'exercise', label: 'Exercise Header & Body', group: 'Worksheets & Labs' },
    { key: 'example', label: 'Example Box', group: 'Worksheets & Labs' },
    { key: 'tip', label: 'Tip & Strategy Box', group: 'Worksheets & Labs' },
    { key: 'warning', label: 'Warning Box', group: 'Worksheets & Labs' },
    { key: 'callout', label: 'Callout Box', group: 'Worksheets & Labs' },
    { key: 'comicSpeechBubble', label: 'Comic Speech Lettering', group: 'Graphic & Comic' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Type className="w-4 h-4 text-indigo-600" />
            Universal Typographic Hierarchy
          </h2>
          <p className="text-xs text-slate-500">
            Define point sizes, leading, tracking, weight, and font families for every narrative and structural element.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-indigo-50 px-3 py-1 rounded-lg border border-indigo-100 text-indigo-700 text-xs font-semibold">
          <Lock className="w-3.5 h-3.5" />
          <span>Hierarchy Locked</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Tag Selector */}
        <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-2xs space-y-2">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider px-2 pt-1">
            Hierarchy Roles
          </div>
          <div className="space-y-1 max-h-[520px] overflow-y-auto pr-1">
            {tagsList.map(t => {
              const item = typo[t.key];
              const isSelected = selectedTag === t.key;
              return (
                <button
                  key={t.key}
                  onClick={() => setSelectedTag(t.key)}
                  className={`w-full text-left px-3 py-2 rounded-lg text-xs transition flex items-center justify-between ${
                    isSelected
                      ? 'bg-indigo-600 text-white font-semibold shadow-xs'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div>
                    <span className="block">{t.label}</span>
                    <span className={`text-[10px] font-mono ${isSelected ? 'text-indigo-200' : 'text-slate-400'}`}>
                      {item.family} • {item.sizePt}pt
                    </span>
                  </div>
                  <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded ${isSelected ? 'bg-indigo-700 text-white' : 'bg-slate-100 text-slate-500'}`}>
                    {item.weight}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Middle & Right: Inspector & Live Specimen Preview */}
        <div className="lg:col-span-2 space-y-4">
          {/* Tag Editor Form */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[11px] font-bold text-indigo-600 uppercase tracking-wider">
                  Target: {tagsList.find(t => t.key === selectedTag)?.label}
                </span>
                <h3 className="text-sm font-bold text-slate-900">
                  Font & Metric Controls
                </h3>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Font Family Selector */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Font Family
                </label>
                <select
                  value={currentItem.family}
                  onChange={e => updateItem(selectedTag, { family: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium text-slate-800 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                >
                  {POPULAR_FONTS.map(f => (
                    <option key={f.name} value={f.name}>
                      {f.name} ({f.category})
                    </option>
                  ))}
                </select>
              </div>

              {/* Font Weight */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Font Weight ({currentItem.weight})
                </label>
                <select
                  value={currentItem.weight}
                  onChange={e => updateItem(selectedTag, { weight: Number(e.target.value) })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium text-slate-800 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                >
                  <option value={300}>300 - Light</option>
                  <option value={400}>400 - Regular / Normal</option>
                  <option value={500}>500 - Medium</option>
                  <option value={600}>600 - Semi-Bold</option>
                  <option value={700}>700 - Bold</option>
                  <option value={800}>800 - Extra Bold</option>
                  <option value={900}>900 - Black</option>
                </select>
              </div>

              {/* Font Size (pt) */}
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                  <span>Size: {currentItem.sizePt} pt</span>
                </div>
                <input
                  type="range"
                  min={7}
                  max={48}
                  step={0.5}
                  value={currentItem.sizePt}
                  onChange={e => updateItem(selectedTag, { sizePt: parseFloat(e.target.value) })}
                  className="w-full accent-indigo-600"
                />
              </div>

              {/* Line Height */}
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                  <span>Line Height: {currentItem.lineHeight}</span>
                </div>
                <input
                  type="range"
                  min={1.0}
                  max={2.4}
                  step={0.05}
                  value={currentItem.lineHeight}
                  onChange={e => updateItem(selectedTag, { lineHeight: parseFloat(e.target.value) })}
                  className="w-full accent-indigo-600"
                />
              </div>

              {/* Letter Spacing (Tracking) */}
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                  <span>Letter Spacing: {currentItem.letterSpacing} em</span>
                </div>
                <input
                  type="range"
                  min={-0.05}
                  max={0.2}
                  step={0.01}
                  value={currentItem.letterSpacing}
                  onChange={e => updateItem(selectedTag, { letterSpacing: parseFloat(e.target.value) })}
                  className="w-full accent-indigo-600"
                />
              </div>

              {/* Text Transform */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Casing Transform
                </label>
                <select
                  value={currentItem.textTransform || 'none'}
                  onChange={e => updateItem(selectedTag, { textTransform: e.target.value as any })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium text-slate-800 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                >
                  <option value="none">None (Standard)</option>
                  <option value="uppercase">UPPERCASE</option>
                  <option value="capitalize">Capitalize Words</option>
                  <option value="lowercase">lowercase</option>
                </select>
              </div>
            </div>

            {/* Quick Styling Toggles */}
            <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
              <button
                onClick={() => updateItem(selectedTag, { isItalic: !currentItem.isItalic })}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
                  currentItem.isItalic
                    ? 'bg-indigo-50 border-indigo-200 text-indigo-700 font-semibold'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                Italic Toggle
              </button>
              <button
                onClick={() => updateItem(selectedTag, { isSmallCaps: !currentItem.isSmallCaps })}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
                  currentItem.isSmallCaps
                    ? 'bg-indigo-50 border-indigo-200 text-indigo-700 font-semibold'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                Small Caps
              </button>
            </div>
          </div>

          {/* Live Type Specimen Preview Box */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-2xs space-y-3">
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              <span>Live Render Specimen</span>
              <span>{currentItem.family} @ {currentItem.sizePt}pt</span>
            </div>

            <div
              className="p-6 rounded-lg bg-slate-50/60 border border-slate-200/80 transition"
              style={{
                fontFamily: currentItem.family,
                fontSize: `${currentItem.sizePt * 1.33}px`,
                fontWeight: currentItem.weight,
                lineHeight: currentItem.lineHeight,
                letterSpacing: `${currentItem.letterSpacing}em`,
                textTransform: currentItem.textTransform || 'none',
                fontStyle: currentItem.isItalic ? 'italic' : 'normal',
                fontVariant: currentItem.isSmallCaps ? 'small-caps' : 'normal',
                color: masterStyle.colorPalette.text,
              }}
            >
              {selectedTag === 'h1' && 'The Architect of Unforgiving Mondays'}
              {selectedTag === 'h2' && 'Chapter I: The Ledger of Small Defiances'}
              {selectedTag === 'h3' && 'Section 2: The Red Ink in the Drawer'}
              {selectedTag === 'body' && 'Arthur Vance placed his worn mechanical pencil precisely parallel to the edge of the municipal ledger. In Department 4-B, precision was not merely an administrative habit; it was the sole recognized form of insubordination.'}
              {selectedTag === 'dialogue' && '“If we adjust the chronological variance by even three minutes,” Maria whispered, “the entire ninth floor will arrive before Tuesday.”'}
              {selectedTag === 'quote' && '“Every empire collapses not from barbarians at the gates, but from the slow, deliberate misplacement of index cards.”'}
              {selectedTag === 'caption' && 'Fig 1.2: Cross-sectional perspective of the municipal filing catacombs.'}
              {selectedTag === 'exercise' && 'CRAFT EXERCISE: Write a 150-word scene where an object holds unexpressed hostility.'}
              {selectedTag === 'warning' && 'WARNING: Avoid adjective stacking when establishing high-stakes institutional urgency.'}
              {selectedTag === 'tip' && 'TIP: Ground emotional stakes in concrete tactile resistance.'}
              {selectedTag === 'comicSpeechBubble' && 'WE HAVE EXACTLY FOUR MINUTES UNTIL THE CLOCKTOWER STRIKES!'}
              {!['h1', 'h2', 'h3', 'body', 'dialogue', 'quote', 'caption', 'exercise', 'warning', 'tip', 'comicSpeechBubble'].includes(selectedTag) &&
                'The quick brown fox jumps over the lazy dog. 0123456789'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
