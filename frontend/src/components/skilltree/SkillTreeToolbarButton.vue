<template>
  <q-btn
    class="skilltree-toolbar-button"
    :class="[
      `skilltree-toolbar-button--${variant}`,
      {'skilltree-toolbar-button--gradient': Boolean(gradient)}
    ]"
    :style="buttonStyle"
    :icon="icon"
    dense
    unelevated
    no-caps
    padding="none"
  >
    <slot />
  </q-btn>
</template>

<script setup>
import {computed} from 'vue'

/**
 * Einheitlicher Toolbar-Button für den Skilltree:
 * quadratisch, eigener Hintergrund, Rand und Radius.
 *
 * Farben sind über Props überschreibbar; `tone` liefert fertige
 * Section-Tints (Mastery = Rarity, XP = Blau). `gradient` nimmt einen
 * fertigen CSS-Verlauf (z. B. `TOOLBAR_BUTTON_GRADIENTS.tiger`).
 */
const props = defineProps({
  icon: {
    type: String,
    default: ''
  },

  // Quadratische Kantenlänge in px.
  size: {
    type: [Number, String],
    default: 36
  },

  // Icon-/Schriftgröße; leer = 14 px aus dem Stylesheet.
  iconSize: {
    type: String,
    default: ''
  },

  radius: {
    type: [Number, String],
    default: 8
  },

  // default | active | secondary | accent | ghost
  variant: {
    type: String,
    default: 'default'
  },

  // Neutral lassen oder Section-Tint setzen.
  tone: {
    type: String,
    default: 'neutral',
    validator: value => ['neutral', 'mastery', 'xp'].includes(value)
  },

  background: {
    type: String,
    default: ''
  },

  foreground: {
    type: String,
    default: ''
  },

  borderColor: {
    type: String,
    default: ''
  },

  // CSS-Verlauf; ersetzt den Hintergrund (transparent bleibt transparent).
  gradient: {
    type: String,
    default: ''
  }
})

const toneStyle = computed(() => {
  if (props.tone === 'mastery') {
    return {
      background: 'color-mix(in srgb, var(--skill-detail-rarity-color, #7c3aed) 12%, transparent)',
      color: 'var(--skill-detail-rarity-color, #7c3aed)',
      borderColor: 'color-mix(in srgb, var(--skill-detail-rarity-color, #7c3aed) 45%, transparent)'
    }
  }

  if (props.tone === 'xp') {
    return {
      background: 'rgba(56, 189, 248, 0.12)',
      color: '#38bdf8',
      borderColor: 'rgba(56, 189, 248, 0.45)'
    }
  }

  return {}
})

const buttonStyle = computed(() => {
  const box = String(props.size).includes('px')
    ? String(props.size)
    : `${props.size}px`
  const corner = String(props.radius).includes('px')
    ? String(props.radius)
    : `${props.radius}px`

  return {
    width: box,
    height: box,
    minWidth: box,
    minHeight: box,
    borderRadius: corner,
    ...toneStyle.value,
    ...(props.iconSize ? {fontSize: props.iconSize} : {}),
    ...(props.background ? {background: props.background} : {}),
    ...(props.foreground ? {color: props.foreground} : {}),
    ...(props.borderColor ? {borderColor: props.borderColor} : {}),
    ...(props.gradient
      ? {backgroundImage: props.gradient, backgroundColor: 'transparent'}
      : {})
  }
})
</script>

<style scoped lang="scss">
.skilltree-toolbar-button {
  padding: 0 !important;

  background: #f5f5f5;
  color: #222;

  border: 1px solid #e0e0e0;
  border-radius: 8px;

  font-size: 14px;

  transition:
    background-color 0.15s ease,
    border-color 0.15s ease,
    color 0.15s ease,
    filter 0.15s ease;

  &:hover {
    background: #ececec;
  }

  // Aktiv: Primärfarbe als Rand/Text plus leichte Inset-Tönung.
  &--active {
    background: color-mix(in srgb, var(--q-primary) 12%, #f5f5f5);

    border-color: var(--q-primary);
    color: var(--q-primary);

    box-shadow: inset 0 0 0 1px var(--q-primary);

    &:hover {
      background: color-mix(in srgb, var(--q-primary) 18%, #f5f5f5);
    }
  }

  &--secondary {
    background: var(--q-secondary);
    color: #fff;

    border-color: var(
      --skill-tree-toolbar-secondary-border,
      color-mix(in srgb, var(--q-secondary) 78%, black)
    );

    &:hover {
      background: var(
        --skill-tree-toolbar-secondary-hover,
        color-mix(in srgb, var(--q-secondary) 82%, white)
      );
    }
  }

  &--accent {
    background: var(--q-primary);
    color: #fff;

    border-color: var(
      --skill-tree-toolbar-accent-border,
      color-mix(in srgb, var(--q-primary) 78%, black)
    );

    &:hover {
      background: var(
        --skill-tree-toolbar-accent-hover,
        color-mix(in srgb, var(--q-primary) 82%, black)
      );
    }
  }

  &--ghost {
    background: transparent;

    border-color: transparent;
  }

  // Verlauf: Hover nur aufhellen, nicht den Verlauf überschreiben.
  &--gradient:hover {
    background-color: transparent;

    filter: brightness(1.1);
  }
}

body.body--dark .skilltree-toolbar-button {
  background: #2a2a2a;
  color: #f0f0f0;

  border-color: #3f3f3f;

  &:hover {
    background: #333;
  }

  &--active {
    background: color-mix(in srgb, var(--q-primary) 18%, #2a2a2a);

    border-color: var(--q-primary);
    color: var(--q-primary);

    &:hover {
      background: color-mix(in srgb, var(--q-primary) 24%, #2a2a2a);
    }
  }

  &--secondary {
    background: var(--q-secondary);
    color: #fff;

    border-color: var(
      --skill-tree-toolbar-secondary-border,
      color-mix(in srgb, var(--q-secondary) 78%, black)
    );

    &:hover {
      background: var(
        --skill-tree-toolbar-secondary-hover,
        color-mix(in srgb, var(--q-secondary) 82%, white)
      );
    }
  }

  &--accent {
    background: var(--q-primary);
    color: #fff;

    border-color: var(
      --skill-tree-toolbar-accent-border,
      color-mix(in srgb, var(--q-primary) 78%, black)
    );

    &:hover {
      background: var(
        --skill-tree-toolbar-accent-hover,
        color-mix(in srgb, var(--q-primary) 82%, black)
      );
    }
  }

  &--ghost {
    background: transparent;
    border-color: transparent;
  }
}
</style>
