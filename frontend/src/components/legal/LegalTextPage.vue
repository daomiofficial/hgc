<template>
  <q-page>
    <wrapper-card>
      <wrapper-header :title="content.title"/>

      <wrapper-text-block
        v-if="content.notice"
        class="legal-notice text-caption"
      >
        {{ content.notice }}
      </wrapper-text-block>

      <wrapper-text-block
        v-if="content.intro"
        class="legal-intro text-body2"
      >
        {{ content.intro }}
      </wrapper-text-block>

      <section
        v-for="block in content.sections"
        :key="block.heading"
        class="legal-block"
      >
        <div class="legal-heading text-subtitle1 text-weight-medium">
          {{ block.heading }}
        </div>

        <p
          v-for="(paragraph, index) in block.paragraphs || []"
          :key="`p-${index}`"
          class="legal-text text-body2"
        >
          {{ paragraph }}
        </p>

        <!-- Native Liste: reiner Textinhalt, kein Bedienelement – deshalb
             bewusst kein q-list. -->
        <ul
          v-if="block.list"
          class="legal-list"
        >
          <li
            v-for="(item, index) in block.list"
            :key="`l-${index}`"
            class="legal-text text-body2"
          >
            {{ item }}
          </li>
        </ul>
      </section>

      <wrapper-text-block
        v-if="content.outro"
        class="legal-outro text-caption"
      >
        {{ content.outro }}
      </wrapper-text-block>

      <div class="q-pa-md text-center">
        <ButtonLayoutLinkHome to="/"/>
      </div>
    </wrapper-card>
  </q-page>
</template>

<script setup>
/*
 * Gemeinsames Layout für Rechtstexte (/impressum, /datenschutz).
 * Nur Darstellung: Die Inhalte kommen aus `data/legal.js`, damit Texte
 * gepflegt und geprüft werden können, ohne dieses Template anzufassen.
 */
import WrapperCard from '@/components/wrapper/WrapperCard.vue'
import WrapperHeader from '@/components/wrapper/WrapperHeader.vue'
import WrapperTextBlock from '@/components/wrapper/WrapperTextBlock.vue'
import ButtonLayoutLinkHome from '@/components/button/ButtonLayoutLinkHome.vue'

defineProps({
  content: {
    type: Object,
    required: true
  }
})
</script>

<style scoped>
/* Entwurfs-Hinweis: verschwindet, sobald die [TODO]-Stellen gefüllt sind. */
.legal-notice {
  border-left: 3px solid var(--q-warning);
  border-radius: 2px;
  line-height: 1.5;
}

.legal-intro {
  line-height: 1.55;
}

.legal-block {
  padding: 8px 16px 0;
}

.legal-heading {
  margin-top: 8px;
}

.legal-text {
  margin: 6px 0 0;
  line-height: 1.55;
}

.legal-list {
  margin: 6px 0 0;
  padding-left: 20px;
}

.legal-list li {
  margin-top: 2px;
}

.legal-outro {
  padding-top: 0;
}
</style>
