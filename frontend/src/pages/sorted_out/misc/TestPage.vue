<template>
<q-page class="q-ma-lg">
    <q-card>
      <q-card-section>
        <div class="q-gutter-sm">
          <youtube-showcase
            channel-url="https://www.youtube.com/@HumanGrowthClubHGC-nh9lu"
            channel-id="UUpoZYlDzc32Uic4PR7AKrcA"
            channel-name="Human Growth Club"
          />

          <!-- TODO: channel id, channel url -->
          <youtube-showcase
            channel-url=""
            channel-id=""
            channel-name="Daomi"
          />
        </div>
      </q-card-section>
    </q-card>

  <!-- blog test -->
  <wrapper-inline-header label="section title"/>
  <wrapper-text-block>
    text text text

    new page: Bananafix
  </wrapper-text-block>
  <wrapper-inline-header label="section title"/>
</q-page>
</template>

<script setup>
import YoutubeShowcase from '@/components/youtube/YoutubeShowcase.vue'
import WrapperInlineHeader from '@/components/wrapper/WrapperInlineHeader.vue'
import WrapperTextBlock from '@/components/wrapper/WrapperTextBlock.vue'
</script>
