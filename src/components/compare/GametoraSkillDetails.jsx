import React from 'react';
import { Clock, Activity, Target, Compass, Sparkles } from 'lucide-react';
import { buildGametoraSkillGuide } from '../../engine/skills/gametoraGuide';

const EFFECT_TONE_CLASS = {
  sky: 'bg-sky-bg border-sky/40 text-sky',
  turf: 'bg-turf-bg border-turf/40 text-turf',
  gold: 'bg-gold-bg border-gold-solid/40 text-gold-text',
  sakura: 'bg-sakura-bg border-sakura/40 text-sakura',
  stamina: 'bg-stat-stamina-bg border-stat-stamina-text/40 text-stat-stamina-text',
};

export default function GametoraSkillDetails({
  skillName,
  fallback = {},
  compact = false,
}) {
  const guide = buildGametoraSkillGuide(skillName, fallback);

  if (compact) {
    return (
      <div className="space-y-1.5 pt-1">
        <div className="flex flex-wrap items-center gap-1.5 text-2xs">
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-chip bg-surface border border-line text-ink-secondary font-mono font-bold">
            <Clock className="w-3 h-3 text-sky shrink-0" />
            {guide.durationLabel}
          </span>
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-chip bg-surface border border-line text-ink-secondary font-bold">
            <Compass className="w-3 h-3 text-turf shrink-0" />
            {guide.phaseLabel}
          </span>
          {guide.costLabel && (
            <span className="px-1.5 py-0.5 rounded-chip bg-subsurface border border-line text-gold-text font-mono font-extrabold">
              {guide.costLabel}
            </span>
          )}
          {guide.effectsList.map((eff) => (
            <span
              key={eff.label}
              className={`px-1.5 py-0.5 rounded-chip border font-mono font-extrabold ${
                EFFECT_TONE_CLASS[eff.tone] || EFFECT_TONE_CLASS.sky
              }`}
            >
              {eff.label}
            </span>
          ))}
        </div>
        <div className="text-2xs text-ink-secondary leading-snug">
          <strong className="text-ink">Condição:</strong> {guide.conditionSummary}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2.5 pt-2 border-t border-line">
      {/* Faixa técnica estilo Gametora (Duração · Fase · Efeitos · Custo) */}
      <div className="flex flex-wrap items-center gap-1.5 text-2xs">
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-chip bg-surface border border-line text-ink font-mono font-bold">
          <Clock className="w-3 h-3 text-sky shrink-0" />
          Duração: {guide.durationLabel}
        </span>
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-chip bg-surface border border-line text-ink-secondary font-bold">
          <Compass className="w-3 h-3 text-turf shrink-0" />
          {guide.phaseLabel}
        </span>
        {guide.costLabel && (
          <span className="px-2 py-0.5 rounded-chip bg-gold-bg border border-gold-solid/40 text-gold-text font-mono font-extrabold">
            {guide.costLabel}
          </span>
        )}
        {guide.effectsList.map((eff) => (
          <span
            key={eff.label}
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-chip border font-mono font-extrabold ${
              EFFECT_TONE_CLASS[eff.tone] || EFFECT_TONE_CLASS.sky
            }`}
          >
            <Activity className="w-3 h-3 shrink-0" />
            {eff.label}
          </span>
        ))}
      </div>

      {/* Explicação estruturada em PT-BR */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-2xs">
        <div className="bg-surface border border-line rounded-control p-2.5 space-y-1">
          <div className="font-extrabold uppercase tracking-wide text-sky">
            O que faz &amp; Condição
          </div>
          <p className="text-ink-secondary leading-relaxed">{guide.whatItDoes}</p>
          <p className="text-ink-muted leading-snug">
            <strong className="text-ink-secondary">Gatilho:</strong> {guide.conditionSummary}
          </p>
        </div>

        <div className="bg-surface border border-line rounded-control p-2.5 space-y-1">
          <div className="font-extrabold uppercase tracking-wide text-turf flex items-center gap-1">
            <Target className="w-3 h-3 shrink-0" /> Para que serve &amp; Como usar
          </div>
          <p className="text-ink-secondary leading-relaxed">{guide.whatItIsFor}</p>
          <p className="text-ink-muted leading-snug">
            <strong className="text-ink-secondary">Uso ideal:</strong> {guide.bestUsage}
          </p>
        </div>
      </div>

      {/* Cenários onde brilha */}
      <div className="flex flex-wrap items-center gap-1.5 text-2xs">
        <span className="inline-flex items-center gap-1 font-extrabold text-gold-text uppercase tracking-wide">
          <Sparkles className="w-3 h-3 shrink-0" /> Cenários ideais:
        </span>
        {guide.bestScenarios.map((sc) => (
          <span
            key={sc}
            className="px-2 py-0.5 rounded-chip bg-surface border border-line text-ink-secondary font-semibold"
          >
            {sc}
          </span>
        ))}
      </div>
    </div>
  );
}
