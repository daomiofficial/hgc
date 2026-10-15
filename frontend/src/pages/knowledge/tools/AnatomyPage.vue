<template>
  <wrapper-card class="text-center">
    <wrapper-info-text v-if="getGlobalLanguage() === 'de'">{{
        $t('label.language.de.notavailable')
      }}
    </wrapper-info-text>

    <wrapper-header
      :title="$t('knowledge.anatomy.title')"
      enable-back-button
      back-button-route-to="/knowledge"
    />

    <!-- SELECT: SUB MODEL -->
    <div class="q-px-md q-pt-md">
      <div
        class="text-left text-grey text-caption"
      >
        (hier fehlen noch ein paar Modelle, siehe unten link: sub-models)
      </div>

      <q-select
        v-model="selectedModel"
        :options="modelOptions"
        label="Anatomiemodell auswählen"
        outlined
        emit-value
        map-options
        dense
      />
    </div>

    <!-- ANATOMY VIEWER -->
    <div class="anatomy-viewer q-pa-md">
      <iframe
        :src="iframeUrl"
        title="Interaktiver 3D-Anatomie-Viewer"
        allowfullscreen
        loading="lazy"
      />
    </div>

    <!-- ATTRIBUTION & LINKS -->
    <wrapper-text-block class="q-pb-md">
      Based on the free open source model (FOSS GLP 3.0 licence) by the departments of anatomy of
      Leiden University Medical Center in collaboration with many other universities:
      <br>
      <a
        href="https://anatomytool.org/open3dmodel"
        target="_blank"
        rel="noopener noreferrer"
      >Website</a>
      <br>
      <a
        href="https://anatomytool.org/open3dmodel-learn"
        target="_blank"
        rel="noopener noreferrer"
      >Sub-Models</a>
      <!-- sub-models: -->
      <!-- https://anatomytool.org/open3dmodel-contact -->
      <!-- https://anatomytool.org/open3dmodel-about -->
      <!-- https://caskanatomy.info/open3dviewertutorials/ -->
      <!-- Models (add missing): -->
      <!-- https://caskanatomy.info/open3dviewer/?model=overview-skeleton -->
      <!-- https://caskanatomy.info/open3dviewer/?model=overview-demo -->
      <!-- https://caskanatomy.info/open3dviewer/?model=muscles-thorax-abdomen -->
    </wrapper-text-block>
  </wrapper-card>
</template>

<script setup>
import {computed, ref} from "vue";
import {getGlobalLanguage} from '@/utils/browserUtils'
import WrapperInfoText from "@/components/wrapper/WrapperInfoText.vue";
import WrapperCard from "@/components/wrapper/WrapperCard.vue";
import WrapperHeader from "@/components/wrapper/WrapperHeader.vue";
import WrapperTextBlock from "@/components/wrapper/WrapperTextBlock.vue";

const selectedModel = ref('muscles-thorax-abdomen')

const modelOptions = [
  {
    label: 'Muskeln & Bänder - Rücken & Front (Thorax und Abdomen)',
    value: 'muscles-thorax-abdomen',
  },
  {
    label: 'Muskeln & Bänder - Oberkörper',
    value: 'upper-limb',
  },
  {
      label: 'Muskeln & Bänder - Unterkörper (Bein)',
    value: 'lower-limb',
  },
  {
    label: 'Muskeln & Bänder - Arm',
    value: 'upper-limb-arm-muscles',
  },
  {
    label: 'Muskeln & Bänder - Hüfte',
    value: 'zone-hip',
  },
  {
    label: 'Muskeln & Bänder - Fuß',
    value: 'zone-ankle',
  },
  {
    label: 'Muskel-Verbindungen - Muskelansätze & -ursprünge',
    value: 'insertions-and-origins',
  },
  {
    label: 'Skelett & Nerven - Spinalkanal',
    value: 'spinal-cord',
  },
  {
    label: 'Skelett & Nerven - Schulter & Arm',
    value: 'brachial-plexus-and-branches',
  },
  {
    label: 'Skelett – Übersicht',
    value: 'overview-skeleton',
  },
  {
    label: 'Skelett – Kopf',
    value: 'overview-skull',
  }
]

const iframeUrl = computed(() => {
  return `https://caskanatomy.info/open3dviewer/?model=${selectedModel.value}`
})
</script>

<style scoped>
.anatomy-viewer {
  width: 100%;
  height: 90vh;
  min-height: 400px;
}

iframe {
  width: 100%;
  height: 100%;
  border: 0;
  border-radius: 12px;
}
</style>
