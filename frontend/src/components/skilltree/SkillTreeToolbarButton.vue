<template>
  <!--
    Skilltree-Toolbar-Button: baut auf `BtnWrapper` auf und liefert nur
    das Toolbar-Design (Varianten, Tone-Tints, Gradient, Dark-Werte).
  -->
  <BtnWrapper
    design="skilltree"
    class="skilltree-toolbar-button"
    :class="[
      `skilltree-toolbar-button--${variant}`,
      {'skilltree-toolbar-button--gradient': Boolean(gradient)}
    ]"
    :icon="icon"
    :size="size"
    :icon-size="iconSize"
    :radius="radius"
    :background="background || toneStyle.background"
    :foreground="foreground || toneStyle.color"
    :border-color="borderColor || toneStyle.borderColor"
    :shadow="variant === 'active' ? 'inset 0 0 0 1px var(--q-primary)' : ''"
    :style="gradient ? {
      backgroundImage: gradient,
      backgroundColor: 'transparent'
    } : null"
    bordered
  >
    <slot />
  </BtnWrapper>
</template>

<script setup>
import {computed} from 'vue'

import BtnWrapper from '@/components/button/BtnWrapper.vue'

/**
 * Einheitlicher Toolbar-Button für den Skilltree:
 * quadratisch, eigenes Toolbar-Design.
 *
 * `tone` liefert Section-Tints (Mastery = Rarity, XP = Blau).
 * `gradient` nimmt einen fertigen CSS-Verlauf (z. B. Tiger).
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

  // Icon-/Schriftgröße; leer = 14 px.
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

  // CSS-Verlauf; ersetzt den Hintergrund.
  gradient: {
    type: String,
    default: ''
  }
})

const toneStyle = computed(() => {
  if (props.tone === 'mastery') {
    const color = 'var(--skill-stat-mastery-color, var(--skill-detail-rarity-color, #7c3aed))'

    return {
      background: `color-mix(in srgb, ${color} 12%, transparent)`,
      color,
      borderColor: `color-mix(in srgb, ${color} 45%, transparent)`
    }
  }

  if (props.tone === 'xp') {
    return {
      background: 'rgba(56, 189, 248, 0.12)',
      color: '#38bdf8',
      borderColor: 'rgba(56, 189, 248, 0.45)'
    }
  }

  return {
    background: '',
    color: '',
    borderColor: ''
  }
})
</script>

<!-- Bewusst unscoped: Die Klassen sitzen am BtnWrapper-Root (fremder Scope),
     das Toolbar-Design ist aber ausschließlich Sache dieses Bausteins. -->
<style lang="scss">
.skilltree-toolbar-button {
  --btn-bg: #f5f5f5;
  --btn-fg: #222;
  --btn-border: #e0e0e0;
  --btn-hover-bg: #ececec;

  padding: 0 !important;

  font-size: 14px;
}

.skilltree-toolbar-button--active {
  --btn-bg: color-mix(in srgb, var(--q-primary) 12%, #f5f5f5);
  --btn-fg: var(--q-primary);
  --btn-border: var(--q-primary);
  --btn-hover-bg: color-mix(in srgb, var(--q-primary) 18%, #f5f5f5);
}

.skilltree-toolbar-button--secondary {
  --btn-bg: var(--q-secondary);
  --btn-fg: #fff;
  --btn-border: var(
    --skill-tree-toolbar-secondary-border,
    color-mix(in srgb, var(--q-secondary) 78%, black)
  );
  --btn-hover-bg: var(
    --skill-tree-toolbar-secondary-hover,
    color-mix(in srgb, var(--q-secondary) 82%, white)
  );
}

.skilltree-toolbar-button--accent {
  --btn-bg: var(--q-primary);
  --btn-fg: #fff;
  --btn-border: var(
    --skill-tree-toolbar-accent-border,
    color-mix(in srgb, var(--q-primary) 78%, black)
  );
  --btn-hover-bg: var(
    --skill-tree-toolbar-accent-hover,
    color-mix(in srgb, var(--q-primary) 82%, black)
  );
}

.skilltree-toolbar-button--ghost {
  --btn-bg: transparent;
  --btn-border: transparent;
}

// Verlauf: Hover nur aufhellen, nicht den Verlauf überschreiben.
.skilltree-toolbar-button--gradient:hover {
  background-color: transparent !important;

  filter: brightness(1.1);
}

body.body--dark .skilltree-toolbar-button {
  --btn-bg: #2a2a2a;
  --btn-fg: #f0f0f0;
  --btn-border: #3f3f3f;
  --btn-hover-bg: #333;
}

body.body--dark .skilltree-toolbar-button--active {
  --btn-bg: color-mix(in srgb, var(--q-primary) 18%, #2a2a2a);
  --btn-fg: var(--q-primary);
  --btn-border: var(--q-primary);
  --btn-hover-bg: color-mix(in srgb, var(--q-primary) 24%, #2a2a2a);
}

body.body--dark .skilltree-toolbar-button--secondary {
  --btn-bg: var(--q-secondary);
  --btn-fg: #fff;
  --btn-border: var(
    --skill-tree-toolbar-secondary-border,
    color-mix(in srgb, var(--q-secondary) 78%, black)
  );
  --btn-hover-bg: var(
    --skill-tree-toolbar-secondary-hover,
    color-mix(in srgb, var(--q-secondary) 82%, white)
  );
}

body.body--dark .skilltree-toolbar-button--accent {
  --btn-bg: var(--q-primary);
  --btn-fg: #fff;
  --btn-border: var(
    --skill-tree-toolbar-accent-border,
    color-mix(in srgb, var(--q-primary) 78%, black)
  );
  --btn-hover-bg: var(
    --skill-tree-toolbar-accent-hover,
    color-mix(in srgb, var(--q-primary) 82%, black)
  );
}

body.body--dark .skilltree-toolbar-button--ghost {
  --btn-bg: transparent;
  --btn-border: transparent;
}
</style>
