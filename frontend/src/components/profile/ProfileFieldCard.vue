<template>
  <q-card
    flat
    bordered
    class="profile-field"
  >
    <div class="profile-field__head">
      <q-select
        :model-value="field.type"
        :options="fieldTypeOptions"
        option-label="label"
        option-value="id"
        emit-value
        map-options
        dense
        outlined
        options-dense
        class="profile-field__select"
        :aria-label="$t('profilePage.fieldsAria')"
        @update:model-value="value => emit('update-type', value)"
      >
        <template #prepend>
          <q-icon :name="fieldMeta.icon" size="18px" />
        </template>

        <template #option="scope">
          <q-item v-bind="scope.itemProps">
            <q-item-section avatar>
              <q-icon :name="scope.opt.icon" size="20px" />
            </q-item-section>

            <q-item-section>
              <q-item-label>{{ scope.opt.label }}</q-item-label>
              <q-item-label caption>
                {{ scope.opt.description }}
              </q-item-label>
            </q-item-section>
          </q-item>
        </template>
      </q-select>

      <q-space/>

      <q-btn
        flat
        round
        dense
        color="grey-7"
        icon="mdi-trash-can-outline"
        class="toolbar-btn"
        :aria-label="$t('profilePage.removeFieldAria')"
        @click="emit('remove')"
      >
        <q-tooltip>{{ $t('profilePage.removeField') }}</q-tooltip>
      </q-btn>
    </div>

    <q-separator/>

    <div class="profile-field__body">
      <ProfileStatsView
        v-if="field.type === 'stats'"
        :stats="stats"
      />

      <ProfileAttributesView
        v-else-if="field.type === 'attributes'"
      />

      <ProfilePointsView
        v-else-if="field.type === 'points'"
        :points="field.points || []"
        :values="values"
        @update-points="points => emit('update-points', points)"
      />

      <ProfileSkilltreesView
        v-else-if="field.type === 'skilltrees'"
      />

      <ProfileAchievementsView
        v-else-if="field.type === 'achievements'"
        :stats="stats"
      />
    </div>
  </q-card>
</template>

<script setup>
import {computed} from 'vue'
import {useI18n} from 'vue-i18n'

import {
  PROFILE_FIELD_TYPES,
  resolveProfileFieldType
} from '@/data/profile/profileFieldTypes'

import ProfileStatsView from '@/components/profile/ProfileStatsView.vue'
import ProfileAttributesView from '@/components/profile/ProfileAttributesView.vue'
import ProfilePointsView from '@/components/profile/ProfilePointsView.vue'
import ProfileSkilltreesView from '@/components/profile/ProfileSkilltreesView.vue'
import ProfileAchievementsView from '@/components/profile/ProfileAchievementsView.vue'

const {t} = useI18n()

const fieldTypeOptions = computed(() => PROFILE_FIELD_TYPES.map(type => ({
  ...type,
  label: t(`profilePage.fields.${type.id}.label`),
  description: t(`profilePage.fields.${type.id}.description`)
})))

const props = defineProps({
  field: {
    type: Object,
    required: true
  },
  stats: {
    type: Object,
    required: true
  },
  // Abgeleitete Live-Werte (z. B. Charakterpunkte aus Skilltrees).
  values: {
    type: Object,
    default: null
  }
})

const emit = defineEmits(['update-type', 'update-points', 'remove'])

const fieldMeta = computed(
  () => resolveProfileFieldType(props.field.type)
)
</script>

<style scoped lang="scss">
.profile-field {
  border-radius: 14px;
  background:
    linear-gradient(
      160deg,
      color-mix(in srgb, var(--q-primary) 5%, transparent),
      transparent 55%
    );
}

.profile-field__head {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 48px;
  padding: 6px 8px 6px 10px;
}

.profile-field__select {
  width: min(100%, 240px);
}

.profile-field__select :deep(.q-field__control) {
  min-height: 34px;
  height: 34px;
  border-radius: 10px;
  /* Quasar setzt hier sonst Primary auf Icon/Text. */
  color: inherit;
  background: color-mix(in srgb, currentColor 5%, transparent);
  transition: background-color 0.16s ease;
}

.profile-field__select :deep(.q-field__marginal) {
  height: 34px;
}

/*
 * Weiche statt harter Quasar-Outline: im Ruhezustand fast unsichtbar,
 * Hover/Fokus bleiben neutral (kein Primary) und nur leicht sichtbar.
 */
.profile-field__select :deep(.q-field__control:before) {
  border: 1px solid transparent;
  transition: border-color 0.16s ease;
}

.profile-field__select :deep(.q-field__control:hover:before) {
  border-color: color-mix(in srgb, currentColor 16%, transparent);
}

.profile-field__select.q-field--highlighted :deep(.q-field__control:before) {
  border-color: color-mix(in srgb, currentColor 26%, transparent);
}

.profile-field__select.q-field--highlighted :deep(.q-field__control:after) {
  border-width: 1px;
  border-color: color-mix(in srgb, currentColor 32%, transparent);
}

/*
 * Der ausgewählte Text sitzt durch Quasars Standard-Padding (6px oben/unten
 * + 28px Zeilenhöhe) minimal zu tief, wenn das Feld bewusst nur 32px hoch
 * ist. Für die kompakte Umschaltung zentrieren wir den Inhalt exakt.
 */
.profile-field__select :deep(.q-field__native) {
  min-height: 30px;
  padding: 0;
  line-height: 1.2;
  align-items: center;
}

.profile-field__body {
  padding: 16px;
}
</style>
