<template>
  <q-card
    flat
    bordered
    class="profile-field"
  >
    <div class="profile-field__head">
      <q-select
        :model-value="field.type"
        :options="PROFILE_FIELD_TYPES"
        option-label="label"
        option-value="id"
        emit-value
        map-options
        dense
        outlined
        options-dense
        class="profile-field__select"
        aria-label="Anzeigefeld auswählen"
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
        aria-label="Anzeigefeld entfernen"
        @click="emit('remove')"
      >
        <q-tooltip>Feld entfernen</q-tooltip>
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

import {
  PROFILE_FIELD_TYPES,
  resolveProfileFieldType
} from '@/data/profile/profileFieldTypes'

import ProfileStatsView from '@/components/profile/ProfileStatsView.vue'
import ProfileAttributesView from '@/components/profile/ProfileAttributesView.vue'
import ProfileSkilltreesView from '@/components/profile/ProfileSkilltreesView.vue'
import ProfileAchievementsView from '@/components/profile/ProfileAchievementsView.vue'

const props = defineProps({
  field: {
    type: Object,
    required: true
  },
  stats: {
    type: Object,
    required: true
  }
})

const emit = defineEmits(['update-type', 'remove'])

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
  min-height: 32px;
  height: 32px;
}

.profile-field__select :deep(.q-field__marginal) {
  height: 32px;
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
