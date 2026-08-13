import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import {
  BookDocument,
  BookType,
  Chapter,
  PageElement,
  BookPage,
  CharacterBibleEntry,
  ContinuityFact,
  TypographySettings,
  PdfExportSettings,
  AiModelConfig,
  StoryArchetype,
  StoryInputFormData,
  StoryBlueprint,
  StoryTemplate,
  MasterStyleProfile,
  MasterStylePreset,
  StyleApplicationScope,
  StyleAuditIssue,
  StyleOverrideScopeData,
  ElementStyleOverride,
} from '../types';
import { DEFAULT_SATIRE_BOOK } from '../data/defaultBook';
import { TYPOGRAPHY_PRESETS } from '../utils/fontDetector';
import { BUILT_IN_TEMPLATES, getInitialFormData } from '../data/storyInputDefaults';
import { getDefaultMasterStyleProfile, MASTER_STYLE_PRESETS, ALL_STYLE_PRESET_OPTIONS } from '../data/stylePresets';
import { buildMasterArtDirectionPrompt, autoHarmonizeChapterColors } from '../utils/styleEngineResolver';

export interface StoryContextType {
  book: BookDocument;
  savedBooks: BookDocument[];
  activeView: 'editor' | 'preview' | 'memory_engine' | 'manual_lab' | 'font_manager' | 'story_architect' | 'style_manager';
  activeChapterIdx: number;
  activeSceneIdx: number;
  activePageIdx: number;
  aiConfig: AiModelConfig;
  isAiGenerating: boolean;
  aiStatusMessage: string;
  totalPageCount: number;
  pageLimitWarning: boolean;
  
  // Universal Style Engine State
  masterStyle: MasterStyleProfile;
  updateMasterStyle: (updater: (prev: MasterStyleProfile) => MasterStyleProfile) => void;
  applyStylePreset: (presetKey: MasterStylePreset) => void;
  applyStyleScope: (scope: StyleApplicationScope, targetId?: string, overrideData?: Partial<MasterStyleProfile>) => void;
  applyElementOverride: (chIdx: number, scIdx: number, pgIdx: number, elIdx: number, override: ElementStyleOverride) => void;
  clearElementOverride: (chIdx: number, scIdx: number, pgIdx: number, elIdx: number) => void;
  saveStyleVersion: (note?: string) => void;
  restoreStyleVersion: (versionId: string) => void;
  restyleEntireBookAi: (userPrompt: string) => Promise<void>;
  runStyleAuditAi: () => Promise<StyleAuditIssue[]>;
  applyArtDirectorPatch: (patch: Partial<MasterStyleProfile>) => void;
  harmonizeChaptersAi: () => Promise<void>;

  // Structured Story Input System State
  selectedArchetype: StoryArchetype;
  storyInputState: StoryInputFormData;
  activeStoryBlueprint: StoryBlueprint | null;
  savedStoryTemplates: StoryTemplate[];
  
  setSelectedArchetype: (archetype: StoryArchetype) => void;
  setStoryInputState: React.Dispatch<React.SetStateAction<StoryInputFormData>>;
  setActiveStoryBlueprint: React.Dispatch<React.SetStateAction<StoryBlueprint | null>>;
  saveStoryTemplate: (name: string, description: string) => void;
  loadStoryTemplate: (templateId: string) => void;
  deleteStoryTemplate: (templateId: string) => void;
  applyBlueprintToBook: (blueprint: StoryBlueprint) => void;

  // Navigation & View
  setActiveView: (view: 'editor' | 'preview' | 'memory_engine' | 'manual_lab' | 'font_manager' | 'story_architect' | 'style_manager') => void;
  setActiveChapterIdx: (idx: number) => void;
  setActiveSceneIdx: (idx: number) => void;
  setActivePageIdx: (idx: number) => void;
  setAiConfig: React.Dispatch<React.SetStateAction<AiModelConfig>>;
  
  // Book Operations
  updateBook: (updater: (prev: BookDocument) => BookDocument) => void;
  updateTypography: (typography: TypographySettings) => void;
  updatePdfSettings: (pdfSettings: PdfExportSettings) => void;
  createNewBook: (type: BookType, title: string, author?: string) => void;
  createNewVolume: () => void;
  switchBook: (bookId: string) => void;
  
  // Content Editing
  updateElementContent: (chIdx: number, scIdx: number, pgIdx: number, elIdx: number, content: string, speaker?: string) => void;
  addElement: (chIdx: number, scIdx: number, pgIdx: number, element: PageElement) => void;
  deleteElement: (chIdx: number, scIdx: number, pgIdx: number, elIdx: number) => void;
  addPage: (chIdx: number, scIdx: number, layout?: any) => void;
  deletePage: (chIdx: number, scIdx: number, pgIdx: number) => void;
  
  // AI Operations
  generateChapterAi: (instruction: string) => Promise<void>;
  continueStoryAi: (fromPage?: number, instruction?: string) => Promise<void>;
  regenerateIllustrationAi: (chIdx: number, scIdx: number, pgIdx: number, elIdx: number, customPrompt?: string) => Promise<void>;
  extractContinuityFactsAi: (chIdx: number) => Promise<void>;
  
  // Memory Operations
  toggleContinuityFact: (factId: string) => void;
  addContinuityFact: (fact: string, category: any) => void;
  updateCharacterBible: (charId: string, updates: Partial<CharacterBibleEntry>) => void;
  addCharacter: (character: CharacterBibleEntry) => void;
  toggleVisualStyleLock: () => void;
}

const StoryContext = createContext<StoryContextType | undefined>(undefined);

const STORAGE_KEY = 'storyforge_active_book_v2';
const SAVED_BOOKS_KEY = 'storyforge_all_books_v2';
const TEMPLATES_STORAGE_KEY = 'storyforge_story_templates_v2';
const BLUEPRINT_STORAGE_KEY = 'storyforge_active_blueprint_v2';
const MASTER_STYLE_STORAGE_KEY = 'storyforge_master_style_v2';


export const StoryProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [book, setBook] = useState<BookDocument>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.warn('Failed to parse saved book:', e);
    }
    return DEFAULT_SATIRE_BOOK;
  });

  const [savedBooks, setSavedBooks] = useState<BookDocument[]>(() => {
    try {
      const saved = localStorage.getItem(SAVED_BOOKS_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.warn('Failed to parse saved books list:', e);
    }
    return [DEFAULT_SATIRE_BOOK];
  });

  const [activeView, setActiveView] = useState<'editor' | 'preview' | 'memory_engine' | 'manual_lab' | 'font_manager' | 'story_architect'>('story_architect');
  const [activeChapterIdx, setActiveChapterIdx] = useState<number>(0);
  const [activeSceneIdx, setActiveSceneIdx] = useState<number>(0);
  const [activePageIdx, setActivePageIdx] = useState<number>(0);

  // Structured Story Input System State
  const [selectedArchetype, setSelectedArchetype] = useState<StoryArchetype>('satire');
  
  const [storyInputState, setStoryInputState] = useState<StoryInputFormData>(() => {
    try {
      const savedInput = localStorage.getItem('storyforge_input_form_v2');
      if (savedInput) return JSON.parse(savedInput);
    } catch (e) {
      console.warn('Failed to parse saved story input form:', e);
    }
    return getInitialFormData('satire');
  });

  const [activeStoryBlueprint, setActiveStoryBlueprint] = useState<StoryBlueprint | null>(() => {
    try {
      const savedBlueprint = localStorage.getItem(BLUEPRINT_STORAGE_KEY);
      if (savedBlueprint) return JSON.parse(savedBlueprint);
    } catch (e) {
      console.warn('Failed to parse saved story blueprint:', e);
    }
    return null;
  });

  const [savedStoryTemplates, setSavedStoryTemplates] = useState<StoryTemplate[]>(() => {
    try {
      const saved = localStorage.getItem(TEMPLATES_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return [...BUILT_IN_TEMPLATES, ...parsed.filter((p: StoryTemplate) => !p.isBuiltIn)];
      }
    } catch (e) {
      console.warn('Failed to parse templates:', e);
    }
    return BUILT_IN_TEMPLATES;
  });

  // Save story input form state changes
  useEffect(() => {
    try {
      localStorage.setItem('storyforge_input_form_v2', JSON.stringify(storyInputState));
    } catch (e) {
      console.warn('Failed to save story input form state:', e);
    }
  }, [storyInputState]);

  // Save blueprint state changes
  useEffect(() => {
    try {
      if (activeStoryBlueprint) {
        localStorage.setItem(BLUEPRINT_STORAGE_KEY, JSON.stringify(activeStoryBlueprint));
      }
    } catch (e) {
      console.warn('Failed to save blueprint:', e);
    }
  }, [activeStoryBlueprint]);

  const [masterStyle, setMasterStyle] = useState<MasterStyleProfile>(() => {
    try {
      const savedMaster = localStorage.getItem(MASTER_STYLE_STORAGE_KEY);
      if (savedMaster) return JSON.parse(savedMaster);
    } catch (e) {
      console.warn('Failed to parse saved master style:', e);
    }
    return getDefaultMasterStyleProfile('satirical_magazine');
  });

  // Save master style changes and sync to book
  useEffect(() => {
    try {
      localStorage.setItem(MASTER_STYLE_STORAGE_KEY, JSON.stringify(masterStyle));
    } catch (e) {
      console.warn('Failed to persist master style:', e);
    }
  }, [masterStyle]);

  const updateMasterStyle = (updater: (prev: MasterStyleProfile) => MasterStyleProfile) => {
    setMasterStyle(prev => {
      const updated = updater(prev);
      // Sync with book document masterStyleProfile
      setBook(currentBook => ({
        ...currentBook,
        masterStyleProfile: updated
      }));
      return updated;
    });
  };

  const applyStylePreset = (presetKey: MasterStylePreset) => {
    const presetData = MASTER_STYLE_PRESETS[presetKey];
    if (!presetData) return;

    updateMasterStyle(prev => {
      const newSnapshot = JSON.parse(JSON.stringify(prev));
      const nextProfile: MasterStyleProfile = {
        ...prev,
        ...presetData,
        preset: presetKey,
        name: presetData.name || prev.name,
        description: presetData.description || prev.description,
        typographyHierarchy: presetData.typographyHierarchy || prev.typographyHierarchy,
        colorPalette: presetData.colorPalette || prev.colorPalette,
        pageDesign: presetData.pageDesign || prev.pageDesign,
        artDirection: presetData.artDirection || prev.artDirection,
        chapterDesign: presetData.chapterDesign || prev.chapterDesign,
        lightingSystem: presetData.lightingSystem || prev.lightingSystem,
        compositionSystem: presetData.compositionSystem || prev.compositionSystem,
        comicVisualLanguage: presetData.comicVisualLanguage || prev.comicVisualLanguage,
        coverDesign: presetData.coverDesign || prev.coverDesign,
        pdfPublishing: presetData.pdfPublishing || prev.pdfPublishing,
        styleLocks: presetData.styleLocks || prev.styleLocks,
        versions: [
          ...prev.versions,
          {
            id: `ver-${Date.now()}`,
            name: `Applied Preset: ${presetData.name || presetKey}`,
            timestamp: new Date().toISOString(),
            note: `Preset switched to ${presetKey}`,
            profileSnapshot: newSnapshot
          }
        ]
      };
      return nextProfile;
    });
  };

  const applyStyleScope = (
    scope: StyleApplicationScope,
    targetId?: string,
    overrideData?: Partial<MasterStyleProfile>
  ) => {
    if (scope === 'entire_book') {
      if (overrideData) {
        updateMasterStyle(prev => ({ ...prev, ...overrideData }));
      }
      return;
    }

    // Apply overrides hierarchically to book structure
    updateBook(prev => {
      const next = JSON.parse(JSON.stringify(prev)) as BookDocument;

      if (scope === 'chapter') {
        const ch = next.chapters[activeChapterIdx];
        if (ch) {
          ch.chapterStyleOverride = {
            scope: 'chapter',
            typography: overrideData?.typographyHierarchy as any,
            colorPalette: overrideData?.colorPalette,
            artDirection: overrideData?.artDirection,
            chapterDesign: overrideData?.chapterDesign,
            lighting: overrideData?.lightingSystem?.globalLighting
          };
        }
      } else if (scope === 'scene') {
        const sc = next.chapters[activeChapterIdx]?.scenes[activeSceneIdx];
        if (sc) {
          sc.sceneStyleOverride = {
            scope: 'scene',
            typography: overrideData?.typographyHierarchy as any,
            colorPalette: overrideData?.colorPalette,
            artDirection: overrideData?.artDirection,
            lighting: overrideData?.lightingSystem?.globalLighting
          };
        }
      } else if (scope === 'page') {
        const pg = next.chapters[activeChapterIdx]?.scenes[activeSceneIdx]?.pages[activePageIdx];
        if (pg) {
          pg.pageStyleOverride = {
            scope: 'page',
            typography: overrideData?.typographyHierarchy as any,
            colorPalette: overrideData?.colorPalette,
            artDirection: overrideData?.artDirection,
            pageDesign: overrideData?.pageDesign
          };
        }
      }
      return next;
    });
  };

  const applyElementOverride = (
    chIdx: number,
    scIdx: number,
    pgIdx: number,
    elIdx: number,
    override: ElementStyleOverride
  ) => {
    updateBook(prev => {
      const next = JSON.parse(JSON.stringify(prev)) as BookDocument;
      const el = next.chapters[chIdx]?.scenes[scIdx]?.pages[pgIdx]?.elements[elIdx];
      if (el) {
        el.styleOverride = { ...(el.styleOverride || {}), ...override };
      }
      return next;
    });
  };

  const clearElementOverride = (
    chIdx: number,
    scIdx: number,
    pgIdx: number,
    elIdx: number
  ) => {
    updateBook(prev => {
      const next = JSON.parse(JSON.stringify(prev)) as BookDocument;
      const el = next.chapters[chIdx]?.scenes[scIdx]?.pages[pgIdx]?.elements[elIdx];
      if (el) {
        delete el.styleOverride;
      }
      return next;
    });
  };

  const saveStyleVersion = (note?: string) => {
    updateMasterStyle(prev => ({
      ...prev,
      versions: [
        ...prev.versions,
        {
          id: `ver-${Date.now()}`,
          name: `Snapshot ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
          timestamp: new Date().toISOString(),
          note: note || 'Manual checkpoint',
          profileSnapshot: JSON.parse(JSON.stringify(prev))
        }
      ]
    }));
  };

  const restoreStyleVersion = (versionId: string) => {
    const target = masterStyle.versions.find(v => v.id === versionId);
    if (!target || !target.profileSnapshot) return;

    updateMasterStyle(prev => ({
      ...prev,
      ...(target.profileSnapshot as MasterStyleProfile),
      id: prev.id,
      versions: prev.versions // Preserve version history
    }));
  };

  const restyleEntireBookAi = async (userPrompt: string) => {
    setIsAiGenerating(true);
    setAiStatusMessage('AI Art Director: Restyling entire visual and typographic identity...');

    try {
      const response = await fetch('/api/gemini/style/restyle-book', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userCommand: userPrompt,
          currentMasterStyle: masterStyle,
          bookMetadata: {
            title: book.title,
            genre: book.genre,
            bookType: book.bookType
          },
          model: aiConfig.textModel
        })
      });

      const result = await response.json();
      if (result.success && result.restyledProfile) {
        updateMasterStyle(prev => ({
          ...prev,
          ...result.restyledProfile,
          versions: [
            ...prev.versions,
            {
              id: `ver-${Date.now()}`,
              name: `AI Restyle: ${userPrompt.slice(0, 24)}...`,
              timestamp: new Date().toISOString(),
              note: userPrompt,
              profileSnapshot: JSON.parse(JSON.stringify(prev))
            }
          ]
        }));
      }
    } catch (e: any) {
      console.error('Error restyling book:', e);
      alert(`Restyle Error: ${e.message}`);
    } finally {
      setIsAiGenerating(false);
      setAiStatusMessage('');
    }
  };

  const runStyleAuditAi = async (): Promise<StyleAuditIssue[]> => {
    setIsAiGenerating(true);
    setAiStatusMessage('Forensic QC: Auditing manuscript for visual & typographic consistency...');

    try {
      const response = await fetch('/api/gemini/style/consistency-audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          masterStyle,
          book,
          model: aiConfig.textModel
        })
      });

      const result = await response.json();
      if (result.success && result.audit?.issues) {
        return result.audit.issues as StyleAuditIssue[];
      }
      return [];
    } catch (e: any) {
      console.error('Error running style audit:', e);
      return [];
    } finally {
      setIsAiGenerating(false);
      setAiStatusMessage('');
    }
  };

  const applyArtDirectorPatch = (patch: Partial<MasterStyleProfile>) => {
    updateMasterStyle(prev => ({
      ...prev,
      ...patch,
      typographyHierarchy: patch.typographyHierarchy
        ? { ...prev.typographyHierarchy, ...patch.typographyHierarchy }
        : prev.typographyHierarchy,
      colorPalette: patch.colorPalette
        ? { ...prev.colorPalette, ...patch.colorPalette }
        : prev.colorPalette,
      artDirection: patch.artDirection
        ? { ...prev.artDirection, ...patch.artDirection }
        : prev.artDirection,
      chapterDesign: patch.chapterDesign
        ? { ...prev.chapterDesign, ...patch.chapterDesign }
        : prev.chapterDesign,
    }));
  };

  const harmonizeChaptersAi = async () => {
    setIsAiGenerating(true);
    setAiStatusMessage('Color Wheel Engine: Harmonizing chapter palettes...');

    try {
      const chapterTitles = book.chapters.map(c => c.title);
      const response = await fetch('/api/gemini/style/harmonize-chapter-colors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          baseColor: masterStyle.colorPalette.accent1 || '#d97706',
          chapterCount: Math.max(book.chapters.length, 5),
          chapterTitles,
          mood: masterStyle.artDirection.adultAesthetic,
          model: aiConfig.textModel
        })
      });

      const result = await response.json();
      if (result.success && result.data?.chapterColors) {
        updateMasterStyle(prev => ({
          ...prev,
          chapterDesign: {
            ...prev.chapterDesign,
            chapterColors: result.data.chapterColors,
            autoHarmonizeColors: true
          }
        }));
      } else {
        // Algorithmic fallback
        const harmonized = autoHarmonizeChapterColors(masterStyle.colorPalette.accent1, book.chapters.length);
        updateMasterStyle(prev => ({
          ...prev,
          chapterDesign: {
            ...prev.chapterDesign,
            chapterColors: harmonized,
            autoHarmonizeColors: true
          }
        }));
      }
    } catch (e) {
      console.warn('AI harmonization failed, using algorithmic color wheel:', e);
      const harmonized = autoHarmonizeChapterColors(masterStyle.colorPalette.accent1, book.chapters.length);
      updateMasterStyle(prev => ({
        ...prev,
        chapterDesign: {
          ...prev.chapterDesign,
          chapterColors: harmonized,
          autoHarmonizeColors: true
        }
      }));
    } finally {
      setIsAiGenerating(false);
      setAiStatusMessage('');
    }
  };

  const saveStoryTemplate = (name: string, description: string) => {
    const newTemplate: StoryTemplate = {
      id: `tmpl-${Date.now()}`,
      name,
      archetype: selectedArchetype,
      description,
      createdAt: new Date().toISOString().split('T')[0],
      isBuiltIn: false,
      data: storyInputState,
    };

    setSavedStoryTemplates(prev => {
      const updated = [newTemplate, ...prev.filter(t => !t.isBuiltIn)];
      try {
        localStorage.setItem(TEMPLATES_STORAGE_KEY, JSON.stringify(updated.filter(t => !t.isBuiltIn)));
      } catch (e) {
        console.warn('Failed to persist template:', e);
      }
      return [newTemplate, ...prev];
    });
  };

  const loadStoryTemplate = (templateId: string) => {
    const target = savedStoryTemplates.find(t => t.id === templateId);
    if (!target) return;
    setSelectedArchetype(target.archetype);
    setStoryInputState(target.data);
  };

  const deleteStoryTemplate = (templateId: string) => {
    setSavedStoryTemplates(prev => {
      const updated = prev.filter(t => t.id !== templateId || t.isBuiltIn);
      try {
        localStorage.setItem(TEMPLATES_STORAGE_KEY, JSON.stringify(updated.filter(t => !t.isBuiltIn)));
      } catch (e) {
        console.warn('Failed to delete template:', e);
      }
      return updated;
    });
  };

  // Convert Approved Blueprint into Live Book Document & Memory Engine State
  const applyBlueprintToBook = (blueprint: StoryBlueprint) => {
    // Map archetype to bookType
    let targetBookType: BookType = 'illustrated_novel';
    if (blueprint.archetype === 'comic' || blueprint.archetype === 'graphic_novel') {
      targetBookType = 'comic_graphic_novel';
    } else if (blueprint.archetype === 'writing_manual') {
      targetBookType = 'writing_manual';
    } else if (blueprint.archetype === 'satire' || blueprint.archetype === 'dark_comedy') {
      targetBookType = 'non_fiction_satire';
    }

    // Build characters for Character Bible with locked traits
    const generatedCharacters: CharacterBibleEntry[] = blueprint.mainCharacters.map((c, idx) => ({
      id: `char-${idx + 1}-${Date.now()}`,
      name: c.name,
      role: c.role || 'supporting',
      lockedTraits: c.lockedTraits || [],
      bio: c.bio || `Character participating in the ${blueprint.archetype} narrative.`,
      personality: 'Complex, reactive, multi-layered.',
      visualDescription: `Distinctive visual presence matching ${blueprint.archetype} tone.`,
      currentEmotionalState: 'Starting journey',
      currentInjuries: 'None',
      currentPossessions: [],
      relationships: [],
      arcGoal: c.externalGoal || '',
      voiceStyle: c.voiceStyle || 'Distinct character cadence',
      secrets: c.secret || 'None declared',
    }));

    // Build chapters and scenes based on blueprint chapterArchitecture
    const generatedChapters: Chapter[] = blueprint.chapterArchitecture.map((ch, cIdx) => ({
      id: `ch-${cIdx + 1}-${Date.now()}`,
      number: ch.chapterNumber || cIdx + 1,
      title: ch.title || `Chapter ${cIdx + 1}`,
      subtitle: ch.summary?.slice(0, 60),
      summary: ch.summary || 'Scene development',
      unresolvedThreads: ch.continuityFactsEstablished || [],
      scenes: [
        {
          id: `sc-${cIdx + 1}-1`,
          title: `Opening: ${ch.title}`,
          location: 'Story Location',
          charactersPresent: blueprint.mainCharacters.slice(0, 2).map(mc => mc.name),
          timeOfDay: 'Day',
          purpose: ch.summary,
          pages: [
            {
              id: `pg-${cIdx + 1}-1-1`,
              pageNumber: 1,
              layout: (blueprint.visualDirection?.pageLayoutStyle as any) || 'illustrated_half_top',
              elements: [
                {
                  id: `el-heading-${cIdx + 1}`,
                  type: 'heading',
                  content: ch.title || `Chapter ${cIdx + 1}`,
                },
                ...(ch.visualPromptOrIllustrationNote
                  ? [
                      {
                        id: `el-img-${cIdx + 1}`,
                        type: 'illustration' as const,
                        content: ch.visualPromptOrIllustrationNote,
                        imagePrompt: ch.visualPromptOrIllustrationNote,
                        imageUrl: '',
                        imageAspect: '16:9' as const,
                        imagePosition: 'half_top' as const,
                      },
                    ]
                  : []),
                {
                  id: `el-para1-${cIdx + 1}`,
                  type: 'paragraph',
                  content: ch.coreSceneBeats?.[0] || ch.summary || 'The story unfolds with deliberate craft and tension.',
                },
                ...(ch.coreSceneBeats?.[1]
                  ? [
                      {
                        id: `el-para2-${cIdx + 1}`,
                        type: 'paragraph' as const,
                        content: ch.coreSceneBeats[1],
                      },
                    ]
                  : []),
              ],
            },
          ],
        },
      ],
    }));

    const newBookDoc: BookDocument = {
      id: `book-${Date.now()}`,
      title: blueprint.title || 'Untitled Book',
      subtitle: blueprint.subtitle || blueprint.storyPromise || 'A Structured Narrative',
      author: blueprint.author || 'Author',
      volume: 1,
      genre: blueprint.archetype,
      bookType: targetBookType,
      metadata: {
        createdAt: new Date().toISOString().split('T')[0],
        lastModified: new Date().toISOString().split('T')[0],
        targetPages: generatedChapters.length * 3,
        maxPageLimit: 350,
        synopsis: blueprint.premise || '',
      },
      cover: {
        title: blueprint.title,
        subtitle: blueprint.subtitle,
        author: blueprint.author,
        bgColor: blueprint.visualDirection?.colorPalette?.[0] || '#1e293b',
        textColor: '#ffffff',
        theme: blueprint.archetype === 'comic' ? 'comic' : 'editorial',
        layoutStyle: 'centered',
      },
      frontMatter: {
        titlePage: true,
        copyrightPage: true,
        copyrightYear: '2026',
        publisherName: 'STORYFORGE Editions',
        tableOfContents: true,
      },
      chapters: generatedChapters,
      endMatter: {
        aboutAuthor: `${blueprint.author || 'The author'} is a dedicated storyteller creating immersive narrative literature.`,
        acknowledgments: 'Written and crafted using the STORYFORGE Narrative Architecture Studio.',
      },
      typography: TYPOGRAPHY_PRESETS.satirical,
      pdfSettings: {
        pageSize: 'Letter',
        orientation: 'portrait',
        margins: 'normal',
        marginTopMm: 18,
        marginBottomMm: 18,
        marginLeftMm: 18,
        marginRightMm: 18,
        bleed: 'none',
        bleedMm: 0,
        pageNumbering: 'bottom_outside',
        chapterNumbering: true,
        tableOfContents: 'auto',
        includeCover: true,
        coverType: 'generated',
        filename: `${(blueprint.title || 'Book').replace(/\s+/g, '_')}_Volume1`,
        highResImages: true,
        headerText: blueprint.title || 'STORYFORGE Edition',
      },
      memoryEngine: {
        volumeId: 1,
        level1GlobalBible: {
          premise: blueprint.premise || '',
          writingStyleGuide: `Tone: ${blueprint.archetype}. Avoid clichés. High subtext and emotional resonance.`,
          visualStyleGuide: blueprint.visualDirection?.visualTone || 'Atmospheric cinematic rendering',
          visualStyleLocked: true,
          colorPalette: blueprint.visualDirection?.colorPalette || ['#0f172a', '#4338ca', '#f8fafc'],
          majorThemes: [blueprint.archetype, 'Subtext', 'Consequence'],
          worldRules: [
            {
              id: 'rule-1',
              category: 'society_politics',
              title: 'Central Opposing Force',
              description: blueprint.centralConflict?.coreOpposingForces || 'Core thematic tension',
            },
            {
              id: 'rule-2',
              category: 'magic_physics',
              title: 'Story Promise',
              description: blueprint.storyPromise || 'Narrative promise to reader',
            },
          ],
          characters: generatedCharacters,
          locations: [
            {
              id: 'loc-1',
              name: 'Primary Setting',
              atmosphere: 'Atmospheric scene',
              description: 'Core narrative setting',
              visualKey: 'Setting Anchor',
            },
          ],
          timeline: [],
        },
        level2RollingMemory: {
          chapterSummaries: generatedChapters.map((ch, idx) => ({
            chapterId: ch.id,
            chapterNumber: idx + 1,
            title: ch.title,
            summary: ch.summary,
            keyConsequences: ch.unresolvedThreads,
            dateAdded: new Date().toISOString().split('T')[0],
          })),
          rollingSummaryBuffer: blueprint.premise || '',
          continuityFacts: (blueprint.chapterArchitecture[0]?.continuityFactsEstablished || []).map((f, fIdx) => ({
            id: `fact-${fIdx}`,
            fact: f,
            category: 'character_knowledge' as const,
            chapterOrigin: 1,
            active: true,
            timestamp: new Date().toISOString().split('T')[0],
          })),
        },
        level3ImmediateContext: {
          currentSceneFocus: blueprint.chapterArchitecture[0]?.summary || 'Establish narrative tension',
          activeUnresolvedThreads: [blueprint.centralConflict?.philosophicalStakes || 'Dramatic stakes'],
          immediatePrecedingSummary: blueprint.premise || '',
        },
      },
    };

    setBook(newBookDoc);
    setActiveView('editor');
    setActiveChapterIdx(0);
    setActiveSceneIdx(0);
    setActivePageIdx(0);
  };

  const [aiConfig, setAiConfig] = useState<AiModelConfig>({
    textModel: 'gemini-3.7-flash',
    imageModel: 'gemini-3.1-flash-image',
    fastModel: 'gemini-3.1-flash-lite',
    reasoningModel: 'gemini-3.7-flash',
    temperature: 0.8,
    topP: 0.95,
  });

  const [isAiGenerating, setIsAiGenerating] = useState(false);
  const [aiStatusMessage, setAiStatusMessage] = useState('');

  // Calculate total pages across all chapters & scenes
  const totalPageCount = book.chapters.reduce(
    (acc, ch) => acc + ch.scenes.reduce((sAcc, sc) => sAcc + sc.pages.length, 0),
    0
  );

  const pageLimitWarning = totalPageCount >= 200;

  // Persist changes
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(book));
      setSavedBooks(prev => {
        const updated = prev.map(b => (b.id === book.id ? book : b));
        if (!updated.some(b => b.id === book.id)) updated.push(book);
        localStorage.setItem(SAVED_BOOKS_KEY, JSON.stringify(updated));
        return updated;
      });
    } catch (e) {
      console.warn('Failed to persist book to local storage:', e);
    }
  }, [book]);

  const updateBook = (updater: (prev: BookDocument) => BookDocument) => {
    setBook(prev => {
      const next = updater(prev);
      return {
        ...next,
        metadata: {
          ...next.metadata,
          lastModified: new Date().toISOString().split('T')[0],
        },
      };
    });
  };

  const updateTypography = (typography: TypographySettings) => {
    updateBook(prev => ({
      ...prev,
      typography,
    }));
  };

  const updatePdfSettings = (pdfSettings: PdfExportSettings) => {
    updateBook(prev => ({
      ...prev,
      pdfSettings,
    }));
  };

  const createNewBook = (type: BookType, title: string, author = 'Anonymous Author') => {
    const presetKey = type === 'comic_graphic_novel' ? 'comic' 
      : type === 'writing_manual' ? 'writing_manual' 
      : type === 'non_fiction_satire' ? 'satirical' 
      : 'literary';

    const newBook: BookDocument = {
      id: `book-${Date.now()}`,
      title,
      subtitle: type === 'writing_manual' ? 'A Comprehensive Guide to Narrative Craft' : 'A Novel',
      author,
      volume: 1,
      genre: type === 'comic_graphic_novel' ? 'Graphic Novel' : type === 'writing_manual' ? 'Instructional' : 'Fiction',
      bookType: type,
      metadata: {
        createdAt: new Date().toISOString().split('T')[0],
        lastModified: new Date().toISOString().split('T')[0],
        targetPages: 120,
        maxPageLimit: 350,
        synopsis: `An original ${type.replace('_', ' ')} created with StoryForge.`,
      },
      cover: {
        title,
        subtitle: 'Volume 1',
        author,
        bgColor: '#0f172a',
        textColor: '#f8fafc',
        theme: 'bold',
        layoutStyle: 'centered',
      },
      frontMatter: {
        titlePage: true,
        copyrightPage: true,
        copyrightYear: `${new Date().getFullYear()}`,
        publisherName: 'StoryForge Publishing',
        tableOfContents: true,
      },
      typography: TYPOGRAPHY_PRESETS[presetKey],
      pdfSettings: {
        pageSize: type === 'comic_graphic_novel' ? 'Comic' : '6x9',
        orientation: 'portrait',
        margins: 'normal',
        marginTopMm: 18,
        marginBottomMm: 18,
        marginLeftMm: 18,
        marginRightMm: 18,
        bleed: 'none',
        bleedMm: 0,
        pageNumbering: 'bottom_outside',
        chapterNumbering: true,
        tableOfContents: 'auto',
        includeCover: true,
        coverType: 'generated',
        filename: `${author}_${title}_Volume1`,
        highResImages: true,
        headerText: title,
      },
      memoryEngine: {
        volumeId: 1,
        level1GlobalBible: {
          premise: `${title}: A journey into narrative craft.`,
          writingStyleGuide: 'Rich, immersive, sensory prose with distinct character voices.',
          visualStyleGuide: 'Atmospheric cinematic digital painting, clean composition, cohesive palette.',
          visualStyleLocked: true,
          colorPalette: ['#0f172a', '#3b82f6', '#f8fafc', '#f59e0b'],
          majorThemes: ['Discovery', 'Transformation', 'Conflict'],
          worldRules: [],
          characters: [],
          locations: [],
          timeline: [],
        },
        level2RollingMemory: {
          chapterSummaries: [],
          rollingSummaryBuffer: 'Beginning of the manuscript.',
          continuityFacts: [],
        },
        level3ImmediateContext: {
          currentSceneFocus: 'Opening scene.',
          activeUnresolvedThreads: [],
          immediatePrecedingSummary: '',
        },
      },
      chapters: [
        {
          id: `ch-1-${Date.now()}`,
          number: 1,
          title: 'The Beginning',
          summary: 'The story commences.',
          unresolvedThreads: [],
          scenes: [
            {
              id: `sc-1-${Date.now()}`,
              title: 'Opening Scene',
              location: 'Initial Setting',
              charactersPresent: [],
              timeOfDay: 'Morning',
              purpose: 'Introduce the world and protagonist.',
              pages: [
                {
                  id: `pg-1-${Date.now()}`,
                  pageNumber: 1,
                  layout: type === 'comic_graphic_novel' ? 'comic_4panel' : 'illustrated_half_top',
                  elements: [
                    {
                      id: `el-1-${Date.now()}`,
                      type: type === 'comic_graphic_novel' ? 'illustration' : 'heading',
                      content: 'Chapter One',
                    },
                    {
                      id: `el-2-${Date.now()}`,
                      type: 'paragraph',
                      content: 'Write or generate your opening passage here...',
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
      endMatter: {
        aboutAuthor: `${author} is an author published with StoryForge.`,
        acknowledgments: 'Special thanks to readers and collaborators.',
      },
    };

    setBook(newBook);
    setActiveChapterIdx(0);
    setActiveSceneIdx(0);
    setActivePageIdx(0);
  };

  const createNewVolume = () => {
    const nextVolumeNum = (book.volume || 1) + 1;
    const newVolumeBook: BookDocument = {
      ...book,
      id: `book-${book.title.replace(/\s+/g, '-').toLowerCase()}-vol-${nextVolumeNum}-${Date.now()}`,
      volume: nextVolumeNum,
      title: book.title,
      subtitle: `Volume ${nextVolumeNum}`,
      metadata: {
        ...book.metadata,
        createdAt: new Date().toISOString().split('T')[0],
        lastModified: new Date().toISOString().split('T')[0],
      },
      memoryEngine: {
        ...book.memoryEngine,
        volumeId: nextVolumeNum,
        parentVolumeTitle: `${book.title} (Volume ${book.volume || 1})`,
        parentVolumeSummary: book.memoryEngine.level2RollingMemory.rollingSummaryBuffer,
        // Inherit global bible & existing continuity facts!
      },
      chapters: [
        {
          id: `ch-v${nextVolumeNum}-1`,
          number: 1,
          title: `Volume ${nextVolumeNum}: The Continuing Arc`,
          summary: `Volume ${nextVolumeNum} opens carrying forward the legacy of Volume ${book.volume || 1}.`,
          unresolvedThreads: book.memoryEngine.level3ImmediateContext.activeUnresolvedThreads,
          scenes: [
            {
              id: `sc-v${nextVolumeNum}-1`,
              title: 'Opening Aftermath',
              location: 'Continuing setting',
              charactersPresent: [],
              timeOfDay: 'Morning',
              purpose: 'Bridge from Volume 1 finale.',
              pages: [
                {
                  id: `pg-v${nextVolumeNum}-1`,
                  pageNumber: 1,
                  layout: 'illustrated_half_top',
                  elements: [
                    {
                      id: `el-v${nextVolumeNum}-1`,
                      type: 'heading',
                      content: `Volume ${nextVolumeNum} — Chapter One`,
                    },
                    {
                      id: `el-v${nextVolumeNum}-2`,
                      type: 'paragraph',
                      content: `The consequences of the previous volume still echoed across the city...`,
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    };

    setBook(newVolumeBook);
    setActiveChapterIdx(0);
    setActiveSceneIdx(0);
    setActivePageIdx(0);
  };

  const switchBook = (bookId: string) => {
    const target = savedBooks.find(b => b.id === bookId);
    if (target) {
      setBook(target);
      setActiveChapterIdx(0);
      setActiveSceneIdx(0);
      setActivePageIdx(0);
    }
  };

  // Content Mutations
  const updateElementContent = (chIdx: number, scIdx: number, pgIdx: number, elIdx: number, content: string, speaker?: string) => {
    updateBook(prev => {
      const next = JSON.parse(JSON.stringify(prev)) as BookDocument;
      if (next.chapters[chIdx]?.scenes[scIdx]?.pages[pgIdx]?.elements[elIdx]) {
        next.chapters[chIdx].scenes[scIdx].pages[pgIdx].elements[elIdx].content = content;
        if (speaker !== undefined) {
          next.chapters[chIdx].scenes[scIdx].pages[pgIdx].elements[elIdx].speaker = speaker;
        }
      }
      return next;
    });
  };

  const addElement = (chIdx: number, scIdx: number, pgIdx: number, element: PageElement) => {
    updateBook(prev => {
      const next = JSON.parse(JSON.stringify(prev)) as BookDocument;
      if (next.chapters[chIdx]?.scenes[scIdx]?.pages[pgIdx]) {
        next.chapters[chIdx].scenes[scIdx].pages[pgIdx].elements.push(element);
      }
      return next;
    });
  };

  const deleteElement = (chIdx: number, scIdx: number, pgIdx: number, elIdx: number) => {
    updateBook(prev => {
      const next = JSON.parse(JSON.stringify(prev)) as BookDocument;
      if (next.chapters[chIdx]?.scenes[scIdx]?.pages[pgIdx]) {
        next.chapters[chIdx].scenes[scIdx].pages[pgIdx].elements.splice(elIdx, 1);
      }
      return next;
    });
  };

  const addPage = (chIdx: number, scIdx: number, layout = 'prose') => {
    if (totalPageCount >= (book.metadata.maxPageLimit || 350)) {
      alert('Reached the maximum 350-page boundary for this volume. Please create Volume II to continue!');
      return;
    }

    updateBook(prev => {
      const next = JSON.parse(JSON.stringify(prev)) as BookDocument;
      const targetScene = next.chapters[chIdx]?.scenes[scIdx];
      if (targetScene) {
        const newPgNumber = totalPageCount + 1;
        const newPage: BookPage = {
          id: `pg-${Date.now()}`,
          pageNumber: newPgNumber,
          layout: layout as any,
          elements: [
            {
              id: `el-${Date.now()}`,
              type: 'paragraph',
              content: 'New narrative page...',
            },
          ],
        };
        targetScene.pages.push(newPage);
      }
      return next;
    });
  };

  const deletePage = (chIdx: number, scIdx: number, pgIdx: number) => {
    updateBook(prev => {
      const next = JSON.parse(JSON.stringify(prev)) as BookDocument;
      const targetScene = next.chapters[chIdx]?.scenes[scIdx];
      if (targetScene && targetScene.pages.length > 1) {
        targetScene.pages.splice(pgIdx, 1);
      }
      return next;
    });
  };

  // AI Operations
  const generateChapterAi = async (instruction: string) => {
    setIsAiGenerating(true);
    setAiStatusMessage('Context Integrity Check: Synthesizing character bibles & rolling memory...');

    try {
      const nextChNum = book.chapters.length + 1;
      const prevCh = book.chapters[book.chapters.length - 1];

      setAiStatusMessage(`Drafting Chapter ${nextChNum} via ${aiConfig.textModel}...`);

      const response = await fetch('/api/gemini/generate-chapter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookTitle: book.title,
          bookType: book.bookType,
          chapterNumber: nextChNum,
          chapterTitle: `Chapter ${nextChNum}`,
          userInstruction: instruction,
          model: aiConfig.textModel,
          globalBible: book.memoryEngine.level1GlobalBible,
          rollingSummary: book.memoryEngine.level2RollingMemory.rollingSummaryBuffer,
          previousChapterSummary: prevCh ? prevCh.summary : '',
          continuityFacts: book.memoryEngine.level2RollingMemory.continuityFacts,
          targetPageCount: 3,
        }),
      });

      const result = await response.json();
      if (!result.success) throw new Error(result.error || 'Failed to generate chapter');

      const data = result.data;

      // Create new structured Chapter object
      const newChapter: Chapter = {
        id: `ch-${nextChNum}-${Date.now()}`,
        number: nextChNum,
        title: data.chapterTitle || `Chapter ${nextChNum}`,
        summary: data.summary || 'Generated chapter',
        unresolvedThreads: data.unresolvedThreads || [],
        scenes: data.scenes?.map((sc: any, scI: number) => ({
          id: `sc-${nextChNum}-${scI}-${Date.now()}`,
          title: sc.title || `Scene ${scI + 1}`,
          location: sc.location || 'Setting',
          charactersPresent: sc.charactersPresent || [],
          timeOfDay: sc.timeOfDay || 'Day',
          purpose: sc.purpose || 'Advance plot',
          pages: sc.pages?.map((pg: any, pgI: number) => ({
            id: `pg-${nextChNum}-${scI}-${pgI}-${Date.now()}`,
            pageNumber: totalPageCount + pgI + 1,
            layout: pg.layout || 'prose',
            elements: pg.elements?.map((el: any, elI: number) => ({
              id: `el-${nextChNum}-${scI}-${pgI}-${elI}-${Date.now()}`,
              type: el.type || 'paragraph',
              content: el.content || '',
              speaker: el.speaker,
              imagePrompt: el.imagePrompt,
              imagePosition: el.imagePosition || 'half_top',
            })) || [],
          })) || [],
        })) || [],
      };

      // Extract new facts & update rolling summary buffer
      const newFacts: ContinuityFact[] = (data.extractedFacts || []).map((f: any) => ({
        id: `fact-${Date.now()}-${Math.random().toString(36).substring(7)}`,
        fact: f.fact,
        category: f.category || 'plot_event',
        chapterOrigin: nextChNum,
        active: true,
        timestamp: new Date().toISOString().split('T')[0],
      }));

      updateBook(prev => ({
        ...prev,
        chapters: [...prev.chapters, newChapter],
        memoryEngine: {
          ...prev.memoryEngine,
          level2RollingMemory: {
            ...prev.memoryEngine.level2RollingMemory,
            rollingSummaryBuffer: prev.memoryEngine.level2RollingMemory.rollingSummaryBuffer + `\n\nChapter ${nextChNum}: ${data.summary || ''}`,
            chapterSummaries: [
              ...prev.memoryEngine.level2RollingMemory.chapterSummaries,
              {
                chapterId: newChapter.id,
                chapterNumber: nextChNum,
                title: newChapter.title,
                summary: newChapter.summary,
                keyConsequences: data.unresolvedThreads || [],
                dateAdded: new Date().toISOString().split('T')[0],
              },
            ],
            continuityFacts: [...prev.memoryEngine.level2RollingMemory.continuityFacts, ...newFacts],
          },
        },
      }));

      setActiveChapterIdx(book.chapters.length);
      setActiveSceneIdx(0);
      setActivePageIdx(0);
    } catch (e: any) {
      console.error('Error generating chapter:', e);
      alert(`AI Generation Error: ${e.message}`);
    } finally {
      setIsAiGenerating(false);
      setAiStatusMessage('');
    }
  };

  const continueStoryAi = async (fromPageNumber?: number, instruction = '') => {
    setIsAiGenerating(true);
    setAiStatusMessage('Context Integrity Check: Inspecting active character motives & latest plot threads...');

    try {
      const currentChapter = book.chapters[activeChapterIdx] || book.chapters[0];
      
      // Gather last 2-3 pages for immediate memory
      let precedingText = '';
      const allPages = currentChapter.scenes.flatMap(s => s.pages);
      const recentPages = allPages.slice(-3);
      for (const p of recentPages) {
        precedingText += p.elements.map(e => (e.speaker ? `${e.speaker}: "${e.content}"` : e.content)).join('\n') + '\n\n';
      }

      setAiStatusMessage('Continuing story with tight narrative continuity...');

      const response = await fetch('/api/gemini/continue-story', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookTitle: book.title,
          bookType: book.bookType,
          currentChapterTitle: currentChapter.title,
          precedingPagesText: precedingText,
          userInstruction: instruction,
          model: aiConfig.textModel,
          globalBible: book.memoryEngine.level1GlobalBible,
          rollingSummary: book.memoryEngine.level2RollingMemory.rollingSummaryBuffer,
          continuityFacts: book.memoryEngine.level2RollingMemory.continuityFacts,
          startFromPage: fromPageNumber,
        }),
      });

      const result = await response.json();
      if (!result.success) throw new Error(result.error || 'Failed to continue story');

      const data = result.data;
      const targetScene = currentChapter.scenes[activeSceneIdx] || currentChapter.scenes[0];

      if (data.pages && targetScene) {
        const newBookPages: BookPage[] = data.pages.map((p: any, idx: number) => ({
          id: `pg-cont-${Date.now()}-${idx}`,
          pageNumber: totalPageCount + idx + 1,
          layout: p.layout || 'prose',
          elements: p.elements?.map((el: any, elI: number) => ({
            id: `el-cont-${Date.now()}-${idx}-${elI}`,
            type: el.type || 'paragraph',
            content: el.content || '',
            speaker: el.speaker,
            imagePrompt: el.imagePrompt,
            imagePosition: el.imagePosition || 'half_top',
          })) || [],
        }));

        updateBook(prev => {
          const next = JSON.parse(JSON.stringify(prev)) as BookDocument;
          next.chapters[activeChapterIdx].scenes[activeSceneIdx].pages.push(...newBookPages);
          return next;
        });
      }
    } catch (e: any) {
      console.error('Error continuing story:', e);
      alert(`AI Continuation Error: ${e.message}`);
    } finally {
      setIsAiGenerating(false);
      setAiStatusMessage('');
    }
  };

  const regenerateIllustrationAi = async (chIdx: number, scIdx: number, pgIdx: number, elIdx: number, customPrompt?: string) => {
    setIsAiGenerating(true);
    setAiStatusMessage('Applying Visual Style Lock & Character Bible locked traits...');

    try {
      const element = book.chapters[chIdx]?.scenes[scIdx]?.pages[pgIdx]?.elements[elIdx];
      if (!element) return;

      const promptToUse = customPrompt || element.imagePrompt || element.content || 'Dramatic published book illustration';

      const response = await fetch('/api/gemini/generate-illustration', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: promptToUse,
          visualStyleGuide: book.memoryEngine.level1GlobalBible.visualStyleGuide,
          colorPalette: book.memoryEngine.level1GlobalBible.colorPalette,
          charactersInScene: book.chapters[chIdx]?.scenes[scIdx]?.charactersPresent || [],
          characterBible: book.memoryEngine.level1GlobalBible.characters,
          model: aiConfig.imageModel,
          aspectRatio: element.imageAspect || '1:1',
        }),
      });

      const result = await response.json();
      if (!result.success) throw new Error(result.error || 'Failed to generate illustration');

      updateBook(prev => {
        const next = JSON.parse(JSON.stringify(prev)) as BookDocument;
        const targetEl = next.chapters[chIdx]?.scenes[scIdx]?.pages[pgIdx]?.elements[elIdx];
        if (targetEl) {
          targetEl.imageUrl = result.imageUrl;
          targetEl.imagePrompt = promptToUse;
        }
        return next;
      });
    } catch (e: any) {
      console.error('Error generating illustration:', e);
      alert(`Illustration Error: ${e.message}`);
    } finally {
      setIsAiGenerating(false);
      setAiStatusMessage('');
    }
  };

  const extractContinuityFactsAi = async (chIdx: number) => {
    setIsAiGenerating(true);
    setAiStatusMessage('Extracting durable continuity facts & updating rolling buffer...');

    try {
      const chapter = book.chapters[chIdx];
      if (!chapter) return;

      let chapterText = `Chapter ${chapter.number}: ${chapter.title}\n`;
      for (const sc of chapter.scenes) {
        for (const pg of sc.pages) {
          chapterText += pg.elements.map(e => e.content).join('\n') + '\n';
        }
      }

      const response = await fetch('/api/gemini/extract-facts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chapterText,
          existingFacts: book.memoryEngine.level2RollingMemory.continuityFacts,
          currentRollingSummary: book.memoryEngine.level2RollingMemory.rollingSummaryBuffer,
          model: aiConfig.textModel,
        }),
      });

      const result = await response.json();
      if (result.success && result.data) {
        const newFacts: ContinuityFact[] = (result.data.extractedFacts || []).map((f: any) => ({
          id: `fact-${Date.now()}-${Math.random().toString(36).substring(7)}`,
          fact: f.fact,
          category: f.category || 'plot_event',
          chapterOrigin: chapter.number,
          active: true,
          timestamp: new Date().toISOString().split('T')[0],
        }));

        updateBook(prev => ({
          ...prev,
          memoryEngine: {
            ...prev.memoryEngine,
            level2RollingMemory: {
              ...prev.memoryEngine.level2RollingMemory,
              rollingSummaryBuffer: result.data.updatedRollingSummary || prev.memoryEngine.level2RollingMemory.rollingSummaryBuffer,
              continuityFacts: [...prev.memoryEngine.level2RollingMemory.continuityFacts, ...newFacts],
            },
          },
        }));
      }
    } catch (e: any) {
      console.error('Error extracting facts:', e);
    } finally {
      setIsAiGenerating(false);
      setAiStatusMessage('');
    }
  };

  // Memory & Style operations
  const toggleContinuityFact = (factId: string) => {
    updateBook(prev => ({
      ...prev,
      memoryEngine: {
        ...prev.memoryEngine,
        level2RollingMemory: {
          ...prev.memoryEngine.level2RollingMemory,
          continuityFacts: prev.memoryEngine.level2RollingMemory.continuityFacts.map(f =>
            f.id === factId ? { ...f, active: !f.active } : f
          ),
        },
      },
    }));
  };

  const addContinuityFact = (fact: string, category: any) => {
    const newFact: ContinuityFact = {
      id: `fact-${Date.now()}`,
      fact,
      category,
      chapterOrigin: book.chapters[activeChapterIdx]?.number || 1,
      active: true,
      timestamp: new Date().toISOString().split('T')[0],
    };

    updateBook(prev => ({
      ...prev,
      memoryEngine: {
        ...prev.memoryEngine,
        level2RollingMemory: {
          ...prev.memoryEngine.level2RollingMemory,
          continuityFacts: [...prev.memoryEngine.level2RollingMemory.continuityFacts, newFact],
        },
      },
    }));
  };

  const updateCharacterBible = (charId: string, updates: Partial<CharacterBibleEntry>) => {
    updateBook(prev => ({
      ...prev,
      memoryEngine: {
        ...prev.memoryEngine,
        level1GlobalBible: {
          ...prev.memoryEngine.level1GlobalBible,
          characters: prev.memoryEngine.level1GlobalBible.characters.map(c =>
            c.id === charId ? { ...c, ...updates } : c
          ),
        },
      },
    }));
  };

  const addCharacter = (character: CharacterBibleEntry) => {
    updateBook(prev => ({
      ...prev,
      memoryEngine: {
        ...prev.memoryEngine,
        level1GlobalBible: {
          ...prev.memoryEngine.level1GlobalBible,
          characters: [...prev.memoryEngine.level1GlobalBible.characters, character],
        },
      },
    }));
  };

  const toggleVisualStyleLock = () => {
    updateBook(prev => ({
      ...prev,
      memoryEngine: {
        ...prev.memoryEngine,
        level1GlobalBible: {
          ...prev.memoryEngine.level1GlobalBible,
          visualStyleLocked: !prev.memoryEngine.level1GlobalBible.visualStyleLocked,
        },
      },
    }));
  };

  return (
    <StoryContext.Provider
      value={{
        book,
        savedBooks,
        activeView,
        activeChapterIdx,
        activeSceneIdx,
        activePageIdx,
        aiConfig,
        isAiGenerating,
        aiStatusMessage,
        totalPageCount,
        pageLimitWarning,
        masterStyle,
        updateMasterStyle,
        applyStylePreset,
        applyStyleScope,
        applyElementOverride,
        clearElementOverride,
        saveStyleVersion,
        restoreStyleVersion,
        restyleEntireBookAi,
        runStyleAuditAi,
        applyArtDirectorPatch,
        harmonizeChaptersAi,
        selectedArchetype,
        storyInputState,
        activeStoryBlueprint,
        savedStoryTemplates,
        setSelectedArchetype,
        setStoryInputState,
        setActiveStoryBlueprint,
        saveStoryTemplate,
        loadStoryTemplate,
        deleteStoryTemplate,
        applyBlueprintToBook,
        setActiveView,
        setActiveChapterIdx,
        setActiveSceneIdx,
        setActivePageIdx,
        setAiConfig,
        updateBook,
        updateTypography,
        updatePdfSettings,
        createNewBook,
        createNewVolume,
        switchBook,
        updateElementContent,
        addElement,
        deleteElement,
        addPage,
        deletePage,
        generateChapterAi,
        continueStoryAi,
        regenerateIllustrationAi,
        extractContinuityFactsAi,
        toggleContinuityFact,
        addContinuityFact,
        updateCharacterBible,
        addCharacter,
        toggleVisualStyleLock,
      }}
    >
      {children}
    </StoryContext.Provider>
  );
};

export const useStory = () => {
  const context = useContext(StoryContext);
  if (!context) {
    throw new Error('useStory must be used within a StoryProvider');
  }
  return context;
};
