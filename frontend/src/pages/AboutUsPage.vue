<template>
  <q-page>
    <wrapper-card class="text-center">
      <wrapper-header :title="$t('global.title.theHgc')"/>

      <wrapper-header-image
        class="q-pa-md"
        src="/hgc_logo_cut_leaf.png"
        :alt-text="$t('global.error.imageNotFound')"
        :height-in-pixels="200"
      />

      <!-- region EN -->

      <wrapper-text-block v-if="getGlobalLanguage() === 'en'">
        (Short: HGC / THGC)<br>
        A Space To Grow Humans, By Humans!<br>
        <br>
        We are a small club, based in Germany, that meets online and shares information and
        knowledge about self development and personal growth.<br>
        <br>
        Our main projects are:<br>
        The HGC Discord Server (exchange knowledge, hear about updates, follow projects)<br>
        The HGC Website (links to all channels, tools, info pages (coming soon...))<br>
        Multiple projects on different channels to provide knowledge, tools, marketing and more for
        the HGC.<br>
        Check it all out, on the <router-link to="/">Home Page</router-link><br>
        <br>
        Be a part of the human growth club!<br>
        It grows, it sprouts!<br>
        <br>
      </wrapper-text-block>

      <!-- endregion -->

      <!-- region DE -->

      <wrapper-text-block v-if="getGlobalLanguage() === 'de'">
        (Kurz: HGC / THGC)<br>
        Ein Ort für Wachstum, von Menschen, für Menschen!<br>
        <br>
        Wir sind ein kleiner Club mit Sitz in Deutschland, der sich online trifft um Informationen
        und Wissen über persönliche Entwicklung und menschliches Wachstum auszutauschen.<br>
        <br>
        Unsere Hauptprojekte sind:<br>
        Der HGC Discord Server (Wissensaustausch, Updates, Projekte verfolgen)<br>
        Die HGC-Website (Verlinkungen zu allen Kanälen, Tools, Informationsseiten (bald verfügbar...))<br>
        Mehrere Projekte auf verschiedenen Kanälen, um Wissen, Tools, Marketing und mehr für den HGC bereitzustellen.
        Schau dir alles auf der <router-link to="/">Startseite</router-link> an.<br>
        <br>
        Sei ein Teil des Human Growth Club!<br>
        Er wächst, er sprießt!<br>
        <br>
      </wrapper-text-block>

      <!-- endregion -->

      <br>
      <span v-if="getGlobalLanguage() === 'en'">Go back home:</span>
      <span v-if="getGlobalLanguage() === 'de'">Zurück zur Startseite:</span>
      <ButtonLayoutLinkHome to="/"/>
    </wrapper-card>
  </q-page>
</template>

<script setup>
import WrapperCard from '@/components/wrapper/WrapperCard.vue'
import WrapperHeader from '@/components/wrapper/WrapperHeader.vue'
import WrapperTextBlock from '@/components/wrapper/WrapperTextBlock.vue'
import WrapperHeaderImage from '@/components/wrapper/WrapperHeaderImage.vue'
import ButtonLayoutLinkHome from '@/components/button/ButtonLayoutLinkHome.vue'
import { getGlobalLanguage } from '@//utils/browserUtils'
</script>
