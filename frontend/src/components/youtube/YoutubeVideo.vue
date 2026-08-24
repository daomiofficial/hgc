<!--
  - Component providing a button directly linking to a youtube channel
  -->

<template>
    <div :style="'width:' + playerWidth">
      <div class="videoWrapper">
        <iframe :src="videoUrl"/>
        {{ playerWidth }}
      </div>
  </div>
</template>

<script setup>
defineProps({
  videoUrl: {
    type: String,
    required: true
  },
  playerWidth: {
    type: String
  }
})
</script>

<style scoped>

.videoWrapper {
  position: relative;
  padding-bottom: 56.25%; /* 16:9 */
  height: 0;
}
.videoWrapper iframe {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
}
</style>
