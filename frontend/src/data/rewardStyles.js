/**
 * -------------------------------------------------------------------------
 * Reward-Styles (Single Source of Truth)
 *
 * ALLES, was eine Belohnungs-Animation ausmacht, steht hier: Farbe, Icon,
 * Größe, Bewegungsart, Lebensdauer, Texte. `useFloatingRewards` liest die
 * Daten und baut daraus ein Item; `FloatingRewardLayer` rendert nur noch.
 *
 * Eine Änderung hier gilt global. Ein neuer Typ = ein Eintrag in diesem
 * Objekt (plus ggf. eine neue `motion` in der Layer-CSS).
 *
 * motion:
 *   'float'     kleine aufsteigende Zahl (XP, Mastery)
 *   'rise'      Stufen-Aufstieg am Klickpunkt
 *   'celebrate' großes Ereignis mittig mit Blitz
 * -------------------------------------------------------------------------
 */

export const rewardStyles = {
  xp: {
    lifetime: 2200,
    motion: 'float',
    color: '#c9a0ff',
    colorDark: '#7c3aed',
    icon: 'mdi-star-four-points',
    size: '1.75rem',
    sparkles: 11,
    sparkleMode: 'spread',
    sparkleSpread: 14,
    label: (amount) => `+${amount} XP`
  },

  mastery: {
    lifetime: 2200,
    motion: 'float',
    color: '#ffca4a',
    colorDark: '#c79a12',
    icon: 'mdi-dumbbell',
    size: '1.75rem',
    sparkles: 11,
    sparkleMode: 'spread',
    sparkleSpread: 14,
    label: (amount) => `+${amount} Mastery`
  },

  'skill-level': {
    lifetime: 2600,
    motion: 'rise',
    color: '#4dd0e1',
    colorDark: '#1a9aab',
    icon: null,
    size: '2.3rem',
    fx: true,
    sparkles: 7,
    sparkleSpread: 44,
    label: (amount, german) => `${german ? 'Stufe' : 'Level'} ${amount}`,
    subtitle: (german) => german ? 'Skill-Stufe' : 'Skill level'
  },

  'skill-mastered': {
    lifetime: 3800,
    motion: 'celebrate',
    color: '#ffd54f',
    colorDark: '#c79a12',
    icon: null,
    size: '3.2rem',
    centered: true,
    fx: true,
    flash: true,
    uppercase: true,
    sparkles: 9,
    sparkleSpread: 62,
    label: (amount, german) => german ? 'Gemeistert' : 'Mastered',
    subtitle: (german) => german ? 'Skill auf Stufe 5' : 'Skill at level 5'
  },

  'profile-level': {
    lifetime: 4200,
    motion: 'celebrate',
    color: '#ff7ad9',
    colorDark: '#c53f9e',
    icon: null,
    size: '3.4rem',
    centered: true,
    fx: true,
    flash: true,
    sparkles: 8,
    sparkleSpread: 58,
    label: (amount) => `Level ${amount}`,
    subtitle: () => 'Level Up!'
  }
}

export const rewardTypes = Object.keys(rewardStyles)
