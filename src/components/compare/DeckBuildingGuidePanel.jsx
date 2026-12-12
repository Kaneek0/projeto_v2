import React, { useState } from 'react';
import { Layers, Sparkles, CheckCircle2, AlertTriangle, ArrowRight } from 'lucide-react';
import { Button, Panel } from '../ui';

const CORE_SLOTS = [
  {
    slot: 'Slots 1–2',
    title: 'Core de Velocidade (2–3 Speed)',
    accent: 'text-sky',
    bg: 'bg-sky-bg border-sky/40',
    desc: 'Base obrigatória de praticamente todo deck Global. Priorize cartas MLB com alta Specialty Priority (60+) e Friendship Bonus alto para bater o cap de Speed com consistência.',
  },
  {
    slot: 'Slots 3–4',
    title: 'Motor Secundário (2 Wit, 2 Guts ou 2 Stamina)',
    accent: 'text-turf',
    bg: 'bg-turf-bg border-turf/40',
    desc: 'Define a identidade do deck: 2 Wit para consistência, energia e skills; 2 Guts para Sprint/Mile agressivo em Grandmasters; ou 2 Stamina para Medium/Long com foco em fôlego.',
  },
  {
    slot: 'Slot 5',
    title: 'Carta Flex (Coringa)',
    accent: 'text-gold-text',
    bg: 'bg-gold-bg border-gold-solid/40',
    desc: 'Completa o que falta à Uma: 1 Power/Guts para Sprint/Mile, 1 Stamina com Gold Recovery (ex.: Super Creek) em Medium/Long, ou a 3ª Speed se a Uma tiver 0% de bônus de Speed.',
  },
  {
    slot: 'Slot 6 (Empréstimo)',
    title: 'Carta Link MLB ou Topo do Meta',
    accent: 'text-sakura',
    bg: 'bg-sakura-bg border-sakura/40',
    desc: 'Sempre use o slot de Empréstimo para uma SSR MLB que você não tem — em Grandmasters (Ancestors & Guides) e Grand Live (Light Hello), a Carta Link do cenário é prioridade máxima.',
  },
];

const SCENARIO_PROPORTIONS = [
  {
    id: 'grandmasters',
    shortLabel: 'Grandmasters',
    scenario: 'Grandmasters (Global Meta)',
    shortMile: '2 Speed · 2 Wit · 1 Flex (Guts/Power) · 1 Group (Link)',
    medLong: '2 Speed · 1–2 Stamina · 1–2 Wit · 1 Group (Link)',
    tip: 'Use a carta de Grupo (Ancestors & Guides) para gerar fragmentos de Deusa e manter energia alta.',
  },
  {
    id: 'grand_live',
    shortLabel: 'Grand Live',
    scenario: 'Grand Live',
    shortMile: '2–3 Speed · 2 Wit · 1 Friend (Light Hello)',
    medLong: '2 Speed · 1–2 Stamina · 1–2 Wit · 1 Friend (Light Hello)',
    tip: 'Light Hello reduz o consumo de energia e libera músicas essenciais; Wit alto ajuda a farmar tokens.',
  },
  {
    id: 'mnt',
    shortLabel: 'Make a New Track',
    scenario: 'Make a New Track (MNT)',
    shortMile: '2 Speed · 2–3 Guts/Wit · 1 Flex (foco 35–50%+ Race Bonus)',
    medLong: '2 Speed · 1–2 Stamina · 2 Wit/Guts (foco 35–50%+ Race Bonus)',
    tip: 'Race Bonus é o atributo nº 1 aqui. Uma SR MLB com 10–15% Race Bonus vence SSR 0LB sem Race Bonus.',
  },
  {
    id: 'unity_ura',
    shortLabel: 'Unity Cup & URA',
    scenario: 'Unity Cup & URA Finale',
    shortMile: '3 Speed · 2 Wit · 1 Flex (Power ou Friend)',
    medLong: '3 Speed · 2 Stamina · 1 Wit (ou Tazuna/Riko)',
    tip: 'Treinos mais tradicionais: priorize cartas com bom Friendship Bonus e Gold Skills garantidas.',
  },
];

const KEY_CARD_STATS = [
  {
    name: 'Friendship Bonus',
    role: 'Escala explosiva nos treinos arco-íris (Rainbow). Quanto maior, mais atributos por turno.',
  },
  {
    name: 'Specialty Priority',
    role: 'Define com que frequência a carta aparece no treino do próprio atributo (50–80+ é excelente).',
  },
  {
    name: 'Training Effectiveness',
    role: 'Bônus universal que funciona em QUALQUER treino onde a carta aparecer — excelente em cartas Wit/Guts/Group.',
  },
  {
    name: 'Race Bonus',
    role: 'Multiplica atributos e Skill Points ganhos após corridas. Crítico no MNT (meta de 35%–50%+ no deck).',
  },
  {
    name: 'Initial Friendship Gauge',
    role: 'Permite alcançar a barra laranja (80) já no Ano 1, ativando treinos arco-íris muito mais cedo.',
  },
  {
    name: 'Gold Skill Garantida',
    role: 'Prefira cartas que entregam Gold Skill compatível com a distância e o estilo da sua Uma (ex.: Professor of Curvature, Swinging Maestro).',
  },
];

export default function DeckBuildingGuidePanel({ onOpenSimulator }) {
  const [scenarioFilter, setScenarioFilter] = useState('ALL');
  const [distanceBand, setDistanceBand] = useState('ALL');

  const visibleProportions =
    scenarioFilter === 'ALL'
      ? SCENARIO_PROPORTIONS
      : SCENARIO_PROPORTIONS.filter((row) => row.id === scenarioFilter);

  return (
    <div className="space-y-5">
      {/* ESTRUTURA DOS 6 SLOTS */}
      <Panel accent="turf" className="p-3.5 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display font-extrabold text-lg text-ink flex items-center gap-2">
              <Layers className="w-4 h-4 text-turf shrink-0" />
              <span>Estrutura Base de um Deck (6 Cartas)</span>
            </h3>
            <p className="text-xs text-ink-secondary">
              Entenda o papel de cada slot para adaptar qualquer deck do meta Global ao seu
              inventário.
            </p>
          </div>
          {onOpenSimulator && (
            <Button type="button" variant="primary" size="sm" onClick={onOpenSimulator}>
              <Sparkles className="w-4 h-4" />
              <span>Testar no Simulador</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {CORE_SLOTS.map((item) => (
            <div
              key={item.slot}
              className="p-3.5 rounded-card bg-subsurface border border-line space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`text-2xs font-black uppercase px-2 py-0.5 rounded-chip border ${item.bg} ${item.accent}`}>
                  {item.slot}
                </span>
              </div>
              <div className={`text-sm font-extrabold ${item.accent}`}>{item.title}</div>
              <p className="text-xs text-ink-secondary leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </Panel>

      {/* PROPORÇÕES POR CENÁRIO */}
      <Panel accent="sky" className="p-3.5 sm:p-5 space-y-3.5">
        <div>
          <h3 className="font-display font-extrabold text-base text-ink">
            Proporções Recomendadas por Cenário (Padrão Game8 / Global)
          </h3>
          <p className="text-xs text-ink-secondary">
            Ajuste o 5º slot (Flex) conforme os bônus de crescimento (+10%/+20%) da sua Uma e os
            Blue Sparks dos seus Parentes.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'ALL', label: 'Todos Cenários' },
              ...SCENARIO_PROPORTIONS.map((s) => ({ id: s.id, label: s.shortLabel })),
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                aria-pressed={scenarioFilter === tab.id}
                onClick={() => setScenarioFilter(tab.id)}
                className={`px-2.5 py-1 rounded-control text-2xs font-bold border transition-colors ${
                  scenarioFilter === tab.id
                    ? 'bg-turf-solid text-turf-on border-turf shadow-paper'
                    : 'bg-surface border-line text-ink-secondary hover:border-turf'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'ALL', label: 'Todas Distâncias' },
              { id: 'shortMile', label: 'Sprint / Mile' },
              { id: 'medLong', label: 'Medium / Long' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                aria-pressed={distanceBand === tab.id}
                onClick={() => setDistanceBand(tab.id)}
                className={`px-2.5 py-1 rounded-control text-2xs font-bold border transition-colors ${
                  distanceBand === tab.id
                    ? 'bg-sky-solid text-sky-on border-sky shadow-paper'
                    : 'bg-surface border-line text-ink-secondary hover:border-sky'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {visibleProportions.map((row) => (
            <div
              key={row.scenario}
              className="p-3.5 rounded-card bg-subsurface border border-line space-y-2"
            >
              <div className="text-sm font-extrabold text-sky">{row.scenario}</div>
              <div className="space-y-1 text-2xs">
                {(distanceBand === 'ALL' || distanceBand === 'shortMile') && (
                  <div className="bg-surface border border-line rounded-control px-2.5 py-1.5">
                    <span className="font-extrabold text-turf uppercase mr-1.5">Sprint / Mile:</span>
                    <span className="font-mono font-bold text-ink">{row.shortMile}</span>
                  </div>
                )}
                {(distanceBand === 'ALL' || distanceBand === 'medLong') && (
                  <div className="bg-surface border border-line rounded-control px-2.5 py-1.5">
                    <span className="font-extrabold text-gold-text uppercase mr-1.5">Medium / Long:</span>
                    <span className="font-mono font-bold text-ink">{row.medLong}</span>
                  </div>
                )}
              </div>
              <p className="text-2xs text-ink-secondary leading-snug">{row.tip}</p>
            </div>
          ))}
        </div>
      </Panel>

      {/* ATRIBUTOS QUE IMPORTAM + ERROS COMUNS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <Panel accent="gold" className="lg:col-span-7 p-3.5 sm:p-5 space-y-3">
          <h3 className="font-display font-extrabold text-base text-ink">
            O que olhar ao escolher cada Carta de Suporte
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {KEY_CARD_STATS.map((st) => (
              <div
                key={st.name}
                className="p-2.5 rounded-control bg-subsurface border border-line space-y-1"
              >
                <div className="text-xs font-extrabold text-gold-text">{st.name}</div>
                <p className="text-2xs text-ink-secondary leading-snug">{st.role}</p>
              </div>
            ))}
          </div>
        </Panel>

        <Panel accent="sakura" className="lg:col-span-5 p-3.5 sm:p-5 space-y-3">
          <h3 className="font-display font-extrabold text-base text-ink">
            Checklist Rápido &amp; Erros Comuns
          </h3>
          <ul className="space-y-2 text-xs text-ink-secondary">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-turf shrink-0 mt-0.5" />
              <span>
                <strong className="text-ink">SR MLB costuma vencer SSR 0LB:</strong> quase sempre
                uma SR 4LB (Lv 45) entrega muito mais stats do que uma SSR sem cópias (Lv 30).
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-turf shrink-0 mt-0.5" />
              <span>
                <strong className="text-ink">Compense com Parentes:</strong> se o deck tem 0 cartas
                de Power ou Stamina, use Parentes com 9★ Blue Spark nesse atributo.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-sakura shrink-0 mt-0.5" />
              <span>
                <strong className="text-ink">Evite misturar 5 tipos diferentes:</strong> espalhar
                cartas demais impede treinos arco-íris duplos e derruba a pontuação final.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-sakura shrink-0 mt-0.5" />
              <span>
                <strong className="text-ink">Não ignore Stamina em Long:</strong> sem 900–1100+ STA
                e 1–2 Gold Recoveries, a Uma perde força antes da reta final.
              </span>
            </li>
          </ul>
        </Panel>
      </div>
    </div>
  );
}
