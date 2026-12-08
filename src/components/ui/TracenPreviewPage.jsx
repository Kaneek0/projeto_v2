import React, { useState } from 'react';
import {
  Panel,
  Pennant,
  StatChip,
  Button,
  ProgressTrack,
  AptitudeCell,
  Tabs,
  Input,
  Select,
  ThumbFrame,
} from './index';

const SCENARIOS = [
  { id: 'scenario_grandmasters', name: 'Grand Masters' },
  { id: 'scenario_grand_live', name: 'Grand Live' },
  { id: 'scenario_mnt', name: 'Trackblazer' },
  { id: 'scenario_unity_cup', name: 'Unity Cup' },
  { id: 'scenario_ura', name: 'URA Finale' },
];

const DEMO_TABS = [
  { id: 'deck', label: 'Deck', badge: 6 },
  { id: 'skills', label: 'Skills', badge: 12 },
  { id: 'parents', label: 'Parentes', badge: 2 },
];

function ShowcaseColumn({ mode, title, scenario }) {
  const [tab, setTab] = useState('deck');
  const isDark = mode === 'dark';

  const swatches = [
    { name: 'canvas', cls: 'bg-canvas' },
    { name: 'papel', cls: 'bg-surface' },
    { name: 'turf', cls: 'bg-turf-solid' },
    { name: 'sakura', cls: 'bg-sakura-solid' },
    { name: 'ouro', cls: 'bg-gold-solid' },
    { name: isDark ? 'céu' : 'azul', cls: isDark ? 'bg-sky-solid' : 'bg-navy-solid' },
  ];

  return (
    <section
      className={`${isDark ? 'tracen-dark' : ''} bg-canvas text-ink rounded-card border border-line p-5 space-y-4`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-ink-muted">{title}</span>
        <span
          data-scenario={scenario.id}
          className="text-xs font-bold px-2.5 py-0.5 rounded-chip bg-scn-accent-bg text-scn-accent"
        >
          {scenario.name}
        </span>
      </div>

      <Panel
        scenarioId={scenario.id}
        title="Build para Medium"
        subtitle={`${scenario.name} · estilo Pace`}
        right={<Pennant tone="ssr">SSR</Pennant>}
        className="p-4 space-y-3.5"
      >
        <div className="flex flex-wrap gap-1.5">
          <StatChip stat="speed" />
          <StatChip stat="stamina" />
          <StatChip stat="power" />
          <StatChip stat="guts" />
          <StatChip stat="wit" />
          <StatChip stat="friend" />
          <StatChip stat="group" />
        </div>

        <ProgressTrack value={680} min={0} max={1000} label="Meta de stamina" />

        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          <Button variant="primary" size="sm">
            Gerar build
          </Button>
          <Button variant="secondary" size="sm">
            Comparar
          </Button>
          <Button variant="tertiary" size="sm">
            Ajustar
          </Button>
        </div>
      </Panel>

      <Panel accent="none" className="p-4 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Pennant tone="ssr">SSR</Pennant>
            <Pennant tone="sr">SR</Pennant>
            <Pennant tone="r">R</Pennant>
          </div>
          <div className="flex items-center gap-2">
            <ThumbFrame rarity="SSR" className="w-10 h-10 flex items-center justify-center text-xs font-mono font-bold text-gold-text">
              SSR
            </ThumbFrame>
            <ThumbFrame rarity="SR" className="w-10 h-10 flex items-center justify-center text-xs font-mono font-bold text-ink-secondary">
              SR
            </ThumbFrame>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <AptitudeCell label="Turf" rank="S" />
          <AptitudeCell label="Medium" rank="A" />
          <AptitudeCell label="Mile" rank="B" />
          <AptitudeCell label="Long" rank="C" />
          <AptitudeCell label="Dirt" rank="G" />
        </div>

        <Tabs items={DEMO_TABS} value={tab} onChange={setTab} ariaLabel={`Abas exemplo ${mode}`} />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <Input placeholder="Buscar carta ou skill..." aria-label={`Busca ${mode}`} />
          <Select defaultValue="Medium" aria-label={`Distância ${mode}`}>
            <option value="Sprint">Sprint</option>
            <option value="Mile">Mile</option>
            <option value="Medium">Medium</option>
            <option value="Long">Long</option>
          </Select>
        </div>
      </Panel>

      <div className="flex flex-wrap gap-3 pt-1">
        {swatches.map((sw) => (
          <div key={sw.name} className="flex flex-col items-center gap-1">
            <span className={`block w-8 h-8 rounded-chip border border-line ${sw.cls}`} />
            <span className="text-2xs text-ink-muted">{sw.name}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

export default function TracenPreviewPage() {
  const [scenarioId, setScenarioId] = useState('scenario_unity_cup');
  const scenario = SCENARIOS.find((s) => s.id === scenarioId) || SCENARIOS[0];

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <header className="tracen-track-header">
        <div aria-hidden="true" className="h-1 w-full bg-turf-solid" />
        <div className="max-w-6xl mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-pixel text-lg font-bold text-turf">CarotLabs</span>
              <span className="text-xs text-ink-muted">· Prévia do Tema Tracen</span>
            </div>
            <h1 className="text-xl font-extrabold text-ink mt-0.5">
              Sistema Visual — Dia no Tracen &amp; Noite no Tracen
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {SCENARIOS.map((scn) => (
              <Button
                key={scn.id}
                variant={scn.id === scenarioId ? 'primary' : 'tertiary'}
                size="xs"
                onClick={() => setScenarioId(scn.id)}
              >
                {scn.name}
              </Button>
            ))}
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ShowcaseColumn mode="light" title="Claro · Dia no Tracen" scenario={scenario} />
          <ShowcaseColumn mode="dark" title="Escuro · Noite no Tracen" scenario={scenario} />
        </div>
      </main>
    </div>
  );
}
