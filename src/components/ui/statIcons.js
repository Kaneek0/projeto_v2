import speedIcon from '../../assets/images/stats/speed.png';
import staminaIcon from '../../assets/images/stats/stamina.png';
import powerIcon from '../../assets/images/stats/power.png';
import gutsIcon from '../../assets/images/stats/guts.png';
import witIcon from '../../assets/images/stats/wit.png';
import friendIcon from '../../assets/images/stats/friend.png';
import groupIcon from '../../assets/images/stats/group.png';

export const GAME_STAT_ICONS = {
  speed: { src: speedIcon, label: 'Speed' },
  stamina: { src: staminaIcon, label: 'Stamina' },
  power: { src: powerIcon, label: 'Power' },
  guts: { src: gutsIcon, label: 'Guts' },
  wit: { src: witIcon, label: 'Wit' },
  wisdom: { src: witIcon, label: 'Wisdom' },
  friend: { src: friendIcon, label: 'Friend' },
  pal: { src: friendIcon, label: 'Friend' },
  group: { src: groupIcon, label: 'Group' },
};

export function resolveGameStatIcon(type) {
  const key = String(type || '').trim().toLowerCase();
  return GAME_STAT_ICONS[key] || GAME_STAT_ICONS.speed;
}
