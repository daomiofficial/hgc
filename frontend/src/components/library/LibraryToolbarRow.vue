<template>
  <!--
    Kompakte Library-Tool-Leiste: links Ordner-Status + Status-Aktionen
    (Sync/Offline), rechts primäre/sekundäre Aktionen. Eine Zeile auf
    Desktop, sauberer Umbruch auf Mobil (≤600 px). Ersetzt die gestapelten
    Status- und Aktionszeilen der Bibliotheksseiten.
  -->
  <div class="library-toolbar-row">
    <div
      v-if="$slots.status"
      class="library-toolbar-row__status"
    >
      <slot name="status" />
    </div>

    <div
      v-if="$slots['status-actions']"
      class="library-toolbar-row__status-actions"
    >
      <slot name="status-actions" />
    </div>

    <div
      v-if="$slots.actions"
      class="library-toolbar-row__actions"
    >
      <slot name="actions" />
    </div>
  </div>
</template>

<script setup>
// Reine Layout-Hülle; Inhalte kommen über die Slots `status`,
// `status-actions` und `actions`.
</script>

<style lang="scss">
/* Bewusst unscoped: Status- und Aktionsinhalte werden als Slot-Inhalte von
   den Seiten gerendert und tragen dieselben Klassennamen. */
.library-toolbar-row {
  display: flex;
  flex: 0 0 auto;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;

  min-width: 0;
  min-height: 44px;
  padding: 4px 16px;

  background: color-mix(in srgb, currentColor 3%, transparent);
}


.library-toolbar-row__status {
  flex: 1 1 80px;
  min-width: 0;
}

.library-toolbar-row__status-actions,
.library-toolbar-row__actions {
  display: flex;
  flex: 0 0 auto;
  flex-wrap: nowrap;
  align-items: center;
  gap: 8px;
}

.library-toolbar-row__actions {
  margin-left: auto;
}

.library-toolbar-status {
  display: flex;
  align-items: center;
  gap: 6px;

  min-width: 0;

  color: color-mix(in srgb, currentColor 62%, transparent);
  font-size: 12px;
  line-height: 1.2;
}

.library-toolbar-status__icon {
  flex: 0 0 auto;
  opacity: 0.8;
}

.library-toolbar-status__text {
  min-width: 0;
  overflow: hidden;

  white-space: nowrap;
  text-overflow: ellipsis;
}

/* Kompaktes Connect-/Reconnect-Banner direkt unter der Tool-Leiste. */
.library-toolbar-connect {
  flex: 0 0 auto;
  padding: 8px 16px 4px;
}

.library-toolbar-connect .connect-folder {
  padding: 6px 12px;
  border-radius: 8px;
}

.library-toolbar-connect .connect-folder .connect-folder__inner {
  flex-flow: row wrap;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.library-toolbar-connect .connect-folder .connect-folder__label {
  text-align: left;
  font-size: 12px;
}

.library-toolbar-connect .connect-folder .connect-folder__cta {
  flex: 0 0 auto;
  padding: 2px 10px;
  font-size: 11px;
}

@media (max-width: 599px) {
  .library-toolbar-row {
    gap: 4px 8px;
    padding: 4px 8px;
  }

  .library-toolbar-connect {
    padding: 8px 8px 4px;
  }
}
</style>
