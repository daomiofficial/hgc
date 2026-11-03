<template>
  <wrapper-card class="text-center">
    <wrapper-info-text v-if="getGlobalLanguage() === 'de'">{{
        $t('label.language.de.notavailable')
      }}
    </wrapper-info-text>

    <wrapper-header
      :title="$t('knowledge.recommendedSources.title')"
      enable-back-button
      back-button-route-to="/knowledge"
    />

    <wrapper-text-block>
      {{ $t('knowledge.recommendedSources.intro') }}

      <div v-for="category in sources" :key="category.name">

        <WrapperInlineHeader :label="category.name"/>

        <q-list class="text-left">
          <template v-for="source in category.items" :key="source.name">

            <!-- main source -->
            <q-item
              :clickable="!!source.url"
              :tag="source.url ? 'a' : 'div'"
              :href="source.url || undefined"
              :target="source.url ? '_blank' : undefined"
              :rel="source.url ? 'noopener noreferrer' : undefined"
            >
              <q-item-section avatar>
                <q-icon name="link" color="primary" size="xs"/>
              </q-item-section>

              <q-item-section>
                <q-item-label>{{ source.name }}</q-item-label>
                <q-item-label v-if="source.description" caption>{{ source.description }}</q-item-label>
              </q-item-section>

              <q-item-section v-if="source.url" side>
                <q-icon name="open_in_new" size="xs"/>
              </q-item-section>
            </q-item>

            <!-- sub links of the main source -->
            <div v-if="source.subLinks && source.subLinks.length" class="source-sublinks">
              <q-item
                v-for="subLink in source.subLinks"
                :key="subLink.url || subLink.name"
                dense
                clickable
                tag="a"
                :href="subLink.url"
                target="_blank"
                rel="noopener noreferrer"
              >
                <q-item-section avatar>
                  <q-icon name="subdirectory_arrow_right" color="primary" size="xs"/>
                </q-item-section>

                <q-item-section>
                  <q-item-label>{{ subLink.name }}</q-item-label>
                  <q-item-label v-if="subLink.description" caption>{{ subLink.description }}</q-item-label>
                </q-item-section>

                <q-item-section side>
                  <q-icon name="open_in_new" size="xs"/>
                </q-item-section>
              </q-item>
            </div>

          </template>
        </q-list>

      </div>
    </wrapper-text-block>
    <br>
  </wrapper-card>
</template>

<script setup>
import {getGlobalLanguage} from '@/utils/browserUtils'
import WrapperCard from '@/components/wrapper/WrapperCard.vue'
import WrapperInfoText from '@/components/wrapper/WrapperInfoText.vue'
import WrapperHeader from '@/components/wrapper/WrapperHeader.vue'
import WrapperTextBlock from '@/components/wrapper/WrapperTextBlock.vue'
import WrapperInlineHeader from '@/components/wrapper/WrapperInlineHeader.vue'
import {recommendedSourcesData as sources} from '@/data/knowledge/recommendedSources'
</script>

<style scoped>
.source-sublinks {
  margin-left: 24px;
  padding-left: 8px;
  border-left: 1px solid rgba(128, 128, 128, 0.4);
}
</style>
