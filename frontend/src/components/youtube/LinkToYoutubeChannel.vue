<!--
  - Component providing a button directly linking to a youtube channel
  -->

<template>
  <q-btn
    :href="channelUrl"
    rounded no-caps flat
    class="q-py-none q-px-xs q-pl-sm"
    style="line-height: 0.9rem"
  >
    Go to <br>Youtube <br>Channel
    <q-icon name="mdi-youtube" size="64px" style="color: red"/>
  </q-btn>
</template>

<script setup>
defineProps({
  channelUrl: {
    type: String,
    required: true
  }
})
</script>
