/**
 * -------------------------------------------------------------------------
 * Music Cover Aspects
 *
 * Beschreibung:
 * Auswahl für das Cover-Format auf der Music-Page. Die Werte landen als
 * UI-Präferenz in `hgc-config` (gerätespezifisch, kein Sync).
 * -------------------------------------------------------------------------
 */

export const DEFAULT_MUSIC_COVER_ASPECT = '1:1'

export const musicCoverAspects = [
  {
    value: '1:1',
    label: '1:1',
    icon: 'mdi-crop-square'
  },
  {
    value: 'auto',
    label: 'Auto',
    icon: 'mdi-crop-free'
  },
  {
    value: '16:9',
    label: '16:9',
    icon: 'mdi-crop-landscape'
  },
  {
    value: '4:3',
    label: '4:3',
    icon: 'mdi-crop-landscape'
  },
  {
    value: '3:2',
    label: '3:2',
    icon: 'mdi-crop-landscape'
  },
  {
    value: '9:16',
    label: '9:16',
    icon: 'mdi-crop-portrait'
  }
]

export const musicCoverAspectValues = musicCoverAspects.map(
  option => option.value
)
