<template>
  <div
    class="world-peace-map-node"
    :class="{
      'world-peace-map-node--rotated': data.rotation === 270
    }"
  >
    <img
      :src="data.image"
      alt=""
      draggable="false"
    />
  </div>
</template>

<script setup>
defineProps({
  data: {
    type: Object,
    required: true
  }
})
</script>

<style scoped>
.world-peace-map-node {
  position: relative;

  width: 4096px;
  height: 2048px;

  overflow: visible;
  pointer-events: none;
}

.world-peace-map-node img {
  position: absolute;

  top: 50%;
  left: 50%;

  display: block;

  width: 4096px;
  height: 2048px;

  object-fit: fill;

  transform: translate(-50%, -50%);
  transform-origin: center;
}

.world-peace-map-node--rotated {
  width: 2048px;
  height: 4096px;
}

.world-peace-map-node--rotated img {
  transform: translate(-50%, -50%) rotate(270deg);
}
</style>
