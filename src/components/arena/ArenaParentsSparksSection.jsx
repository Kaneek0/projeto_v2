import React from 'react';
import { Sparkles, Star, Layers } from 'lucide-react';
import { UmaAvatar } from '../GameVisuals';
import { getAptitudeBadgeStyle } from '../gameVisualHelpers';
import SectionDrawer from '../SectionDrawer';
import { Panel, formatSkillRoleLabel } from '../ui';
import { getWhiteSparkName, getWhiteSparkStars } from '../../engine/UmaMoeParentHelper';

export default function ArenaParentsSparksSection({ selectedArenaSlot, selectedArenaMaster }) {
  if (!selectedArenaSlot?.guide) return null;

  return (
    <>
      <SectionDrawer
        variant="inline"
        defaultOpen={false}
        icon={<Layers className="w-4 h-4 text-stat-group-text" />}
        title={`Quais Parents Utilizar para ${selectedArenaMaster.name}`}
        subtitle="Combinação ideal de Pais para passar as Ultimates e Sparks certos"
        summary={
          (selectedArenaSlot.guide.parents || []).map((p) => p.uma.name).join(' + ') || 'Ver pais'
        }
        accentClass="text-stat-group-text"
      >
        <div className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {(selectedArenaSlot.guide.parents || []).map((par) => (
              <div
                key={`${par.slotLabel}-${par.uma.id}`}
                className={`p-3.5 rounded-card border space-y-2.5 ${
                  par.owned
                    ? 'bg-turf-bg border-turf'
                    : 'bg-stat-group-bg border-stat-group-text/40'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <UmaAvatar
                      master={par.uma}
                      size="sm"
                      starLevel={par.ownedInstance?.starUnlock || 3}
                    />
                    <div className="min-w-0">
                      <div className="text-2xs font-black uppercase text-stat-group-text">
                        {par.slotLabel} · {par.owned ? 'No Inventário' : 'Empréstimo'}
                      </div>
                      <div className="text-sm font-extrabold text-ink truncate">
                        {par.uma.name}
                        {par.uma.title ? (
                          <span className="text-2xs text-sakura font-semibold ml-1.5">
                            [{par.uma.title}]
                          </span>
                        ) : null}
                      </div>
                      <div className="text-2xs text-gold-text font-bold line-clamp-2 break-words">
                        Ultimate: {par.uniqueSkillName}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="text-xs text-sky bg-surface border border-sky rounded-control px-3 py-1.5 font-semibold">
                  Sparks neste Parent: {par.sparksToCarry}
                </div>

                {par.savedParent && (
                  <div className="text-2xs bg-stat-group-bg border border-stat-group-text/40 text-stat-group-text rounded-control px-3 py-1.5 font-bold flex flex-wrap items-center gap-1.5">
                    <span>
                      Seu cadastro (
                      {par.savedParent.source === 'friend' ? 'Empréstimo' : 'Meu Legado'}):
                    </span>
                    <span>
                      {par.savedParent.blueSummaryLabel ||
                        `${par.savedParent.blueStars}★ ${par.savedParent.blueStat === 'Wisdom' ? 'Wit' : par.savedParent.blueStat}`}{' '}
                      ·{' '}
                      {par.savedParent.pinkSummaryLabel ||
                        `${par.savedParent.pinkStars}★ ${par.savedParent.pinkAptitude}`}
                    </span>
                    {Array.isArray(par.savedParent.legacyOrigin) &&
                      par.savedParent.legacyOrigin.length > 0 && (
                        <span className="text-2xs font-semibold text-stat-group-text">
                          (Avós:{' '}
                          {par.savedParent.legacyOrigin
                            .map((g) => g.uma?.name)
                            .filter(Boolean)
                            .join(' + ')}
                          )
                        </span>
                      )}
                  </div>
                )}

                <div className="text-2xs text-ink-secondary leading-snug">{par.reason}</div>
              </div>
            ))}
          </div>

          {selectedArenaSlot.guide.savedParentsMatch?.length > 0 && (
            <div className="bg-stat-group-bg border border-stat-group-text/40 rounded-card p-3.5 space-y-2.5">
              <div className="text-xs font-extrabold text-stat-group-text">
                Seus Parentes Cadastrados Compatíveis (Inventário):
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {selectedArenaSlot.guide.savedParentsMatch.map((sp) => (
                  <div
                    key={sp.id}
                    className="bg-surface border border-line rounded-control p-2.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <UmaAvatar master={sp.uma} size="xs" />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-ink truncate">{sp.uma.name}</div>
                          <div className="text-2xs text-ink-secondary break-words">
                            {sp.source === 'friend' ? 'Empréstimo' : 'Meu Legado'} · Afinidade +
                            {sp.aff2ToTarget}
                            {sp.lineageAffinity?.grandparentBonus > 0
                              ? ` (+${sp.lineageAffinity.grandparentBonus} Avós)`
                              : ''}
                          </div>
                        </div>
                      </div>
                      <span className="text-2xs font-black text-stat-group-text shrink-0">
                        Score {sp.matchScore}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1 text-2xs font-bold">
                      <span className="px-1.5 py-0.5 rounded-chip bg-sky-bg border border-sky text-sky">
                        {sp.blueSummaryLabel || `${sp.blueStars}★ ${sp.blueStat === 'Wisdom' ? 'Wit' : sp.blueStat}`}
                      </span>
                      <span className="px-1.5 py-0.5 rounded-chip bg-sakura-bg border border-sakura text-sakura">
                        {sp.pinkSummaryLabel || `${sp.pinkStars}★ ${sp.pinkAptitude}`}
                      </span>
                      <span className="px-1.5 py-0.5 rounded-chip bg-gold-bg border border-gold-solid text-gold-text">
                        {sp.uniqueStars}★ Unique
                      </span>
                    </div>
                    {Array.isArray(sp.legacyOrigin) && sp.legacyOrigin.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1 text-2xs text-stat-group-text bg-subsurface border border-line rounded-control px-2 py-1">
                        <span className="font-black uppercase text-2xs text-stat-group-text mr-0.5">
                          Avós:
                        </span>
                        {sp.legacyOrigin.map((gp, gpIdx) => (
                          <span key={`${gp.umaId}-${gpIdx}`} className="font-semibold">
                            {gpIdx > 0 ? '· ' : ''}
                            {gp.uma?.name || gp.umaId} ({gp.blueStars}★ {gp.blueStat === 'Wisdom' ? 'Wit' : gp.blueStat}
                            {Array.isArray(gp.whiteSparks) && gp.whiteSparks.length > 0
                              ? ` · ${gp.whiteSparks.length} White`
                              : ''}
                            )
                          </span>
                        ))}
                      </div>
                    )}
                    {Array.isArray(sp.whiteSparks) && sp.whiteSparks.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {sp.whiteSparks.map((ws) => {
                          const wsName = getWhiteSparkName(ws);
                          const wsStars = getWhiteSparkStars(ws);
                          if (!wsName) return null;
                          const matched = sp.matchedWhiteSparks?.includes(wsName);
                          const parts = [];
                          if (ws?.ownStars > 0) parts.push(`${ws.ownStars}★ Pai`);
                          if (ws?.gp1Stars > 0) parts.push(`${ws.gp1Stars}★ Avô 1`);
                          if (ws?.gp2Stars > 0) parts.push(`${ws.gp2Stars}★ Avô 2`);
                          return (
                            <span
                              key={wsName}
                              title={parts.length > 0 ? parts.join(' + ') : undefined}
                              className={`text-2xs px-1.5 py-0.5 rounded-chip border font-semibold ${
                                matched
                                  ? 'bg-turf-bg border-turf text-turf'
                                  : 'bg-subsurface border-line text-ink-secondary'
                              }`}
                            >
                              <strong className="text-gold-text">{wsStars}★</strong> {wsName}
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {selectedArenaSlot.guide.ownedBackupParents?.length > 0 && (
            <Panel variant="subpanel" className="p-3.5 space-y-2">
              <div className="text-xs font-bold text-ink-secondary">
                Opções do seu inventário com boa afinidade para usar como Parent:
              </div>
              <div className="flex flex-wrap gap-2">
                {selectedArenaSlot.guide.ownedBackupParents.map((bp) => (
                  <div
                    key={bp.uma.id}
                    className="flex items-center gap-2 bg-surface border border-line rounded-control px-2.5 py-1.5 text-xs"
                  >
                    <UmaAvatar
                      master={bp.uma}
                      size="xs"
                      starLevel={bp.instance.starUnlock}
                    />
                    <div className="min-w-0">
                      <div className="font-bold text-ink truncate">{bp.uma.name}</div>
                      <div className="text-2xs text-ink-secondary break-words">
                        {bp.uniqueSkillName} · Afinidade {bp.affinityScore}%
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </Panel>
          )}
        </div>
      </SectionDrawer>

      {/* SPARKS PARA OBTER */}
      <SectionDrawer
        variant="inline"
        defaultOpen={false}
        icon={<Sparkles className="w-4 h-4 text-sky" />}
        title="Sparks para Obter (Azuis · Rosas · Brancos)"
        subtitle="Configuração recomendada nos pais e avós durante as inspirações"
        summary={selectedArenaSlot.guide.sparkPlan.blue.starsLayout}
        accentClass="text-sky"
      >
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
          <div className="bg-sky-bg border border-sky rounded-card p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-black uppercase text-sky">
                Sparks Azuis (Atributos)
              </span>
              <span className="text-2xs font-black px-2 py-0.5 rounded-chip bg-surface text-sky border border-sky">
                {selectedArenaSlot.guide.sparkPlan.blue.starsLayout}
              </span>
            </div>
            <div className="text-sm font-extrabold text-ink">
              {selectedArenaSlot.guide.sparkPlan.blue.summary}
            </div>
            <p className="text-2xs text-ink-secondary leading-relaxed">
              {selectedArenaSlot.guide.sparkPlan.blue.reason}
            </p>
          </div>

          <div className="bg-sakura-bg border border-sakura rounded-card p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-black uppercase text-sakura">
                Sparks Rosas (Aptidão)
              </span>
              <span className="text-2xs font-bold px-2 py-0.5 rounded-chip bg-surface text-sakura border border-sakura">
                {selectedArenaSlot.guide.sparkPlan.pink.hasUrgentFix
                  ? 'Correção Necessária'
                  : 'Busca Rank S'}
              </span>
            </div>
            <div className="text-sm font-extrabold text-ink">
              {selectedArenaSlot.guide.sparkPlan.pink.priorityTarget}
            </div>
            <div className="text-2xs text-sakura font-bold">
              Meta: {selectedArenaSlot.guide.sparkPlan.pink.starsNeeded}
            </div>
            <div className="space-y-1 pt-1 border-t border-sakura">
              {selectedArenaSlot.guide.sparkPlan.pink.items.map((pk) => (
                <div
                  key={pk.category}
                  className="flex items-center justify-between text-2xs gap-2"
                >
                  <span className="text-ink-secondary">
                    {pk.category}: <strong>{pk.target}</strong>
                  </span>
                  <span
                    className={`font-black px-1.5 py-0.2 rounded-chip border ${getAptitudeBadgeStyle(
                      pk.currentRank
                    )}`}
                  >
                    {pk.currentRank} → {pk.targetRank}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <Panel variant="subpanel" className="p-3.5 space-y-2">
            <div className="text-xs font-black uppercase text-ink">
              Sparks Brancos (Skills &amp; Cenário)
            </div>
            <div className="space-y-1.5">
              {selectedArenaSlot.guide.sparkPlan.white.skills.map((ws) => (
                <div
                  key={ws.name}
                  className="bg-surface border border-line rounded-control px-2.5 py-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-2xs font-bold text-ink">{ws.name}</span>
                    <span
                      className={`text-2xs font-bold px-1.5 py-0.5 rounded-chip ${
                        ws.inDeckOrUma
                          ? 'bg-sky-bg text-sky'
                          : 'bg-gold-bg text-gold-text'
                      }`}
                    >
                      {ws.inDeckOrUma ? 'Desconto SP' : 'Faltando no Deck'}
                    </span>
                  </div>
                  <div className="text-2xs text-ink-secondary leading-snug mt-0.5">{ws.note}</div>
                </div>
              ))}
            </div>
            <div className="pt-1 border-t border-line space-y-0.5">
              {selectedArenaSlot.guide.sparkPlan.white.scenarioAndRaces.map((sr) => (
                <div key={sr} className="text-2xs text-turf font-semibold">
                  · {sr}
                </div>
              ))}
            </div>
          </Panel>
        </div>
      </SectionDrawer>

      {/* ULTIMATES HERDADAS NECESSÁRIAS */}
      <SectionDrawer
        variant="inline"
        defaultOpen={false}
        icon={<Star className="w-4 h-4 text-gold-text fill-gold-solid" />}
        title={`Ultimates Herdadas Necessárias (${selectedArenaSlot.guide.styleLabel} · ${selectedArenaSlot.distance})`}
        subtitle="Skills únicas para herdar dos pais durante as inspirações da run"
        summary={`${(selectedArenaSlot.guide.inheritedUltimates || []).length} ultimates`}
        accentClass="text-gold-text"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {(selectedArenaSlot.guide.inheritedUltimates || []).map((ult) => (
            <div
              key={ult.umaId}
              className={`p-3.5 rounded-card space-y-2 ${
                ult.priority === 'Essencial'
                  ? 'uma-skill-gold'
                  : 'bg-subsurface border border-line'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <UmaAvatar
                    master={ult.umaMaster}
                    size="xs"
                    starLevel={ult.ownedInstance?.starUnlock || 3}
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-black truncate">{ult.uniqueSkillName}</div>
                    <div className="text-2xs text-ink-secondary break-words">
                      De: <strong>{ult.umaName}</strong> · {formatSkillRoleLabel(ult.role)}
                    </div>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <span
                    className={`text-2xs font-black px-2 py-0.5 rounded-chip ${
                      ult.priority === 'Essencial'
                        ? 'bg-sakura-solid text-sakura-on'
                        : ult.priority === 'Alta'
                          ? 'bg-turf-solid text-turf-on'
                          : 'bg-surface border border-line text-ink-secondary'
                    }`}
                  >
                    {ult.priority}
                  </span>
                  <span
                    className={`text-2xs font-bold ${
                      ult.ownedByUser ? 'text-turf' : 'text-stat-group-text'
                    }`}
                  >
                    {ult.ownedByUser ? 'Você possui' : 'Via Empréstimo'}
                  </span>
                </div>
              </div>
              <p className="text-2xs text-ink-secondary leading-snug">{ult.reason}</p>
            </div>
          ))}
        </div>
      </SectionDrawer>
    </>
  );
}
