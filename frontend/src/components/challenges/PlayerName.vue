<template>
  <span
    class="player-name"
    :class="{ 'player-name--reverse': reverse }"
  >
    <q-avatar
      v-if="avatar"
      :size="`${size}px`"
      class="player-name__avatar"
    >
      <img
        :src="avatar"
        alt=""
        class="player-name__image"
      >
    </q-avatar>

    <q-icon
      v-else
      name="mdi-account-circle-outline"
      :size="`${size}px`"
      class="player-name__fallback"
    />

    <span class="player-name__text">
      <slot>{{ name }}</slot>
    </span>
  </span>
</template>

<script setup>
defineProps({
  name: {
    type: String,
    default: ''
  },
  avatar: {
    type: String,
    default: ''
  },
  size: {
    type: Number,
    default: 16
  },
  reverse: {
    type: Boolean,
    default: false
  }
})
</script>

<style scoped>
.player-name {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  max-width: 100%;
  vertical-align: middle;
}

.player-name--reverse {
  flex-direction: row-reverse;
}

.player-name__avatar,
.player-name__fallback {
  flex: 0 0 auto;
}

.player-name__image {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.player-name__fallback {
  opacity: 0.7;
}

.player-name__text {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
