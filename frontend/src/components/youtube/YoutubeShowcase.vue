<!--
  -- Description:
  --
  -- required: channel id "UC" changed to "UU" (raw workaround)
  -->
<template>
  <!-- TODO: Implement v-ifs on components depending on window size (mobile only 3 videos or less?)-->
  <div class="row q-gutter-sm justify-end">
    <div class="col">
      <div>
        {{ channelName }}
      </div>

      <div>
        <link-to-youtube-channel :channel-url="channelUrl"/>
      </div>
    </div>

    <youtube-video
      :video-url="'https://www.youtube.com/embed?listType=playlist&list=' + channelId"
      :playerWidth="'320px'"
    />
    <youtube-video
      :video-url="'https://www.youtube.com/embed?listType=playlist&list=' + channelId + '&index=2'"
      :playerWidth="'320px'"
    />
    <youtube-video
      :video-url="'https://www.youtube.com/embed?listType=playlist&list=' + channelId + '&index=3'"
      :playerWidth="'320px'"
    />
    <youtube-video
      :video-url="'https://www.youtube.com/embed?listType=playlist&list=' + channelId + '&index=4'"
      :playerWidth="'320px'"
    />
  </div>
</template>

<script setup>
// >>> Imports <<<
import LinkToYoutubeChannel from '@/components/youtube/LinkToYoutubeChannel.vue'
import YoutubeVideo from '@/components/youtube/YoutubeVideo.vue'

// >>> Info Sources <<<
// embed recent youtube video:
// https://wickydesign.com/auto-embed-latest-videos-from-a-youtube-channel/

// >>> Props <<<
defineProps({
  channelName: {
    type: String,
    required: true
  },
  channelId: {
    type: String,
    required: true
  },
  channelUrl: {
    type: String,
    required: true
  }
})
</script>
