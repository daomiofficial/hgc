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
    lifetime: 6000,
    motion: 'float',
    color: '#21daeb',
    colorDark: '#0f8a9a',
    icon: 'mdi-star-four-points',
    size: '1.75rem',
    sparkles: 11,
    sparkleMode: 'spread',
    sparkleSpread: 14,
    label: (amount) => `+${amount} XP`
  },

  mastery: {
    lifetime: 6000,
    motion: 'float',
    color: '#ed4102',
    colorDark: '#822301',
    icon: 'mdi-dumbbell',
    size: '1.75rem',
    sparkles: 11,
    sparkleMode: 'spread',
    sparkleSpread: 14,
    label: (amount) => `+${amount} Mastery`
  },

  'skill-level': {
    lifetime: 4472,
    motion: 'rise',
    color: '#ffb01c',
    colorDark: '#8c610f',
    icon: null,
    size: '2.3rem',
    fx: true,
    sparkles: 7,
    sparkleSpread: 44,
    label: (amount, german) => `${german ? 'Stufe' : 'Level'} ${amount}`,
    subtitle: (german) => german ? 'Skill-Stufe' : 'Skill level'
  },

  'skill-mastered': {
    lifetime: 5852,
    motion: 'celebrate',
    color: '#ffb01c',
    colorDark: '#8c610f',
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
    lifetime: 6468,
    motion: 'celebrate',
    color: '#ffb01c',
    colorDark: '#8c610f',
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
