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
