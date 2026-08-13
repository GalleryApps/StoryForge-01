import React, { useState } from 'react';
import { FieldInputWrapper } from './FieldInputWrapper';
import {
  StoryArchetype,
  StoryInputFormData,
  FieldItem,
  SuspectItem,
  ClueItem,
  SubplotItem,
  RunningGagItem,
  ComicPanelInput,
  DilemmaChainItem,
} from '../../types';
import {
  Sparkles,
  Plus,
  Trash2,
  AlertCircle,
  HelpCircle,
  Film,
  Users,
  Shield,
  Search,
  Zap,
  BookOpen,
  Award,
  Clock,
  Compass,
  Layers,
  Smile,
  Eye,
  GitBranch,
} from 'lucide-react';
import { createField } from '../../data/storyInputDefaults';

interface GenreSpecializedFormsProps {
  archetype: StoryArchetype;
  formData: StoryInputFormData;
  onChange: (updated: StoryInputFormData) => void;
  onSuggestField: (fieldName: string, label: string) => Promise<void>;
}

export const GenreSpecializedForms: React.FC<GenreSpecializedFormsProps> = ({
  archetype,
  formData,
  onChange,
  onSuggestField,
}) => {
  const updateField = (key: keyof StoryInputFormData, fieldItem: any) => {
    onChange({
      ...formData,
      [key]: fieldItem,
    });
  };

  // Helper for subplots
  const addSubplot = () => {
    const newSub: SubplotItem = {
      id: `sub-${Date.now()}`,
      title: 'New Subplot',
      charactersInvolved: createField('Secondary character names'),
      purpose: createField('Complicates protagonist external goal'),
      conflict: createField('Conflicting priority or loyalty'),
      connectionToMainPlot: createField('Intersects at midpoint reversal'),
      resolution: createField('Resolved before climax'),
    };
    updateField('subplots', [...(formData.subplots || []), newSub]);
  };

  const removeSubplot = (id: string) => {
    updateField('subplots', (formData.subplots || []).filter(s => s.id !== id));
  };

  // Helper for suspects in mystery
  const addSuspect = () => {
    const newSuspect: SuspectItem = {
      id: `susp-${Date.now()}`,
      name: 'Suspect Name',
      motive: createField('Financial or personal grudge'),
      means: createField('Access to weapon or poison'),
      opportunity: createField('Present during critical timeline gap'),
      secret: createField('Hiding an unrelated crime or affair'),
      alibi: createField('Alibi that initially checks out but has one flaw'),
      relationshipToVictim: createField('Former partner / employee'),
      whatTheyAreHiding: createField('Document or item removed from scene'),
      isLying: createField(true),
    };
    updateField('suspectMatrix', [...(formData.suspectMatrix || []), newSuspect]);
  };

  const removeSuspect = (id: string) => {
    updateField('suspectMatrix', (formData.suspectMatrix || []).filter(s => s.id !== id));
  };

  // Helper for clues in mystery
  const addClue = () => {
    const newClue: ClueItem = {
      id: `clue-${Date.now()}`,
      clueName: 'Physical Clue or Document',
      whatItReveals: createField('Specific timestamp or contradictory statement'),
      whoDiscoversIt: createField('Detective in Chapter 2'),
      whenDiscovered: createField('Early investigation'),
      appearsToMean: createField('Appears to incriminate the primary heir'),
      actuallyMeans: createField('Proves the victim died before the will was signed'),
      isRedHerring: createField(false),
    };
    updateField('clueSystem', [...(formData.clueSystem || []), newClue]);
  };

  const removeClue = (id: string) => {
    updateField('clueSystem', (formData.clueSystem || []).filter(c => c.id !== id));
  };

  // Helper for comic running gags
  const addRunningGag = () => {
    const newGag: RunningGagItem = {
      id: `gag-${Date.now()}`,
      title: 'Recurring Visual Gag',
      firstAppearance: createField('Page 1: Minor background mistake'),
      escalation: createField('Page 2: Characters attempt to fix it and make it worse'),
      variation: createField('Page 3: Authority figure unwittingly adopts it'),
      payoff: createField('Final Page: Saves the day in an absurd, accidental climax'),
    };
    updateField('comicRunningGags', [...(formData.comicRunningGags || []), newGag]);
  };

  const removeRunningGag = (id: string) => {
    updateField('comicRunningGags', (formData.comicRunningGags || []).filter(g => g.id !== id));
  };

  // Render Illustrated Novel Form
  if (archetype === 'illustrated_novel') {
    const dilemmas = [
      'Loyalty vs truth',
      'Love vs ambition',
      'Safety vs freedom',
      'Money vs morality',
      'Family vs personal happiness',
      'Reputation vs integrity',
      'Revenge vs forgiveness',
      'Duty vs desire',
      'Truth vs survival',
      'Short-term victory vs long-term consequences',
    ];

    return (
      <div className="space-y-6">
        <div className="bg-slate-900 text-white p-4 rounded-xl flex items-center justify-between">
          <div>
            <h4 className="font-bold text-sm">Illustrated Novel Architecture</h4>
            <p className="text-xs text-slate-300">
              Structured character depth, multi-layered arcs, thematic dilemmas, and visual integration.
            </p>
          </div>
          <span className="text-[10px] bg-indigo-900 text-indigo-200 px-2.5 py-1 rounded font-mono">
            Novel & Visuals
          </span>
        </div>

        {/* Story Foundation */}
        <div className="space-y-3">
          <h5 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
            1. Foundation & Scope
          </h5>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <FieldInputWrapper
              label="Theme"
              description="Underlying philosophical exploration"
              placeholder="e.g. The cost of institutional conformity"
              field={formData.theme || createField('')}
              onChange={f => updateField('theme', f)}
              onSuggestAi={() => onSuggestField('theme', 'Novel Theme')}
            />
            <FieldInputWrapper
              label="Setting & World"
              description="Primary environment & atmosphere"
              placeholder="e.g. A fog-bound coastal shipyard in 1920s Europe"
              field={formData.setting || createField('')}
              onChange={f => updateField('setting', f)}
              onSuggestAi={() => onSuggestField('setting', 'Setting')}
            />
            <FieldInputWrapper
              label="Narrative Perspective"
              description="POV and tense"
              field={formData.narrativePerspective || createField('Third-Person Limited')}
              onChange={f => updateField('narrativePerspective', f)}
              options={['First-Person Immediate', 'Third-Person Limited', 'Third-Person Omniscient', 'Multiple POV']}
              isSelect
            />
          </div>
        </div>

        {/* Protagonist Deep Profile */}
        <div className="space-y-3">
          <h5 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
            2. Protagonist Deep Profile
          </h5>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <FieldInputWrapper
              label="Name & Role"
              placeholder="e.g. Silas Vance, 42, Marine Inspector"
              field={formData.protagonistName || createField('')}
              onChange={f => updateField('protagonistName', f)}
            />
            <FieldInputWrapper
              label="Core Flaw"
              placeholder="e.g. Avoids direct confrontation through meticulous bureaucratic delays"
              field={formData.protagonistFlaw || createField('')}
              onChange={f => updateField('protagonistFlaw', f)}
              onSuggestAi={() => onSuggestField('protagonistFlaw', 'Protagonist Flaw')}
            />
            <FieldInputWrapper
              label="Hidden Secret"
              placeholder="e.g. Kept a duplicate ledger that cleared his former boss"
              field={formData.protagonistSecret || createField('')}
              onChange={f => updateField('protagonistSecret', f)}
              onSuggestAi={() => onSuggestField('protagonistSecret', 'Protagonist Secret')}
            />
            <FieldInputWrapper
              label="False Belief (The Lie)"
              placeholder="e.g. 'If I do not sign the document, I am not responsible for what happens.'"
              field={formData.protagonistFalseBelief || createField('')}
              onChange={f => updateField('protagonistFalseBelief', f)}
              onSuggestAi={() => onSuggestField('protagonistFalseBelief', 'False Belief')}
            />
            <FieldInputWrapper
              label="Moral Boundary"
              placeholder="e.g. Will falsify a date, but will never endanger a ship crew"
              field={formData.protagonistMoralBoundary || createField('')}
              onChange={f => updateField('protagonistMoralBoundary', f)}
            />
            <FieldInputWrapper
              label="What Would Make Them Change?"
              placeholder="e.g. Witnessing an innocent apprentice take the prison sentence"
              field={formData.protagonistChangeTrigger || createField('')}
              onChange={f => updateField('protagonistChangeTrigger', f)}
            />
          </div>
        </div>

        {/* Dilemmas Selection */}
        <div className="space-y-2">
          <h5 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
            3. Core Dramatic Dilemmas
          </h5>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
            {dilemmas.map((d, i) => {
              const isChecked = (formData.selectedDilemmas || []).includes(d);
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    const current = formData.selectedDilemmas || [];
                    const updated = isChecked ? current.filter(x => x !== d) : [...current, d];
                    updateField('selectedDilemmas', updated);
                  }}
                  className={`p-2 rounded-lg text-xs text-left border transition ${
                    isChecked
                      ? 'bg-indigo-50 border-indigo-300 text-indigo-900 font-semibold shadow-xs'
                      : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                  }`}
                >
                  {d}
                </button>
              );
            })}
          </div>
        </div>

        {/* Subplots Builder */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h5 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              4. Subplots & Secondary Conflicts
            </h5>
            <button
              type="button"
              onClick={addSubplot}
              className="text-xs text-indigo-600 hover:text-indigo-800 font-medium flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Subplot
            </button>
          </div>

          {(formData.subplots || []).length === 0 ? (
            <div className="text-xs text-slate-400 p-4 border border-dashed border-slate-200 rounded-xl text-center">
              No subplots added yet. Click &quot;Add Subplot&quot; to interweave secondary tensions.
            </div>
          ) : (
            <div className="space-y-3">
              {(formData.subplots || []).map((sub, sIdx) => (
                <div key={sub.id} className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700">Subplot #{sIdx + 1}</span>
                    <button
                      type="button"
                      onClick={() => removeSubplot(sub.id)}
                      className="text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <FieldInputWrapper
                      label="Characters & Purpose"
                      field={sub.purpose}
                      onChange={f => {
                        const updated = [...(formData.subplots || [])];
                        updated[sIdx].purpose = f;
                        updateField('subplots', updated);
                      }}
                    />
                    <FieldInputWrapper
                      label="Conflict"
                      field={sub.conflict}
                      onChange={f => {
                        const updated = [...(formData.subplots || [])];
                        updated[sIdx].conflict = f;
                        updateField('subplots', updated);
                      }}
                    />
                    <FieldInputWrapper
                      label="Connection to Main Plot"
                      field={sub.connectionToMainPlot}
                      onChange={f => {
                        const updated = [...(formData.subplots || [])];
                        updated[sIdx].connectionToMainPlot = f;
                        updateField('subplots', updated);
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Render Satirical Story Form
  if (archetype === 'satire') {
    return (
      <div className="space-y-4">
        <div className="bg-slate-900 text-white p-4 rounded-xl flex items-center justify-between">
          <div>
            <h4 className="font-bold text-sm">Satirical Story Engine</h4>
            <p className="text-xs text-slate-300">
              Target of satire, degree of mockery, central institutional irony, and 5-stage absurdity escalation.
            </p>
          </div>
          <span className="text-[10px] bg-amber-900 text-amber-200 px-2.5 py-1 rounded font-mono">
            Satirical Novel
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <FieldInputWrapper
            label="Target of Satire"
            description="Institution, social convention, behavior, or industry being examined"
            placeholder="e.g. Corporate management consulting and algorithmic KPI worship"
            field={formData.satireTarget || createField('')}
            onChange={f => updateField('satireTarget', f)}
            onSuggestAi={() => onSuggestField('satireTarget', 'Target of Satire')}
          />
          <FieldInputWrapper
            label="Satirical Position (What are you trying to expose?)"
            description="The author's philosophical thesis beneath the humor"
            placeholder="e.g. How metrics incentivize destroying the actual service to make the graph look perfect"
            field={formData.satiricalPosition || createField('')}
            onChange={f => updateField('satiricalPosition', f)}
            onSuggestAi={() => onSuggestField('satiricalPosition', 'Satirical Position')}
          />
          <FieldInputWrapper
            label="Degree of Satire"
            field={formData.degreeOfSatire || createField('Sharp & Deadpan')}
            onChange={f => updateField('degreeOfSatire', f)}
            options={['Gentle & Affectionate', 'Sharp & Witty', 'Savage & Incisive', 'Absurd & Surreal', 'Dark & Dystopian']}
            isSelect
          />
          <FieldInputWrapper
            label="Central Irony"
            description="The core contradiction driving the entire plot"
            placeholder="e.g. The software built to prevent employee burnout causes workers to work 18-hour days to log their rest periods"
            field={formData.centralIrony || createField('')}
            onChange={f => updateField('centralIrony', f)}
            onSuggestAi={() => onSuggestField('centralIrony', 'Central Irony')}
          />
        </div>

        {/* 5-Stage Escalation */}
        <div className="space-y-2 pt-2 border-t border-slate-200">
          <h5 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
            5-Stage Absurdity Escalation Chain
          </h5>
          <div className="space-y-2">
            <FieldInputWrapper
              label="Stage 1: Minor Absurdity (Initial Policy / Behavior)"
              placeholder="e.g. Mandatory weekly surveys asking employees to rate their 'Joy in Paperwork'"
              field={formData.satireEscalationStage1 || createField('')}
              onChange={f => updateField('satireEscalationStage1', f)}
            />
            <FieldInputWrapper
              label="Stage 2: Larger Absurdity (Institutional Endorsement)"
              placeholder="e.g. A department is penalized because its 'Joy' scores were too realistic"
              field={formData.satireEscalationStage2 || createField('')}
              onChange={f => updateField('satireEscalationStage2', f)}
            />
            <FieldInputWrapper
              label="Stage 3: Institutional Normalization (Promotions based on error)"
              placeholder="e.g. An AI chatbot is trained to fake joy scores, winning the CEO innovation medal"
              field={formData.satireEscalationStage3 || createField('')}
              onChange={f => updateField('satireEscalationStage3', f)}
            />
            <FieldInputWrapper
              label="Stage 4: System-Wide Absurdity (Competitors copy the madness)"
              placeholder="e.g. The entire supply chain requires joy-score verification before trucks can depart"
              field={formData.satireEscalationStage4 || createField('')}
              onChange={f => updateField('satireEscalationStage4', f)}
            />
            <FieldInputWrapper
              label="Stage 5: Inevitable Climax (Logical consequence of original premise)"
              placeholder="e.g. The company ceases producing physical goods entirely because simulating joy is more profitable"
              field={formData.satireEscalationStage5 || createField('')}
              onChange={f => updateField('satireEscalationStage5', f)}
            />
          </div>
        </div>
      </div>
    );
  }

  // Render Mystery / Detective Form
  if (archetype === 'mystery') {
    return (
      <div className="space-y-6">
        <div className="bg-slate-900 text-white p-4 rounded-xl flex items-center justify-between">
          <div>
            <h4 className="font-bold text-sm">Mystery & Detective Architecture</h4>
            <p className="text-xs text-slate-300">
              The crime, suspect matrix, clue ledger with red herrings, and rigorous revelation structure.
            </p>
          </div>
          <span className="text-[10px] bg-emerald-900 text-emerald-200 px-2.5 py-1 rounded font-mono">
            Detective Lab
          </span>
        </div>

        {/* The Mystery Foundation */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <FieldInputWrapper
            label="What Happened? (The Crime/Incident)"
            placeholder="e.g. Chief shipping registrar found poisoned in locked lighthouse control room"
            field={formData.mysteryWhatHappened || createField('')}
            onChange={f => updateField('mysteryWhatHappened', f)}
            onSuggestAi={() => onSuggestField('mysteryWhatHappened', 'The Crime')}
          />
          <FieldInputWrapper
            label="Who Appears Responsible? (The False Culprit)"
            placeholder="e.g. The estranged nephew who inherited the debt"
            field={formData.mysteryAppearsResponsible || createField('')}
            onChange={f => updateField('mysteryAppearsResponsible', f)}
            onSuggestAi={() => onSuggestField('mysteryAppearsResponsible', 'False Culprit')}
          />
          <FieldInputWrapper
            label="Who is Actually Responsible & Why?"
            placeholder="e.g. The harbor doctor, to conceal that the quarantine certificate was forged"
            field={formData.mysteryActuallyResponsible || createField('')}
            onChange={f => updateField('mysteryActuallyResponsible', f)}
            onSuggestAi={() => onSuggestField('mysteryActuallyResponsible', 'True Culprit')}
          />
          <FieldInputWrapper
            label="Detective Profile & Personal Stake"
            placeholder="e.g. Silas Vance, discredited investigator seeking reinstatement"
            field={formData.detectiveName || createField('')}
            onChange={f => updateField('detectiveName', f)}
          />
        </div>

        {/* Suspect Matrix */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h5 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-indigo-600" />
              Suspect Matrix
            </h5>
            <button
              type="button"
              onClick={addSuspect}
              className="text-xs text-indigo-600 hover:text-indigo-800 font-medium flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Suspect
            </button>
          </div>

          {(formData.suspectMatrix || []).length === 0 ? (
            <div className="text-xs text-slate-400 p-4 border border-dashed border-slate-200 rounded-xl text-center">
              No suspects in ledger. Click &quot;Add Suspect&quot; to build motive, means, and alibis.
            </div>
          ) : (
            <div className="space-y-3">
              {(formData.suspectMatrix || []).map((susp, idx) => (
                <div key={susp.id} className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5">
                  <div className="flex items-center justify-between">
                    <input
                      type="text"
                      value={susp.name}
                      onChange={e => {
                        const updated = [...(formData.suspectMatrix || [])];
                        updated[idx].name = e.target.value;
                        updateField('suspectMatrix', updated);
                      }}
                      className="text-xs font-bold text-slate-800 bg-transparent border-b border-slate-300 focus:border-indigo-500 focus:outline-none"
                      placeholder="Suspect Full Name"
                    />
                    <button
                      type="button"
                      onClick={() => removeSuspect(susp.id)}
                      className="text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <FieldInputWrapper
                      label="Motive"
                      field={susp.motive}
                      onChange={f => {
                        const updated = [...(formData.suspectMatrix || [])];
                        updated[idx].motive = f;
                        updateField('suspectMatrix', updated);
                      }}
                    />
                    <FieldInputWrapper
                      label="Means & Opportunity"
                      field={susp.opportunity}
                      onChange={f => {
                        const updated = [...(formData.suspectMatrix || [])];
                        updated[idx].opportunity = f;
                        updateField('suspectMatrix', updated);
                      }}
                    />
                    <FieldInputWrapper
                      label="Secret & Alibi Flaw"
                      field={susp.secret}
                      onChange={f => {
                        const updated = [...(formData.suspectMatrix || [])];
                        updated[idx].secret = f;
                        updateField('suspectMatrix', updated);
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Clue System Ledger */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h5 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <Search className="w-3.5 h-3.5 text-indigo-600" />
              Clue System & Red Herrings
            </h5>
            <button
              type="button"
              onClick={addClue}
              className="text-xs text-indigo-600 hover:text-indigo-800 font-medium flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Clue
            </button>
          </div>

          {(formData.clueSystem || []).length === 0 ? (
            <div className="text-xs text-slate-400 p-4 border border-dashed border-slate-200 rounded-xl text-center">
              No clues registered. Add physical or testimonial clues to ensure a watertight logical puzzle.
            </div>
          ) : (
            <div className="space-y-3">
              {(formData.clueSystem || []).map((clue, cIdx) => (
                <div key={clue.id} className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5">
                  <div className="flex items-center justify-between">
                    <input
                      type="text"
                      value={clue.clueName}
                      onChange={e => {
                        const updated = [...(formData.clueSystem || [])];
                        updated[cIdx].clueName = e.target.value;
                        updateField('clueSystem', updated);
                      }}
                      className="text-xs font-bold text-slate-800 bg-transparent border-b border-slate-300 focus:border-indigo-500 focus:outline-none"
                      placeholder="Clue Name (e.g. Broken Watch, Smudged Log)"
                    />
                    <div className="flex items-center gap-2">
                      <label className="flex items-center gap-1 text-[11px] text-slate-600 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={clue.isRedHerring.value}
                          onChange={e => {
                            const updated = [...(formData.clueSystem || [])];
                            updated[cIdx].isRedHerring.value = e.target.checked;
                            updateField('clueSystem', updated);
                          }}
                          className="rounded text-amber-600"
                        />
                        <span>Red Herring</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => removeClue(clue.id)}
                        className="text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <FieldInputWrapper
                      label="Appears to Mean (False lead)"
                      field={clue.appearsToMean}
                      onChange={f => {
                        const updated = [...(formData.clueSystem || [])];
                        updated[cIdx].appearsToMean = f;
                        updateField('clueSystem', updated);
                      }}
                    />
                    <FieldInputWrapper
                      label="Actually Means (The Real Truth)"
                      field={clue.actuallyMeans}
                      onChange={f => {
                        const updated = [...(formData.clueSystem || [])];
                        updated[cIdx].actuallyMeans = f;
                        updateField('clueSystem', updated);
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Render Comic / Graphic Novel Form
  if (archetype === 'comic' || archetype === 'graphic_novel') {
    return (
      <div className="space-y-6">
        <div className="bg-slate-900 text-white p-4 rounded-xl flex items-center justify-between">
          <div>
            <h4 className="font-bold text-sm">
              {archetype === 'comic' ? 'Comic Book & Gag Architecture' : 'Cinematic Graphic Novel Framework'}
            </h4>
            <p className="text-xs text-slate-300">
              Visual pacing, panel balance, recurring gags, and cinematic story beats with minimal exposition.
            </p>
          </div>
          <span className="text-[10px] bg-rose-900 text-rose-200 px-2.5 py-1 rounded font-mono">
            Sequential Art
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <FieldInputWrapper
            label="Visual Style & Inking"
            description="e.g. High-contrast noir inks, Ligne claire, Dynamic manga speedlines"
            field={formData.comicVisualStyle || createField('Clean European Ligne Claire with dynamic expressive shadows')}
            onChange={f => updateField('comicVisualStyle', f)}
          />
          <FieldInputWrapper
            label="Visual Hook / Iconic Image"
            description="The single visual that immediately communicates this story"
            placeholder="e.g. A solitary clocktower glowing through thick purple smog"
            field={formData.visualHook || createField('')}
            onChange={f => updateField('visualHook', f)}
            onSuggestAi={() => onSuggestField('visualHook', 'Visual Hook')}
          />
          <FieldInputWrapper
            label="Shown Instead of Explained"
            description="What exposition is replaced purely by visual details?"
            placeholder="e.g. The character’s prosthetic arm repair kit shows his past military engineer rank"
            field={formData.shownInsteadOfExplained || createField('')}
            onChange={f => updateField('shownInsteadOfExplained', f)}
          />
        </div>

        {/* Running Gags for comic */}
        {archetype === 'comic' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h5 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                <Smile className="w-3.5 h-3.5 text-amber-600" />
                Running Gags & Escalation
              </h5>
              <button
                type="button"
                onClick={addRunningGag}
                className="text-xs text-indigo-600 hover:text-indigo-800 font-medium flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Running Gag
              </button>
            </div>

            {(formData.comicRunningGags || []).length === 0 ? (
              <div className="text-xs text-slate-400 p-4 border border-dashed border-slate-200 rounded-xl text-center">
                No running gags registered. Add multi-page visual gags with setup, variation, and payoff.
              </div>
            ) : (
              <div className="space-y-3">
                {(formData.comicRunningGags || []).map((gag, gIdx) => (
                  <div key={gag.id} className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800">Gag #{gIdx + 1}</span>
                      <button
                        type="button"
                        onClick={() => removeRunningGag(gag.id)}
                        className="text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2">
                      <FieldInputWrapper
                        label="1. First Appearance"
                        field={gag.firstAppearance}
                        onChange={f => {
                          const updated = [...(formData.comicRunningGags || [])];
                          updated[gIdx].firstAppearance = f;
                          updateField('comicRunningGags', updated);
                        }}
                      />
                      <FieldInputWrapper
                        label="2. Escalation"
                        field={gag.escalation}
                        onChange={f => {
                          const updated = [...(formData.comicRunningGags || [])];
                          updated[gIdx].escalation = f;
                          updateField('comicRunningGags', updated);
                        }}
                      />
                      <FieldInputWrapper
                        label="3. Variation"
                        field={gag.variation}
                        onChange={f => {
                          const updated = [...(formData.comicRunningGags || [])];
                          updated[gIdx].variation = f;
                          updateField('comicRunningGags', updated);
                        }}
                      />
                      <FieldInputWrapper
                        label="4. Climax Payoff"
                        field={gag.payoff}
                        onChange={f => {
                          const updated = [...(formData.comicRunningGags || [])];
                          updated[gIdx].payoff = f;
                          updateField('comicRunningGags', updated);
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  // Render Creative-Writing Manual Form
  if (archetype === 'writing_manual') {
    return (
      <div className="space-y-4">
        <div className="bg-slate-900 text-white p-4 rounded-xl flex items-center justify-between">
          <div>
            <h4 className="font-bold text-sm">Creative Writing Manual & Lab Architecture</h4>
            <p className="text-xs text-slate-300">
              Pedagogical objectives, teaching philosophy, and progressive 7-tier exercise generators.
            </p>
          </div>
          <span className="text-[10px] bg-purple-900 text-purple-200 px-2.5 py-1 rounded font-mono">
            Craft Masterclass
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <FieldInputWrapper
            label="Learning Objective"
            description="What core narrative muscle will the reader develop?"
            placeholder="e.g. Mastering Dramatic Subtext & The Unspoken Conflict in Dialogue"
            field={formData.manualLearningObjective || createField('')}
            onChange={f => updateField('manualLearningObjective', f)}
            onSuggestAi={() => onSuggestField('manualLearningObjective', 'Learning Objective')}
          />
          <FieldInputWrapper
            label="Target Audience Level"
            field={formData.manualAudience || createField('Intermediate to Advanced Authors')}
            onChange={f => updateField('manualAudience', f)}
            options={['Beginner / Aspiring Novelist', 'Intermediate to Advanced Authors', 'Professional Novelists & Editors', 'Genre Specialists']}
            isSelect
          />
          <FieldInputWrapper
            label="Craft Subject"
            field={formData.manualSubject || createField('Dialogue & Dramatic Tension')}
            onChange={f => updateField('manualSubject', f)}
            options={['Character Arc & Flaw Engineering', 'Plot Architecture & Reversals', 'Dialogue Subtext & Voice', 'Scene Surgery & Pacing', 'Anti-Cliché & Trope Inversion', 'Worldbuilding & Sensory Lore']}
            isSelect
          />
          <FieldInputWrapper
            label="Teaching Voice & Style"
            field={formData.manualTeachingStyle || createField('Surgical, witty, workshop-driven')}
            onChange={f => updateField('manualTeachingStyle', f)}
            options={['Surgical, witty, workshop-driven', 'Academic & Rigorous', 'Conversational & Encouraging', 'Cynical Editor & Tough Love']}
            isSelect
          />
          <div className="md:col-span-2">
            <FieldInputWrapper
              label="Practical Manual Output"
              description="The tangible handbook or tool created for the student"
              placeholder="e.g. A tension-calibrated scene rewriting manual with diagnostic checklists and 7-tier mastery exercises"
              field={formData.manualPracticalOutput || createField('')}
              onChange={f => updateField('manualPracticalOutput', f)}
            />
          </div>
        </div>
      </div>
    );
  }

  // Fallback for other archetypes (Fantasy, Sci-Fi, Thriller, Romance, Horror, etc.)
  return (
    <div className="space-y-4">
      <div className="bg-slate-900 text-white p-4 rounded-xl flex items-center justify-between">
        <div>
          <h4 className="font-bold text-sm capitalize">{archetype.replace(/_/g, ' ')} Engine</h4>
          <p className="text-xs text-slate-300">
            Specialized questions and thematic parameters for {archetype.replace(/_/g, ' ')}.
          </p>
        </div>
        <span className="text-[10px] bg-slate-800 text-slate-200 px-2.5 py-1 rounded font-mono">
          Specialized Form
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <FieldInputWrapper
          label="Central Thematic Conflict"
          placeholder="e.g. Technology vs Human Intimacy, or Survival vs Morality"
          field={formData.theme || createField('')}
          onChange={f => updateField('theme', f)}
          onSuggestAi={() => onSuggestField('theme', 'Thematic Conflict')}
        />
        <FieldInputWrapper
          label="Setting & World Rules"
          placeholder="e.g. Near-future orbital colony with strict algorithmic rationing"
          field={formData.setting || createField('')}
          onChange={f => updateField('setting', f)}
          onSuggestAi={() => onSuggestField('setting', 'World Rules & Setting')}
        />
        <FieldInputWrapper
          label="Antagonistic Force / Core Pressure"
          placeholder="e.g. An AI quarantine system or an unyielding family dynasty"
          field={formData.antagonisticDescription || createField('')}
          onChange={f => updateField('antagonisticDescription', f)}
          onSuggestAi={() => onSuggestField('antagonisticDescription', 'Antagonistic Force')}
        />
        <FieldInputWrapper
          label="Point of No Return (Midpoint Crisis)"
          placeholder="e.g. The character destroys their return ticket to save the archive"
          field={formData.characterArcPointOfNoReturn || createField('')}
          onChange={f => updateField('characterArcPointOfNoReturn', f)}
          onSuggestAi={() => onSuggestField('characterArcPointOfNoReturn', 'Point of No Return')}
        />
      </div>
    </div>
  );
};
