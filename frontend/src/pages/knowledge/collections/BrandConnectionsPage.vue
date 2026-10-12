<template>
  <wrapper-card class="text-center">
    <wrapper-info-text v-if="getGlobalLanguage() === 'de'">{{
        $t('label.language.de.notavailable')
      }}
    </wrapper-info-text>

    <wrapper-header
      :title="$t('knowledge.brandconnections.title')"
      enable-back-button
      back-button-route-to="/knowledge"
    />

    <wrapper-text-block>
      <WrapperInlineHeader label="Nestle"/>
      gilt zu vermeiden wegen dem aktiven Diebstahl von Wasser in armen Ländern und der daraus folgenden
      Zerstörung von Lebensräumen und indirektem Mord an tausenden Menschen
      <q-img
        class="q-ma-md"
        style="width: 700px"
        src="/knowledge/collections/brand-connections/nestle-brands.jpg"
      />

      <WrapperInlineHeader label="Müller"/>
      gilt zu vermeiden wegen der aktiven Beteiligung an rechtsextremer Politik, Antisemitismus-Aussagen und der Nutzung von
      wirtschaftlicher Machtposition zur Veränderung der Wirtschaftspolitik
      <q-img
        class="q-ma-md"
        style="width: 700px"
        src="/knowledge/collections/brand-connections/mueller-brands.jpg"
      />
    </wrapper-text-block>
  </wrapper-card>
</template>

<script setup>
import { getGlobalLanguage } from '@/utils/browserUtils'
import WrapperCard from '@/components/wrapper/WrapperCard.vue'
import WrapperInfoText from '@/components/wrapper/WrapperInfoText.vue'
import WrapperHeader from '@/components/wrapper/WrapperHeader.vue'
import WrapperTextBlock from "@/components/wrapper/WrapperTextBlock.vue";
import WrapperInlineHeader from "@/components/wrapper/WrapperInlineHeader.vue";
</script>
