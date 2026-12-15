<template>
  <div class="profile-attributes">
    <div
      v-for="attribute in store.attributes"
      :key="attribute.id"
      class="profile-attributes__row"
    >
      <div class="profile-attributes__head">
        <span class="profile-attributes__name">
          {{ attribute.name }}
        </span>

        <span class="profile-attributes__value">
          {{ attribute.value }}
        </span>
      </div>

      <q-linear-progress
        :value="attribute.value / 100"
        :color="attribute.color"
        size="8px"
        rounded
        track-color="transparent"
        class="profile-attributes__bar"
      />
    </div>

    <div
      v-if="store.attributes.length === 0"
      class="profile-attributes__empty"
    >
      {{ $t('profilePage.noAttributes') }}
    </div>

    <div class="row justify-end">
      <q-btn
        class="toolbar-btn"
        flat
        dense
        no-caps
        icon="mdi-tune-variant"
        :label="$t('profilePage.editValues')"
        @click="openEditor"
      />
    </div>

    <!-- DIALOG: Werte bearbeiten -->
    <q-dialog v-model="showEditor">
      <q-card class="profile-attributes__dialog">
        <q-card-section class="row items-center">
          <div>
            <div class="text-h6">{{ $t('profilePage.values') }}</div>
            <div class="text-caption text-grey-7">
              {{ $t('profilePage.valuesHint') }}
            </div>
          </div>

          <q-space/>

          <q-btn
            class="toolbar-btn"
            flat
            round
            dense
            icon="close"
            :aria-label="$t('global.label.close')"
            @click="showEditor = false"
          />
        </q-card-section>

        <q-separator/>

        <q-card-section class="profile-attributes__editor q-gutter-md">
          <div
            v-for="(attribute, index) in draft"
            :key="attribute.id"
            class="profile-attributes__draft"
          >
            <div class="row items-center q-gutter-sm">
              <q-input
                v-model="attribute.name"
                dense
                outlined
                :label="$t('profilePage.name')"
                class="col"
              />

              <q-btn
                class="toolbar-btn"
                flat
                round
                dense
                color="negative"
                icon="mdi-trash-can-outline"
                :aria-label="$t('profilePage.removeValue')"
                @click="removeDraft(index)"
              />
            </div>

            <div class="row items-center q-gutter-sm q-mt-xs">
              <q-slider
                v-model="attribute.value"
                :min="0"
                :max="100"
                :step="1"
                :color="attribute.color"
                class="col"
                label
              />

              <span class="profile-attributes__draft-value">
                {{ attribute.value }}
              </span>
            </div>
          </div>

          <div
            v-if="draft.length === 0"
            class="text-caption text-grey-7"
          >
            {{ $t('profilePage.noValues') }}
          </div>

          <q-btn
            outline
            no-caps
            icon="add"
            :label="$t('profilePage.addValue')"
            class="full-width"
            @click="addDraft"
          />
        </q-card-section>

        <q-separator/>

        <q-card-actions align="right">
          <q-btn
            class="toolbar-btn"
            flat
            no-caps
            :label="$t('global.label.cancel')"
            @click="showEditor = false"
          />

          <q-btn
            class="toolbar-btn"
            unelevated
            color="primary"
            no-caps
            :label="$t('global.label.save')"
            @click="saveDraft"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </div>
</template>

<script setup>
import {ref} from 'vue'
import {useI18n} from 'vue-i18n'

import {useCharacterProfileStore} from '@/stores/profile/storeCharacterProfile'
import {PROFILE_ATTRIBUTE_COLORS} from '@/data/profile/profileFieldTypes'

const {t} = useI18n()
const store = useCharacterProfileStore()

const showEditor = ref(false)
const draft = ref([])

function openEditor() {
  draft.value = store.attributes.map(attribute => ({...attribute}))
  showEditor.value = true
}

function addDraft() {
  draft.value.push({
    id: crypto.randomUUID(),
    name: 'Neuer Wert',
    value: 25,
    color: PROFILE_ATTRIBUTE_COLORS[
      draft.value.length % PROFILE_ATTRIBUTE_COLORS.length
    ]
  })
}

function removeDraft(index) {
  draft.value.splice(index, 1)
}

function saveDraft() {
  store.setAttributes(draft.value)
  showEditor.value = false
}
</script>

<style scoped lang="scss">
.profile-attributes {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.profile-attributes__row {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.profile-attributes__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
}

.profile-attributes__name {
  font-size: 0.86rem;
  font-weight: 500;
}

.profile-attributes__value {
  font-size: 0.8rem;
  font-variant-numeric: tabular-nums;
  color: color-mix(in srgb, currentColor 62%, transparent);
}

.profile-attributes__bar {
  background: color-mix(in srgb, currentColor 12%, transparent);
}

.profile-attributes__empty {
  font-size: 0.8rem;
  color: color-mix(in srgb, currentColor 62%, transparent);
}

.profile-attributes__dialog {
  width: min(94vw, 520px);
  max-width: 520px;
}

.profile-attributes__editor {
  max-height: 58vh;
  overflow-y: auto;
}

.profile-attributes__draft {
  padding: 10px;
  border: 1px solid color-mix(in srgb, currentColor 12%, transparent);
  border-radius: 10px;
}

.profile-attributes__draft-value {
  min-width: 2.4em;
  text-align: right;
  font-variant-numeric: tabular-nums;
}
</style>
