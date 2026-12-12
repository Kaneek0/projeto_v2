import React from 'react';
import {
  Info,
  RefreshCw,
  Database,
  Globe,
  ExternalLink,
  ArrowRight,
  Clock,
  CheckCircle2,
  ShieldAlert,
} from 'lucide-react';
import {
  InventoryTabIcon,
  BuildSimTabIcon,
  TeamTrialsTabIcon,
  CompareMetaTabIcon,
  ScenarioGuideTabIcon,
} from './GameVisuals';
import { Panel, Button } from './ui';

const METADATA_SOURCES = [
  {
    name: 'uma.moe',
    tag: 'Versão Global & Parents',
    url: 'https://uma.moe',
    secondaryUrl: 'https://uma.moe/tools/lineage-planner',
    secondaryLabel: 'Lineage Planner',
    description:
      'Fornece a versão ativa do servidor Global, busca de Trainer IDs para empréstimo de Parents, Sparks e cálculos de afinidade de linhagem.',
    badgeClass: 'bg-stat-group-bg text-stat-group-text',
  },
  {
    name: 'UmaTools (daftuyda.moe)',
    tag: 'Catálogo & Atributos de Cartas',
    url: 'https://daftuyda.moe',
    secondaryUrl: 'https://github.com/daftuyda/UmaTools',
    secondaryLabel: 'Repositório GitHub',
    description:
      'Base estruturada de Umas, bônus por Limit Break, hints das cartas de suporte e ferramentas auxiliares como planejadores de cenário.',
    badgeClass: 'bg-turf-bg text-turf',
  },
  {
    name: 'GameTora',
    tag: 'Enciclopédia, Eventos & Artes',
    url: 'https://gametora.com/umamusume',
    secondaryUrl: 'https://gametora.com/umamusume/supports',
    secondaryLabel: 'Lista de Suportes',
    description:
      'Referência detalhada de mecânicas dos cenários, tabelas comparativas de cartas, eventos de treino, evolução de skills e ilustrações oficiais.',
    badgeClass: 'bg-sky-bg text-sky',
  },
  {
    name: 'Game8 (Global)',
    tag: 'Guias de Cenário & Meta Decks',
    url: 'https://game8.co/games/Umamusume-Pretty-Derby',
    secondaryUrl: 'https://game8.co/games/Umamusume-Pretty-Derby/archives/536299',
    secondaryLabel: 'Tier List & Guias',
    description:
      'Guias práticos para a versão Global, recomendações de Race Bonus %, proporções de decks por distância e dicas de preparação para Champions Meeting.',
    badgeClass: 'bg-gold-bg text-gold-text',
  },
  {
    name: 'UmamusumeDB',
    tag: 'Títulos, Skills & Sprites HD',
    url: 'https://github.com/shiyuzi-ship-it/umamusumedb',
    description:
      'Fonte de títulos completos das cartas de suporte, nomes de habilidades das corredoras e retratos em alta resolução usados no aplicativo.',
    badgeClass: 'bg-sakura-bg text-sakura',
  },
  {
    name: 'Umalator',
    tag: 'Simulador de Corridas',
    url: 'https://alpha123.github.io/uma-tools/umalator-global/',
    description:
      'Simulador de pista e comparação de skills para testar acelerações, consumo de stamina e ganho real de distância em Champions Meeting.',
    badgeClass: 'bg-turf-bg text-turf',
  },
];

const APP_MODULES = [
  {
    tabId: 'inventory',
    title: 'Meu Inventário',
    icon: InventoryTabIcon,
    accent: 'text-turf bg-turf-bg border-turf',
    description:
      'Gerencie suas Umas (estrelas e Potential), Cartas de Suporte (Limit Break e nível) e Parentes salvos, com importação/exportação em JSON.',
  },
  {
    tabId: 'build',
    title: 'Simulador de Build',
    icon: BuildSimTabIcon,
    accent: 'text-sakura bg-sakura-bg border-sakura',
    description:
      'Calcula o melhor deck com suas cartas + alternativas de empréstimo, alvos de atributos por cenário, skills prioritárias e linhagem de Parents.',
  },
  {
    tabId: 'arena',
    title: 'Team Trials',
    icon: TeamTrialsTabIcon,
    accent: 'text-gold-text bg-gold-bg border-gold-solid',
    description:
      'Otimiza a escalação completa das 5 distâncias (Sprint, Mile, Medium, Long e Dirt) maximizando pontuação de skills, aptidões e bônus de deck.',
  },
  {
    tabId: 'compare',
    title: 'Cartas, Meta & Upgrades',
    icon: CompareMetaTabIcon,
    accent: 'text-sky bg-sky-bg border-sky',
    description:
      'Compare cartas lado a lado por LB, pesquise skills de meta, compare duas skills e veja o plano de prioridade de Limit Break e Potential.',
  },
  {
    tabId: 'scenarios',
    title: 'Guia de Cenários',
    icon: ScenarioGuideTabIcon,
    accent: 'text-stat-group-text bg-stat-group-bg border-line-strong',
    description:
      'Guias completos dos 5 cenários do servidor Global com mecânicas, tetos de atributos, cartas ligadas a cada cenário, decks e metas por ano.',
  },
];

function formatDatePtBr(isoValue) {
  if (!isoValue) return 'Base local integrada';
  const parsed = new Date(isoValue);
  if (Number.isNaN(parsed.getTime())) return String(isoValue);
  return parsed.toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  });
}

export default function InfoTab({
  dbMeta,
  allMasterUmas,
  allMasterCards,
  allScenarios,
  ownedUmas,
  ownedCards,
  ownedParents,
  isSyncing,
  handleSyncRemote,
  setActiveTab,
}) {
  const hasRemoteSync = Boolean(dbMeta?.syncedAt);

  return (
    <div className="space-y-5">
      <Panel as="section" className="p-3 sm:p-5 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="w-8 h-8 rounded-control bg-turf-bg border border-turf flex items-center justify-center text-turf">
                <Info className="w-4 h-4" />
              </span>
              <h2 className="text-lg sm:text-xl font-display font-extrabold text-ink">
                Informações, Banco de Dados &amp; Fontes
              </h2>
            </div>
            <p className="text-xs text-ink-secondary max-w-3xl leading-relaxed">
              Central do assistente CarotLabs para o servidor Global: acompanhe os dados carregados, sincronize atualizações online do catálogo de Umas e cartas e acesse os sites de referência usados nos metadados.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 rounded-control border border-line bg-subsurface overflow-hidden divide-x divide-y divide-line">
          <div className="p-3.5 space-y-1">
            <div className="text-2xs font-bold text-ink-muted">Versão Global</div>
            <div className="text-base font-mono font-bold text-turf tabular-nums">
              {dbMeta?.appVersion ? `v${dbMeta.appVersion}` : 'Local'}
            </div>
            <div className="text-2xs text-ink-secondary break-words font-mono tabular-nums">
              {dbMeta?.resourceVersion ? `Res: ${dbMeta.resourceVersion}` : 'Catálogo integrado'}
            </div>
          </div>

          <div className="p-3.5 space-y-1">
            <div className="text-2xs font-bold text-ink-muted">Umas no Banco</div>
            <div className="text-base font-mono font-bold text-ink tabular-nums">
              {allMasterUmas.length}
            </div>
            <div className="text-2xs text-ink-secondary tabular-nums">
              Suas Umas: <strong className="text-sakura">{ownedUmas.length}</strong>
            </div>
          </div>

          <div className="p-3.5 space-y-1">
            <div className="text-2xs font-bold text-ink-muted">Cartas no Banco</div>
            <div className="text-base font-mono font-bold text-ink tabular-nums">
              {allMasterCards.length}
            </div>
            <div className="text-2xs text-ink-secondary tabular-nums">
              Suas Cartas: <strong className="text-sky">{ownedCards.length}</strong>
            </div>
          </div>

          <div className="p-3.5 space-y-1">
            <div className="text-2xs font-bold text-ink-muted">Cenários Globais</div>
            <div className="text-base font-mono font-bold text-ink tabular-nums">
              {allScenarios.length}
            </div>
            <div className="text-2xs text-ink-secondary">URA até Grandmasters</div>
          </div>

          <div className="p-3.5 space-y-1">
            <div className="text-2xs font-bold text-ink-muted">Parentes Salvos</div>
            <div className="text-base font-mono font-bold text-stat-group-text tabular-nums">
              {ownedParents.length}
            </div>
            <div className="text-2xs text-ink-secondary">Legado &amp; Empréstimos</div>
          </div>

          <div className="p-3.5 space-y-1">
            <div className="text-2xs font-bold text-ink-muted">Última Atualização</div>
            <div className="text-xs font-mono font-bold text-ink leading-snug tabular-nums">
              {formatDatePtBr(dbMeta?.syncedAt || dbMeta?.updatedAt)}
            </div>
            <div className="text-2xs text-ink-secondary">
              {hasRemoteSync ? 'Cache online salvo' : 'Dados embutidos'}
            </div>
          </div>
        </div>
      </Panel>

      <Panel as="section" accent="turf" className="p-3 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4 text-turf" />
              <h3 className="text-base font-display font-extrabold text-ink">
                Sincronização de Banco de Dados
              </h3>
            </div>
            <p className="text-xs text-ink-secondary leading-relaxed">
              Atualiza localmente o catálogo de Umas, Cartas de Suporte, títulos, skills e versão do servidor Global diretamente das fontes de dados configuradas. Seu inventário pessoal e parentes permanecem intactos no navegador.
            </p>
          </div>

          <Button
            variant="primary"
            size="lg"
            onClick={handleSyncRemote}
            disabled={isSyncing}
            className="shrink-0"
          >
            <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>{isSyncing ? 'Sincronizando Banco...' : 'Sincronizar Banco'}</span>
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <Panel variant="subpanel" className="p-3.5 flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-turf mt-0.5 shrink-0" />
            <div className="space-y-0.5 text-xs">
              <div className="font-bold text-ink">O que é atualizado na sincronização</div>
              <p className="text-2xs text-ink-secondary leading-relaxed">
                Novas Umas lançadas no Global, novas cartas de suporte, atributos por Limit Break, eventos/hints e versão atualizada do jogo.
              </p>
            </div>
          </Panel>

          <Panel variant="subpanel" className="p-3.5 flex items-start gap-2.5">
            <Clock className="w-4 h-4 text-sky mt-0.5 shrink-0" />
            <div className="space-y-0.5 text-xs">
              <div className="font-bold text-ink">Armazenamento seguro no navegador</div>
              <p className="text-2xs text-ink-secondary leading-relaxed">
                Caso alguma fonte remota esteja indisponível momentaneamente, o CarotLabs mantém automaticamente a base local em funcionamento.
              </p>
            </div>
          </Panel>
        </div>
      </Panel>

      <Panel as="section" accent="none" className="p-3 sm:p-5 space-y-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-turf" />
            <h3 className="text-base font-display font-extrabold text-ink">
              Sites &amp; Fontes de Metadados
            </h3>
          </div>
          <p className="text-xs text-ink-secondary">
            Bases de dados, simuladores e guias da comunidade utilizados como referência para estatísticas, eventos, linhagens e estratégias de cenário.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {METADATA_SOURCES.map((source) => (
            <Panel
              key={source.name}
              variant="subpanel"
              className="p-4 flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h4 className="text-sm font-display font-extrabold text-ink min-w-0">{source.name}</h4>
                  <span
                    className={`text-2xs font-bold px-2 py-0.5 rounded-chip max-w-full break-words ${source.badgeClass}`}
                  >
                    {source.tag}
                  </span>
                </div>
                <p className="text-xs text-ink-secondary leading-relaxed">{source.description}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-line">
                <a
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Acessar site ${source.name}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-pill bg-surface border border-line-strong border-b-[3px] text-xs font-bold text-ink hover:bg-canvas active:translate-y-[1px] active:border-b transition-transform"
                >
                  <span>Acessar site</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
                {source.secondaryUrl && (
                  <a
                    href={source.secondaryUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-pill bg-surface border border-line-strong border-b-[3px] text-xs font-bold text-ink-secondary hover:text-ink hover:bg-canvas active:translate-y-[1px] active:border-b transition-transform"
                  >
                    <span>{source.secondaryLabel}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </Panel>
          ))}
        </div>
      </Panel>

      <Panel as="section" accent="none" className="p-3 sm:p-5 space-y-4">
        <div className="space-y-1">
          <h3 className="text-base font-display font-extrabold text-ink">
            Como Usar Cada Aba do Assistente
          </h3>
          <p className="text-xs text-ink-secondary">
            Navegue rapidamente pelos módulos disponíveis no CarotLabs.
          </p>
        </div>

        <div className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-3">
          {APP_MODULES.map((mod) => {
            const Icon = mod.icon;
            return (
              <Panel
                key={mod.tabId}
                variant="subpanel"
                className="p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`w-8 h-8 rounded-control border flex items-center justify-center shrink-0 ${mod.accent}`}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <h4 className="text-sm font-display font-extrabold text-ink">{mod.title}</h4>
                  </div>
                  <p className="text-xs text-ink-secondary leading-relaxed">{mod.description}</p>
                </div>

                {typeof setActiveTab === 'function' && (
                  <Button
                    variant="tertiary"
                    size="xs"
                    aria-label={`Abrir aba ${mod.title}`}
                    onClick={() => setActiveTab(mod.tabId)}
                    className="self-start"
                  >
                    <span>Abrir aba</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Button>
                )}
              </Panel>
            );
          })}
        </div>
      </Panel>

      <Panel as="section" accent="gold" className="p-3.5 sm:p-5 space-y-2.5">
        <div className="flex items-center gap-2">
          <span className="w-7 h-7 rounded-control bg-gold-bg border border-gold-solid/50 flex items-center justify-center text-gold-text shrink-0">
            <ShieldAlert className="w-4 h-4" />
          </span>
          <h3 className="text-sm sm:text-base font-display font-extrabold text-ink">
            Disclaimer &amp; Direitos Autorais
          </h3>
        </div>
        <div className="text-xs text-ink-secondary leading-relaxed space-y-1.5">
          <p>
            <strong className="text-ink">Umamusume: Pretty Derby</strong>, todos os seus
            personagens, nomes, ilustrações, ícones, marcas registradas e demais conteúdos originais
            são propriedade exclusiva da <strong className="text-gold-text">Cygames, Inc.</strong>
          </p>
          <p>
            O <strong className="text-ink">CarotLabs</strong> é um{' '}
            <strong className="text-ink">projeto independente feito pela comunidade</strong>, sem
            fins lucrativos e sem qualquer vínculo oficial, afiliação, patrocínio ou endosso da
            Cygames. Todo o conteúdo de apoio e dados estruturados têm caráter exclusivamente
            informativo para jogadores.
          </p>
        </div>
      </Panel>
    </div>
  );
}
