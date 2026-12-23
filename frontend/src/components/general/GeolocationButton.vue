<!--
  GEOLOCATION-BUTTON

  Reusable „Standort ermitteln/aktualisieren“-Button auf Basis der
  Browser-Geolocation-API. Fragt nur auf ausdrücklichen Klick ab, sendet
  nichts an einen Server und liefert `{latitude, longitude}` per v-model.
  Die Koordinaten bleiben beim Aufrufer (lokal, z. B. hgc-config).
-->
<template>
  <div class="geolocation-button">
    <div class="geolocation-button__row">
      <BtnWrapper
        icon="mdi-crosshairs-gps"
        icon-size="16px"
        :label="buttonLabel"
        :size="28"
        :loading="loading"
        :disable="loading"
        :aria-label="buttonLabel"
        @click="requestLocation"
      />

      <MiniInfoIcon
        :text="$t('geolocation.localOnlyHint')"
        size="14px"
      />

      <span class="geolocation-button__note">
        {{ $t('geolocation.localOnlyShort') }}
      </span>
    </div>

    <div
      v-if="errorText"
      class="geolocation-button__error"
      role="alert"
    >
      {{ errorText }}
    </div>
  </div>
</template>

<script setup>
import {computed, ref} from 'vue'
import {useI18n} from 'vue-i18n'

import BtnWrapper from '@/components/button/BtnWrapper.vue'
import MiniInfoIcon from '@/components/general/MiniInfoIcon.vue'

const props = defineProps({
  modelValue: {
    type: Object,
    default: null
  },

  requestLabel: {
    type: String,
    default: ''
  },

  refreshLabel: {
    type: String,
    default: ''
  }
})

const emit = defineEmits(['update:modelValue'])

const {t} = useI18n()
const loading = ref(false)
const errorKey = ref('')

const buttonLabel = computed(() => (
  props.modelValue
    ? (props.refreshLabel || t('geolocation.refresh'))
    : (props.requestLabel || t('geolocation.request'))
))

const errorText = computed(() => (
  errorKey.value ? t(`geolocation.${errorKey.value}`) : ''
))

function errorKeyForCode(code) {
  if (code === 1) {
    return 'denied'
  }

  if (code === 2) {
    return 'unavailable'
  }

  if (code === 3) {
    return 'timeout'
  }

  return 'error'
}

function requestLocation() {
  if (loading.value) {
    return
  }

  if (
    typeof navigator === 'undefined' ||
    !navigator.geolocation?.getCurrentPosition
  ) {
    errorKey.value = 'unsupported'
    return
  }

  loading.value = true
  errorKey.value = ''

  navigator.geolocation.getCurrentPosition(
    position => {
      loading.value = false

      const latitude = Number(position.coords?.latitude)
      const longitude = Number(position.coords?.longitude)

      if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
        errorKey.value = 'error'
        return
      }

      emit('update:modelValue', {latitude, longitude})
    },
    error => {
      loading.value = false
      errorKey.value = errorKeyForCode(Number(error?.code))
    },
    {
      enableHighAccuracy: false,
      timeout: 10000,
      maximumAge: 5 * 60 * 1000
    }
  )
}
</script>

<style scoped>
.geolocation-button {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.geolocation-button__row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px;
  min-width: 0;
}

.geolocation-button__note {
  font-size: 0.6rem;
  line-height: 1.2;
  opacity: 0.55;
}

.geolocation-button__error {
  font-size: 0.62rem;
  line-height: 1.25;
  color: var(--q-negative);
}
</style>
