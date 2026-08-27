<!--  -->

<template>
  <q-page>
    <wrapper-card class="text-center">
      <wrapper-header title="Title"/>
      <wrapper-header-image
        src="/hgc.png"
        :alt-text="$t('global.error.imageNotFound')"
      />
      <wrapper-text-block>
        text text text
      </wrapper-text-block>
      <wrapper-inline-header label="section title"/>
      <wrapper-text-block>
        text text text
      </wrapper-text-block>
      <wrapper-inline-header label="section title"/>
    </wrapper-card>
  </q-page>
</template>

<script setup>
import WrapperCard from '@/components/wrapper/WrapperCard.vue'
import WrapperHeader from '@/components/wrapper/WrapperHeader.vue'
import WrapperInlineHeader from '@/components/wrapper/WrapperInlineHeader.vue'
import WrapperTextBlock from '@/components/wrapper/WrapperTextBlock.vue'
import WrapperHeaderImage from '@/components/wrapper/WrapperHeaderImage.vue'

// VARIABLES

// LIFECYCLE HOOKS

// FUNCTIONS
</script>

<style scoped>
</style>
