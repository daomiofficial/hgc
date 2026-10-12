<template>
  <wrapper-card class="text-center">
    <wrapper-info-text v-if="getGlobalLanguage() === 'de'">{{
        $t('label.language.de.notavailable')
      }}
    </wrapper-info-text>

    <wrapper-header
      :title="$t('knowledge.yoga.title')"
      enable-back-button
      back-button-route-to="/knowledge"
    />

    <wrapper-header-image
      class="q-pa-md"
      src="/knowledge/articles/yoga-intro/Yoga.jpg"
      :alt-text="$t('global.error.imageNotFound')"
      :height-in-pixels="250"
    />

    <wrapper-text-block>
      <!-- region MAIN TEXT -->
      Yoga is a multiple thousand year old ancient practice, for bodily and mental fitness, self
      awareness and spiritual awakening. Yoga entails many different practices and is therefore an
      overarching general term for physical practices, based on it's roots in Sanskrit, which have
      been expanded by practitioners ever since.

      <WrapperInlineHeader label="Practices"/>
      - <u>Physical yoga practice</u> like Yin, Vinyasa, Hatha, Ashtanga, Kundalini and other yoga
      styles.
      <ButtonInfoDialog>
        <ul>
          <li>Hatha and Yin yoga, are considered easy yoga styles for beginners.</li>
          <li>You can also look for beginner Vinyasa yoga practices, like the ones by
            <a href="https://youtube.com/@BreatheAndFlow?si=lRjQ42zbHgVgjiBz">Breathe and Flow</a>.
          </li>
          <li>Physical yoga practice, is about combining physical fitness, cardio,
            <router-link to="/knowledge/breathwork">breathwork</router-link>
            and meditation into one.
          </li>
          <li>It is recommended to use
            <router-link to="/knowledge/breathwork">focused breathing</router-link>
            and thereby induce meditation, to reach the spiritual and mental component of yoga
            practice.
          </li>
        </ul>
      </ButtonInfoDialog>
      <br>
      - <u><router-link to="/knowledge/breathwork">Breathwork practice</router-link></u>
      like deep nose breathing,
      <a href="https://youtu.be/tybOi4hjZFQ?si=fbd9fDWDWdJ9YsAS">Wim Hof Method breathing</a>,
      <a href="https://youtu.be/1LWi8oTZ8ew?si=Wf7tg6ZZtz3F1Kzt">tummo breathing</a> (similar to Wim Hof),
      <a href="https://youtu.be/Jqxz98kRC4Y?si=ywxcoFr9n978igLE">breath of fire</a>,
      <a href="https://youtu.be/U-hJiCa1Ep4?si=XkgYCRcepNc0m1es">box breathing</a>
      and other breathwork practices.
      <ButtonInfoDialog>
        <ul>
          <li>Quick Introduction 1: Take 10 deep breaths, fully down into the belly, through the nose
            and exhale slowly.
          </li>
          <li>Quick Introduction 2: Watch the
            <a href="https://youtu.be/nzCaZQqAs9I?si=zLv5JH1FcLIbXmop">Wim Hof Method breathing tutorial</a>
            by Wim Hof and then try the
            <a href="https://youtu.be/tybOi4hjZFQ?si=fbd9fDWDWdJ9YsAS">Wim Hof Method breathing exercise</a>.
          </li>
          <li>
            <a href="https://youtube.com/@BreatheAndFlow?si=lRjQ42zbHgVgjiBz">Breathe and Flow</a>
            also have
            <a href="https://youtu.be/1LWi8oTZ8ew?si=Wf7tg6ZZtz3F1Kzt">tummo breathing</a>,
            <a href="https://youtu.be/Jqxz98kRC4Y?si=ywxcoFr9n978igLE">breath of fire</a> and
            <a href="https://youtu.be/U-hJiCa1Ep4?si=XkgYCRcepNc0m1es">box breathing</a>
            exercise tutorials on YouTube.
          </li>
        </ul>
      </ButtonInfoDialog>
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
