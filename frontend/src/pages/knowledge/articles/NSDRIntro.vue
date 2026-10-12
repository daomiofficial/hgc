<template>
  <wrapper-card class="text-center">
    <wrapper-info-text v-if="getGlobalLanguage() === 'de'">{{ $t('label.language.de.notavailable') }}</wrapper-info-text>

    <wrapper-header
      :title="$t('knowledge.nsdr.simple')"
      enable-back-button
      back-button-route-to="/knowledge"
    />

    <wrapper-header-image
      class="q-pa-md"
      src="/knowledge/articles/nsdr-intro/NSDR.jpg"
      :alt-text="$t('global.error.imageNotFound')"
      :height-in-pixels="250"
    />

    <wrapper-text-block>
      <!-- region MAIN TEXT -->
      NSDR, also known as "non sleep deep rest", is a powerful and <br>
      easy way, to recover mental and physical energy.

      <WrapperInlineHeader label="Hardness" />
      Easy

      <WrapperInlineHeader label="Practice" />
      1. <u>Lie down on your back</u>, on a yoga-, foam mat or mattress.
      <ButtonInfoDialog>
        <ul>
          <li>You can cover yourself with a thin blanket, to keep warm.</li>
          <li>Aim for enough comfort, to rest well, but not enough comfort, to fall asleep.</li>
        </ul>
      </ButtonInfoDialog>
      <br>
      2. <u>Now close your eyes and simply rest</u> for about 20-30 minutes, without getting distracted.
      <ButtonInfoDialog>
        <ul>
          <li>You can set a timer, for example between 10 and 30 minutes.</li>
          <li>It takes between 10-45 minutes for exhaustion to be recovered to the maximum the NDSR
            can provide possible. You will feel, that no more recovery is coming at some point. (Most rested state)</li>
          <li>We recommend <router-link to="/knowledge/breathwork">nose breathing</router-link> calmly for a better rest.</li>
        </ul>
      </ButtonInfoDialog>

      <WrapperInlineHeader label="Effect" />
      Most likely, when done properly, you will feel mentally and physically rested, after the practice.
      <br>
      NSDR is the perfect technique, to get ready for a productive and mentally focused work phase.
      <br>
      <br>
      <WrapperInfoText>
        If unclear, research online and find further explanations about NSDR.
      </WrapperInfoText>
      <!-- endregion -->
    </wrapper-text-block>
    <br>
  </wrapper-card>
</template>

<script setup>
import { getGlobalLanguage } from '@/utils/browserUtils'
import WrapperCard from '@/components/wrapper/WrapperCard.vue'
import WrapperInfoText from '@/components/wrapper/WrapperInfoText.vue'
import WrapperHeader from '@/components/wrapper/WrapperHeader.vue'
import WrapperHeaderImage from '@/components/wrapper/WrapperHeaderImage.vue'
import WrapperTextBlock from '@/components/wrapper/WrapperTextBlock.vue'
import ButtonInfoDialog from '@/components/button/ButtonInfoDialog.vue'
import WrapperInlineHeader from '@/components/wrapper/WrapperInlineHeader.vue'
</script>
