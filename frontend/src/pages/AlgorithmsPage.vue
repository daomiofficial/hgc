<template>
  <q-page>
    <wrapper-card>
      <wrapper-header
        :title="$t('algorithms.title')"
        enable-back-button
        back-button-route-to="/system-map"
      >
        <template #info>
          <p class="q-mb-sm">
            {{ $t('algorithms.info1') }}
          </p>

          <p class="q-mb-none">
            {{ $t('algorithms.info2') }}
          </p>
        </template>
      </wrapper-header>

      <q-card-section>
        <q-select
          v-model="selectedId"
          outlined
          dense
          :label="$t('algorithms.selectLabel')"
          :options="algorithmOptions"
          option-label="label"
          option-value="value"
          emit-value
          map-options
          options-dense
        >
          <template #prepend>
            <q-icon name="mdi-family-tree" size="18px"/>
          </template>
        </q-select>
      </q-card-section>

      <q-separator/>

      <q-card-section v-if="selectedAlgorithm">
        <AlgorithmFlowMap :algorithm="selectedAlgorithm"/>
      </q-card-section>
    </wrapper-card>
  </q-page>
</template>

<script setup>
import {computed, ref} from 'vue'

import AlgorithmFlowMap from '@/components/algorithms/AlgorithmFlowMap.vue'
import WrapperCard from '@/components/wrapper/WrapperCard.vue'
import WrapperHeader from '@/components/wrapper/WrapperHeader.vue'
import {ALGORITHM_DEFINITIONS} from '@/algorithms/registry'

const selectedId = ref(ALGORITHM_DEFINITIONS[0]?.id ?? '')

const algorithmOptions = computed(
  () => ALGORITHM_DEFINITIONS.map(algorithm => ({
    label: algorithm.title,
    value: algorithm.id
  }))
)

const selectedAlgorithm = computed(
  () => ALGORITHM_DEFINITIONS.find(
    algorithm => algorithm.id === selectedId.value
  ) ?? null
)
</script>
