import React from 'react';
import { Layers, Search, ExternalLink } from 'lucide-react';
import { UmaAvatar } from './GameVisuals';
import SectionDrawer from './SectionDrawer';
import {
  getWhiteSparkName,
  getWhiteSparkStars,
} from '../engine/UmaMoeParentHelper';

export default function UmaMoeParentsPanel({
  parentRec,
  targetMaster,
}) {
  if (!parentRec || !targetMaster) return null;

  const {
    parents = [],
    alternativeParents = [],
    ownedBackupParents = [],
    savedParentsMatch = [],
    blueSparkPlan,
    pinkSparkPlan,
    whiteSparkPlan,
    pairAffinity,
    rentalCardName,
    combinedDatabaseUrl,
    combinedWithRentalUrl,
    lineagePlannerUrl,
  } = parentRec;

  const affinityToneClass =
    pairAffinity?.tier?.tone === 'emerald'
      ? 'bg-stat-wit-bg text-stat-wit-text border-turf-solid/40'
      : pairAffinity?.tier?.tone === 'sky'
        ? 'bg-stat-speed-bg text-stat-speed-text border-sky-solid/40'
        : 'bg-stat-power-bg text-stat-power-text border-gold-solid/40';

  return (
    <div className="space-y-4 pt-4 border-t border-line">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h4 className="text-base font-extrabold text-ink flex items-center gap-2">
              <Layers className="w-4 h-4 text-stat-group-text" />
              Recomendação de Parents &amp; Linhagem
            </h4>
          </div>
          <p className="text-xs text-ink-secondary">
            Pais recomendados, sparks e afinidade base com filtros prontos para encontrar Trainer IDs no jogo.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={combinedDatabaseUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-pill bg-stat-group-text hover:opacity-95 text-surface text-xs font-bold border-b-[3px] border-line-strong active:translate-y-[1px] transition-transform"
          >
            <Search className="w-3.5 h-3.5" />
            <span>Buscar Pais Online</span>
            <ExternalLink className="w-3 h-3" />
          </a>

          {combinedWithRentalUrl && rentalCardName && (
            <a
              href={combinedWithRentalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-pill bg-surface border border-line-strong border-b-[3px] text-xs font-bold text-ink hover:bg-subsurface active:translate-y-[1px] active:border-b transition-transform"
              title={`Filtrar também pela carta de empréstimo: ${rentalCardName}`}
            >
              <span>+ Carta {rentalCardName.split(' (')[0]}</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}

          <a
            href={lineagePlannerUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-pill bg-surface border border-line-strong border-b-[3px] text-xs font-bold text-ink-secondary hover:text-ink hover:bg-subsurface active:translate-y-[1px] active:border-b transition-transform"
          >
            <span>Lineage Planner</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>

      {pairAffinity && parents.length >= 2 && (
        <div className="bg-subsurface border border-line rounded-control px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className={`text-2xs font-black px-2.5 py-0.5 rounded-control border ${affinityToneClass}`}>
              {pairAffinity.tier.symbol} {pairAffinity.tier.label}
            </span>
            <span className="text-ink-secondary font-semibold">
              Afinidade Base dos Pais:{' '}
              <strong className="text-ink font-black">{pairAffinity.baseSum} pts</strong>
            </span>
          </div>
          <div className="text-2xs text-ink-secondary font-medium tabular-nums">
            Alvo×P1 <strong className="text-turf">+{pairAffinity.targetToP1}</strong> · Alvo×P2{' '}
            <strong className="text-turf">+{pairAffinity.targetToP2}</strong> · P1×P2{' '}
            <strong className="text-sky">+{pairAffinity.p1ToP2}</strong>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {parents.map((par) => (
          <div
            key={`${par.slotLabel}-${par.umaId}`}
            className={`p-4 rounded-card border space-y-3 transition-colors shadow-paper ${
              par.owned
                ? 'bg-turf-bg border-turf-solid/40'
                : 'bg-stat-group-bg border-stat-group-text/30'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3 min-w-0">
                <UmaAvatar
                  master={par.uma}
                  size="sm"
                  starLevel={par.ownedInstance?.starUnlock || par.uma.baseRarity || 3}
                />
                <div className="min-w-0">
                  <div className="text-2xs font-extrabold uppercase tracking-wide text-stat-group-text">
                    {par.slotLabel} · {par.owned ? 'No Inventário' : 'Via Empréstimo'}
                  </div>
                  <div className="text-sm font-extrabold text-ink truncate">
                    {par.uma.name}
                    {par.uma.title ? (
                      <span className="text-xs text-sakura font-semibold ml-1.5">
                        [{par.uma.title}]
                      </span>
                    ) : null}
                  </div>
                  <div className="text-xs text-gold-text font-bold truncate">
                    Ultimate: {par.uniqueSkillName}
                  </div>
                </div>
              </div>
            </div>

            <div className="text-xs text-sky bg-surface border border-sky-solid/40 rounded-control px-3 py-2 font-semibold">
              Sparks Alvo: {par.sparksToCarry}
            </div>

            {par.savedParent && (
              <div className="text-2xs bg-stat-group-bg border border-stat-group-text/40 text-stat-group-text rounded-control px-3 py-1.5 font-bold flex flex-wrap items-center gap-1.5">
                <span>Seu cadastro ({par.savedParent.source === 'friend' ? 'Empréstimo' : 'Meu Legado'}):</span>
                <span>
                  {par.savedParent.blueSummaryLabel ||
                    `${par.savedParent.blueStars}★ ${par.savedParent.blueStat === 'Wisdom' ? 'Wit' : par.savedParent.blueStat}`}{' '}
                  ·{' '}
                  {par.savedParent.pinkSummaryLabel ||
                    `${par.savedParent.pinkStars}★ ${par.savedParent.pinkAptitude}`}
                </span>
                {Array.isArray(par.savedParent.legacyOrigin) && par.savedParent.legacyOrigin.length > 0 && (
                  <span className="text-2xs font-semibold text-stat-group-text">
                    (Avós: {par.savedParent.legacyOrigin.map((g) => g.uma?.name).filter(Boolean).join(' + ')})
                  </span>
                )}
              </div>
            )}

            <div className="text-xs text-ink-secondary leading-relaxed">{par.reason}</div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <a
                href={par.umaMoeSearchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-control bg-stat-group-text hover:opacity-95 text-surface text-xs font-bold transition-colors"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Buscar Parente Online</span>
                <ExternalLink className="w-3 h-3" />
              </a>
              <a
                href={par.umaMoeBroadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-pill bg-surface border border-line-strong border-b-[3px] text-xs font-bold text-ink-secondary hover:text-ink hover:bg-subsurface active:translate-y-[1px] active:border-b transition-transform"
              >
                <span>Todos Sparks</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        ))}
      </div>

      {alternativeParents.length > 0 && (
        <SectionDrawer
          variant="subpanel"
          defaultOpen={false}
          title="Alternativas de Parents"
          subtitle="Para variar ou substituir os pais principais"
          summary={`${alternativeParents.length} opções`}
          accentClass="text-stat-group-text"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {alternativeParents.map((alt) => (
              <div
                key={alt.umaId}
                className="flex items-center justify-between gap-2 bg-surface border border-line rounded-control px-3 py-2"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <UmaAvatar master={alt.umaMaster} size="xs" starLevel={alt.umaMaster.baseRarity || 3} />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-ink truncate">
                      {alt.umaName}
                    </div>
                    <div className="text-2xs text-ink-secondary truncate">
                      {alt.uniqueSkillName}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <a
                    href={alt.umaMoeSearchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-1.5 rounded-control bg-stat-group-bg border border-stat-group-text/40 hover:bg-stat-group-bg text-stat-group-text"
                    title={`Buscar ${alt.umaName} online`}
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </SectionDrawer>
      )}

      {savedParentsMatch.length > 0 && (
        <SectionDrawer
          variant="subpanel"
          defaultOpen={true}
          title="Seus Parentes Cadastrados Compatíveis (Inventário)"
          subtitle="Ranqueados por afinidade de linhagem + compatibilidade de Blue, Pink e White Sparks"
          summary={`${savedParentsMatch.length} compatível${savedParentsMatch.length > 1 ? 'is' : ''}`}
          accentClass="text-stat-group-text"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {savedParentsMatch.map((sp) => (
              <div
                key={sp.id}
                className={`p-3 rounded-control border space-y-2 ${
                  sp.source === 'friend'
                    ? 'bg-stat-group-bg border-stat-group-text/40'
                    : 'bg-turf-bg border-turf'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <UmaAvatar master={sp.uma} size="xs" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-extrabold text-ink truncate">
                          {sp.uma.name}
                        </span>
                        <span
                          className={`text-2xs px-1.5 py-0.5 rounded-chip font-extrabold shrink-0 ${
                            sp.source === 'friend'
                              ? 'bg-stat-group-bg text-stat-group-text'
                              : 'bg-turf-bg text-turf'
                          }`}
                        >
                          {sp.source === 'friend' ? 'Empréstimo' : 'Meu Legado'}
                        </span>
                      </div>
                      <div className="text-2xs text-ink-secondary break-words">
                        Ult: {sp.uniqueSkillName} · Afinidade +{sp.aff2ToTarget}
                        {sp.lineageAffinity?.grandparentBonus > 0
                          ? ` (+${sp.lineageAffinity.grandparentBonus} Avós)`
                          : ''}
                      </div>
                    </div>
                  </div>
                  <span className="text-2xs font-black px-2 py-0.5 rounded-control bg-surface border border-line text-stat-group-text shrink-0">
                    Score {sp.matchScore}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <span
                    className={`text-2xs px-2 py-0.5 rounded-chip border font-extrabold ${
                      sp.blueMatchType === 'primary'
                        ? 'bg-sky-bg border-sky-solid text-sky'
                        : 'bg-surface border-line text-sky'
                    }`}
                  >
                    {sp.blueSummaryLabel || `${sp.blueStars}★ ${sp.blueStat === 'Wisdom' ? 'Wit' : sp.blueStat}`}
                  </span>
                  <span
                    className={`text-2xs px-2 py-0.5 rounded-chip border font-extrabold ${
                      sp.pinkMatchType !== 'neutral'
                        ? 'bg-sakura-bg border-sakura-solid text-sakura'
                        : 'bg-surface border-line text-sakura'
                    }`}
                  >
                    {sp.pinkSummaryLabel || `${sp.pinkStars}★ ${sp.pinkAptitude}`}
                  </span>
                  <span className="text-2xs px-2 py-0.5 rounded-chip border bg-gold-bg border-gold-solid text-gold-text font-bold">
                    {sp.uniqueStars}★ Unique
                  </span>
                </div>

                {Array.isArray(sp.legacyOrigin) && sp.legacyOrigin.length > 0 && (
                  <div className="bg-surface border border-line rounded-control px-2 py-1.5 space-y-1">
                    <div className="text-2xs font-black uppercase tracking-wide text-stat-group-text">
                      Legacy Origin (Avós)
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {sp.legacyOrigin.map((gp, idx) => (
                        <div
                          key={`${gp.umaId}-${idx}`}
                          className="inline-flex items-center gap-1.5 bg-subsurface border border-line rounded-chip px-1.5 py-0.5 text-2xs"
                        >
                          <UmaAvatar master={gp.uma} size="xs" />
                          <span className="font-bold text-ink truncate max-w-[110px]">
                            {gp.uma?.name || gp.umaId}
                          </span>
                          <span className="text-ink-secondary font-semibold">
                            {gp.blueStars}★ {gp.blueStat === 'Wisdom' ? 'Wit' : gp.blueStat} · {gp.pinkStars}★ {gp.pinkAptitude}
                            {Array.isArray(gp.whiteSparks) && gp.whiteSparks.length > 0
                              ? ` · ${gp.whiteSparks.length} White`
                              : ''}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {Array.isArray(sp.whiteSparks) && sp.whiteSparks.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {sp.whiteSparks.map((ws) => {
                      const wsName = getWhiteSparkName(ws);
                      const wsStars = getWhiteSparkStars(ws);
                      if (!wsName) return null;
                      const matched = sp.matchedWhiteSparks.includes(wsName);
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
                              : 'bg-surface border-line text-ink-secondary'
                          }`}
                        >
                          <strong className="text-gold-text">{wsStars}★</strong> {wsName}
                        </span>
                      );
                    })}
                  </div>
                )}

                {sp.note && (
                  <div className="text-2xs text-ink-secondary break-words">
                    {sp.note}
                  </div>
                )}
              </div>
            ))}
          </div>
        </SectionDrawer>
      )}

      {ownedBackupParents.length > 0 && (
        <SectionDrawer
          variant="subpanel"
          defaultOpen={false}
          title="Opções do seu inventário para usar como Parent"
          subtitle="Suas cavalinhas com maior afinidade de linhagem"
          summary={`${ownedBackupParents.length} Umas`}
          accentClass="text-turf"
        >
          <div className="flex flex-wrap gap-2">
            {ownedBackupParents.map((bp) => (
              <div
                key={bp.umaId}
                className="flex items-center gap-2.5 bg-surface border border-line rounded-control px-3 py-1.5 text-xs"
              >
                <UmaAvatar master={bp.uma} size="xs" starLevel={bp.instance.starUnlock} />
                <div className="min-w-0">
                  <div className="font-bold text-ink truncate">
                    {bp.uma.name}
                  </div>
                  <div className="text-2xs text-ink-secondary break-words">
                    Apt {bp.affinityScore}% · {bp.uniqueSkillName}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </SectionDrawer>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        {blueSparkPlan && (
          <div className="bg-sky-bg border border-sky rounded-control p-3.5 space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-2xs">
              <span className="font-black uppercase text-sky">
                Spark Azul (Atributos)
              </span>
              <span className="font-black text-sky">{blueSparkPlan.starsLayout}</span>
            </div>
            <div className="text-xs font-bold text-ink">{blueSparkPlan.summary}</div>
            <div className="text-2xs text-ink-secondary leading-snug">{blueSparkPlan.reason}</div>
          </div>
        )}

        {pinkSparkPlan && (
          <div className="bg-sakura-bg border border-sakura rounded-control p-3.5 space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-2xs">
              <span className="font-black uppercase text-sakura">
                Spark Rosa (Aptidão)
              </span>
              <span className="font-black text-sakura">
                {pinkSparkPlan.hasUrgentFix ? 'Corrigir' : 'Busca S'}
              </span>
            </div>
            <div className="text-xs font-bold text-ink">{pinkSparkPlan.priorityTarget}</div>
            <div className="text-2xs text-sakura font-semibold">
              {pinkSparkPlan.starsNeeded}
            </div>
          </div>
        )}

        {whiteSparkPlan && (
          <div className="bg-subsurface border border-line rounded-control p-3.5 space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-2xs">
              <span className="font-black uppercase text-ink">Sparks Brancos</span>
              {whiteSparkPlan.scenarioFactor && (
                <span className="font-bold text-turf">
                  Cenário: {whiteSparkPlan.scenarioFactor.label}
                </span>
              )}
            </div>
            <div className="text-xs text-ink-secondary leading-relaxed">
              {whiteSparkPlan.skills.map((ws) => ws.name).join(' · ')}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
