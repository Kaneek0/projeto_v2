export const DECK_RATIO_ORDER = [
  'Speed',
  'Stamina',
  'Power',
  'Guts',
  'Wisdom',
  'Friend',
  'Group',
];

export function formatDeckRatio(ratios = {}, { separator = ' + ' } = {}) {
  const orderedKeys = [
    ...DECK_RATIO_ORDER.filter((k) => (Number(ratios?.[k]) || 0) > 0),
    ...Object.keys(ratios || {}).filter(
      (k) => !DECK_RATIO_ORDER.includes(k) && (Number(ratios?.[k]) || 0) > 0
    ),
  ];
  return orderedKeys
    .map((type) => `${ratios[type]} ${type === 'Wisdom' ? 'Wit' : type}`)
    .join(separator);
}

export const SCENARIO_DECK_RATIOS = {
  scenario_grandmasters: {
    shortMile: { Speed: 2, Power: 1, Wisdom: 2, Group: 1 },
    mediumLong: { Speed: 2, Stamina: 1, Wisdom: 2, Group: 1 },
  },
  scenario_grand_live: {
    shortMile: { Speed: 3, Wisdom: 2, Friend: 1 },
    mediumLong: { Speed: 2, Stamina: 1, Wisdom: 2, Friend: 1 },
  },
  scenario_mnt: {
    shortMile: { Speed: 3, Power: 1, Wisdom: 2 },
    mediumLong: { Speed: 2, Stamina: 2, Wisdom: 2 },
  },
  scenario_unity_cup: {
    shortMile: { Speed: 3, Wisdom: 2, Friend: 1 },
    mediumLong: { Speed: 2, Stamina: 1, Wisdom: 2, Friend: 1 },
  },
  scenario_ura: {
    shortMile: { Speed: 3, Power: 2, Wisdom: 1 },
    mediumLong: { Speed: 3, Stamina: 2, Wisdom: 1 },
  },
};

export const SCENARIO_RATIO_PRESETS = {
  scenario_grandmasters: [
    {
      id: 'gm_2spd_2wit_1pwr_1grp',
      label: '2 Spd · 2 Wit · 1 Pwr · 1 Grp',
      tag: 'Sprint / Mile / Med',
      ratio: { Speed: 2, Power: 1, Wisdom: 2, Group: 1 },
      rentalMode: 'link',
    },
    {
      id: 'gm_2spd_2wit_1guts_1grp',
      label: '2 Spd · 2 Wit · 1 Guts · 1 Grp',
      tag: 'Sprint / Mile',
      ratio: { Speed: 2, Guts: 1, Wisdom: 2, Group: 1 },
      rentalMode: 'link',
    },
    {
      id: 'gm_2spd_2wit_1sta_1grp',
      label: '2 Spd · 2 Wit · 1 Sta · 1 Grp',
      tag: 'Medium',
      ratio: { Speed: 2, Stamina: 1, Wisdom: 2, Group: 1 },
      rentalMode: 'link',
    },
    {
      id: 'gm_2spd_2guts_1wit_1grp',
      label: '2 Spd · 2 Guts · 1 Wit · 1 Grp',
      tag: 'Sprint / Mile',
      ratio: { Speed: 2, Guts: 2, Wisdom: 1, Group: 1 },
      rentalMode: 'link',
    },
    {
      id: 'gm_2spd_2sta_1wit_1grp',
      label: '2 Spd · 2 Sta · 1 Wit · 1 Grp',
      tag: 'Long',
      ratio: { Speed: 2, Stamina: 2, Wisdom: 1, Group: 1 },
      rentalMode: 'link',
    },
    {
      id: 'gm_2spd_2pwr_1wit_1grp',
      label: '2 Spd · 2 Pwr · 1 Wit · 1 Grp',
      tag: 'Mile / Medium',
      ratio: { Speed: 2, Power: 2, Wisdom: 1, Group: 1 },
      rentalMode: 'link',
    },
    {
      id: 'gm_3spd_2wit_1grp',
      label: '3 Spd · 2 Wit · 1 Grp',
      tag: 'Sprint / Mile',
      ratio: { Speed: 3, Wisdom: 2, Group: 1 },
      rentalMode: 'link',
    },
    {
      id: 'gm_3spd_1sta_1wit_1grp',
      label: '3 Spd · 1 Sta · 1 Wit · 1 Grp',
      tag: 'Med / Long',
      ratio: { Speed: 3, Stamina: 1, Wisdom: 1, Group: 1 },
      rentalMode: 'link',
    },
  ],
  scenario_grand_live: [
    {
      id: 'gl_3spd_2wit_1frd',
      label: '3 Spd · 2 Wit · 1 Frd',
      tag: 'Sprint / Mile',
      ratio: { Speed: 3, Wisdom: 2, Friend: 1 },
      rentalMode: 'link',
    },
    {
      id: 'gl_2spd_2wit_1pwr_1frd',
      label: '2 Spd · 2 Wit · 1 Pwr · 1 Frd',
      tag: 'Sprint / Mile',
      ratio: { Speed: 2, Power: 1, Wisdom: 2, Friend: 1 },
      rentalMode: 'link',
    },
    {
      id: 'gl_2spd_2wit_1guts_1frd',
      label: '2 Spd · 2 Wit · 1 Guts · 1 Frd',
      tag: 'Sprint / Mile Guts',
      ratio: { Speed: 2, Guts: 1, Wisdom: 2, Friend: 1 },
      rentalMode: 'link',
    },
    {
      id: 'gl_2spd_2wit_1sta_1frd',
      label: '2 Spd · 2 Wit · 1 Sta · 1 Frd',
      tag: 'Medium',
      ratio: { Speed: 2, Stamina: 1, Wisdom: 2, Friend: 1 },
      rentalMode: 'link',
    },
    {
      id: 'gl_2spd_2sta_1wit_1frd',
      label: '2 Spd · 2 Sta · 1 Wit · 1 Frd',
      tag: 'Long',
      ratio: { Speed: 2, Stamina: 2, Wisdom: 1, Friend: 1 },
      rentalMode: 'link',
    },
    {
      id: 'gl_3spd_1sta_1wit_1frd',
      label: '3 Spd · 1 Sta · 1 Wit · 1 Frd',
      tag: 'Med / Long',
      ratio: { Speed: 3, Stamina: 1, Wisdom: 1, Friend: 1 },
      rentalMode: 'link',
    },
  ],
  scenario_mnt: [
    {
      id: 'mnt_3spd_2wit_1pwr',
      label: '3 Spd · 2 Wit · 1 Pwr',
      tag: 'Sprint / Mile',
      ratio: { Speed: 3, Power: 1, Wisdom: 2 },
      rentalMode: 'best_stat',
    },
    {
      id: 'mnt_2spd_2wit_2guts',
      label: '2 Spd · 2 Wit · 2 Guts',
      tag: 'Sprint / Mile Guts',
      ratio: { Speed: 2, Guts: 2, Wisdom: 2 },
      rentalMode: 'best_stat',
    },
    {
      id: 'mnt_2spd_1wit_3guts',
      label: '2 Spd · 1 Wit · 3 Guts',
      tag: 'Sprint / Mile',
      ratio: { Speed: 2, Guts: 3, Wisdom: 1 },
      rentalMode: 'best_stat',
    },
    {
      id: 'mnt_3spd_1sta_2wit',
      label: '3 Spd · 1 Sta · 2 Wit',
      tag: 'Medium',
      ratio: { Speed: 3, Stamina: 1, Wisdom: 2 },
      rentalMode: 'best_stat',
    },
    {
      id: 'mnt_2spd_2sta_2wit',
      label: '2 Spd · 2 Sta · 2 Wit',
      tag: 'Long',
      ratio: { Speed: 2, Stamina: 2, Wisdom: 2 },
      rentalMode: 'best_stat',
    },
    {
      id: 'mnt_3spd_2sta_1wit',
      label: '3 Spd · 2 Sta · 1 Wit',
      tag: 'Long Seguro',
      ratio: { Speed: 3, Stamina: 2, Wisdom: 1 },
      rentalMode: 'best_stat',
    },
  ],
  scenario_unity_cup: [
    {
      id: 'uc_3spd_2wit_1frd',
      label: '3 Spd · 2 Wit · 1 Frd',
      tag: 'Sprint / Mile',
      ratio: { Speed: 3, Wisdom: 2, Friend: 1 },
      rentalMode: 'link',
    },
    {
      id: 'uc_2spd_2wit_1pwr_1frd',
      label: '2 Spd · 2 Wit · 1 Pwr · 1 Frd',
      tag: 'Mile / Med',
      ratio: { Speed: 2, Power: 1, Wisdom: 2, Friend: 1 },
      rentalMode: 'link',
    },
    {
      id: 'uc_2spd_2wit_1sta_1frd',
      label: '2 Spd · 2 Wit · 1 Sta · 1 Frd',
      tag: 'Medium',
      ratio: { Speed: 2, Stamina: 1, Wisdom: 2, Friend: 1 },
      rentalMode: 'link',
    },
    {
      id: 'uc_2spd_2sta_1wit_1frd',
      label: '2 Spd · 2 Sta · 1 Wit · 1 Frd',
      tag: 'Long',
      ratio: { Speed: 2, Stamina: 2, Wisdom: 1, Friend: 1 },
      rentalMode: 'link',
    },
    {
      id: 'uc_3spd_1sta_1wit_1frd',
      label: '3 Spd · 1 Sta · 1 Wit · 1 Frd',
      tag: 'Med / Long',
      ratio: { Speed: 3, Stamina: 1, Wisdom: 1, Friend: 1 },
      rentalMode: 'link',
    },
    {
      id: 'uc_3spd_2pwr_1frd',
      label: '3 Spd · 2 Pwr · 1 Frd',
      tag: 'Sprint / Mile Pwr',
      ratio: { Speed: 3, Power: 2, Friend: 1 },
      rentalMode: 'link',
    },
  ],
  scenario_ura: [
    {
      id: 'ura_3spd_2pwr_1wit',
      label: '3 Spd · 2 Pwr · 1 Wit',
      tag: 'Sprint / Mile',
      ratio: { Speed: 3, Power: 2, Wisdom: 1 },
      rentalMode: 'best_stat',
    },
    {
      id: 'ura_3spd_2wit_1pwr',
      label: '3 Spd · 2 Wit · 1 Pwr',
      tag: 'Sprint / Mile SP',
      ratio: { Speed: 3, Power: 1, Wisdom: 2 },
      rentalMode: 'best_stat',
    },
    {
      id: 'ura_2spd_2wit_2guts',
      label: '2 Spd · 2 Wit · 2 Guts',
      tag: 'Sprint / Mile',
      ratio: { Speed: 2, Guts: 2, Wisdom: 2 },
      rentalMode: 'best_stat',
    },
    {
      id: 'ura_3spd_1sta_2wit',
      label: '3 Spd · 1 Sta · 2 Wit',
      tag: 'Medium',
      ratio: { Speed: 3, Stamina: 1, Wisdom: 2 },
      rentalMode: 'best_stat',
    },
    {
      id: 'ura_3spd_2sta_1wit',
      label: '3 Spd · 2 Sta · 1 Wit',
      tag: 'Long',
      ratio: { Speed: 3, Stamina: 2, Wisdom: 1 },
      rentalMode: 'best_stat',
    },
    {
      id: 'ura_2spd_2sta_2wit',
      label: '2 Spd · 2 Sta · 2 Wit',
      tag: 'Long / Med',
      ratio: { Speed: 2, Stamina: 2, Wisdom: 2 },
      rentalMode: 'best_stat',
    },
  ],
};

export function getRatioPresetsForScenario(scenarioId) {
  return SCENARIO_RATIO_PRESETS[scenarioId] || SCENARIO_RATIO_PRESETS.scenario_grandmasters;
}
