<template>
  <wrapper-card class="text-center">
    <wrapper-info-text v-if="getGlobalLanguage() === 'de'">{{
        $t('label.language.de.notavailable')
      }}
    </wrapper-info-text>

    <wrapper-header
      :title="$t('knowledge.meditation.title')"
      enable-back-button
      back-button-route-to="/knowledge"
    />

    <wrapper-header-image
      class="q-pa-md"
      src="/knowledge/articles/meditation-intro/meditation 1920p org.jpg"
      :alt-text="$t('global.error.imageNotFound')"
      :height-in-pixels="250"
    />

    <wrapper-text-block>
      <!-- region MAIN TEXT -->
      Meditation is the ancient practice of mental focus, self awareness and spiritual awakening.
      <br>The experience made, through the practice of meditation, can feel transcending and eye
      opening.
      <ButtonInfoDialog>
        Transcendence might not always happen, but this depends on your goals and the limits you
        experience during the practice.
        Meditation can be done for many different reasons.
      </ButtonInfoDialog>

      <WrapperInlineHeader label="How to Meditate"/>

      The most basic way meditation is taught, is in a seated position on a mat, yoga block(s) or
      pillow(s).
      <ButtonInfoDialog>
        Meditation can be done anywhere, even outside on a rock or field, even walking, in bed or
        doing something.
        Consider meditation a tool you can use at any time.
      </ButtonInfoDialog>

      <br>Sit upright, gaze straight towards the horizon.
      <ButtonInfoDialog>
        <ul>
          <li>You might want to consider learning a yoga seating position, for a more comfortable
            experience, like the "burmese sitting position".
          </li>
        </ul>
      </ButtonInfoDialog>

      <br>Close your eyes and breathe slowly and deeply through the
      <router-link to="/knowledge/breathwork">nose</router-link>
      .

      <br>
      <br>Now consider doing one or multiple of the following meditation exercises:
      <ul>
        <li><b>Focus on your breath:</b>
          <ButtonInfoDialog>
            Focus your mind on where you can feel the air move in and out. Feel the air on the tip
            of your nose, cold and warm. Feel the expansion of your belly and chest. Where else can
            you feel your breath?
          </ButtonInfoDialog>
        </li>
        <li><b>Let your mind wander:</b>
          <ButtonInfoDialog>
          If your mind starts wandering and thoughts come up. Let it.
          You won't make the thoughts disappear by forcing them out. You have to accept them. Accept
          your mind wandering. By letting them be and respecting their space, they will clear
          automatically. We call this "mental space".
          </ButtonInfoDialog>
        </li>
        <li><b>Bodyscan:</b>
          <ButtonInfoDialog>
          Slowly focus on each part of your body, starting in the head, feel the
          skull, eyes, ears, nose and mouth, throat and move down from there. Focus on each body
          part from head to toes and feel for a few seconds per body part. How does your body feel?
          Keep breathing slowly!
          </ButtonInfoDialog>
        </li>
        <li><b>Belly Breathing:</b>
          <ButtonInfoDialog>
          Breathe into your belly. You can make it even stronger by
          lightly pressing into the belly on the inhale and exhaling chest first. (Don't press too
          much, this can make you faint.)
          </ButtonInfoDialog>
        </li>
        <li><b>Overflowing Light Exercise:</b>
          <ButtonInfoDialog>
          This is an imagination exercise. Imagine liquid light
          flowing over your head all the way down to your legs and toes. Let it fill you up like a
          bottle. Imagine a orb of light inside you growing or something alike. Feel like you are
          made of light! You are made of love!
          </ButtonInfoDialog>
        </li>
        <li><b>Gratitude Practice:</b>
          <ButtonInfoDialog>
          Think about the things you have in life, you are grateful
          for. Say thank you! Maybe for your family, your career, your hobbies, your friends, your
          partner, the opportunities, or small moments that happen. What could you be grateful for
          today? Be grateful for small things!
          </ButtonInfoDialog>
        </li>
        <li><b>Reflection Practice:</b>
          <ButtonInfoDialog>
          Remember some thought or issue you want to reflect and
          process in your mind. Don't force it any way. Just call it into your head and let it sit
          there. Accept even if your mind wanders somewhere else. You might think of it again later.
          It will process automatically. Keep meditating!
          </ButtonInfoDialog>
        </li>
        <ButtonInfoDialog>
          It might take a few meditation sessions to see progress in a specific reflection topic.
          You might also want to consider therapy, which is also a form of reflection, with another
          person. Only do therapy with capable and nice people!
        </ButtonInfoDialog>
      </ul>

      <WrapperInlineHeader label="Practices"/>
      Consider practicing meditation with videos online. There are meditation classes by Breathe and Flow (free).
      We can also recommend the Headspace App (monthly payment).
      <!--<ButtonInfoDialog>-->
      <!--  <ul>-->
      <!--    <li>Hatha and Yin yoga, are considered easy yoga styles for beginners.</li>-->
      <!--    <li>You can also look for beginner Vinyasa yoga practices, like the ones by-->
      <!--      <a href="https://youtube.com/@BreatheAndFlow?si=lRjQ42zbHgVgjiBz">Breathe and Flow</a>.-->
      <!--    </li>-->
      <!--    <li>Physical yoga practice, is about combining physical fitness, cardio,-->
      <!--      <router-link to="/knowledge/breathwork">breathwork</router-link>-->
      <!--      and meditation into one.-->
      <!--    </li>-->
      <!--    <li>It is recommended to use-->
      <!--      <router-link to="/knowledge/breathwork">focused breathing</router-link>-->
      <!--      and thereby induce meditation, to reach the spiritual and mental component of yoga-->
      <!--      practice.-->
      <!--    </li>-->
      <!--  </ul>-->
      <!--</ButtonInfoDialog>-->
      <!--<br>-->
      <!-- - <u><router-link to="/knowledge/breathwork">Breathwork practice</router-link></u>-->
      <!--like deep nose breathing,-->
      <!--<a href="https://youtu.be/tybOi4hjZFQ?si=fbd9fDWDWdJ9YsAS">Wim Hof Method breathing</a>,-->
      <!--<a href="https://youtu.be/1LWi8oTZ8ew?si=Wf7tg6ZZtz3F1Kzt">tummo breathing</a> (similar to Wim Hof),-->
      <!--<a href="https://youtu.be/Jqxz98kRC4Y?si=ywxcoFr9n978igLE">breath of fire</a>,-->
      <!--<a href="https://youtu.be/U-hJiCa1Ep4?si=XkgYCRcepNc0m1es">box breathing</a>-->
      <!--and other breathwork practices.-->
      <!--<ButtonInfoDialog>-->
      <!--  <ul>-->
      <!--    <li>Quick Introduction 1: Take 10 deep breaths, fully down into the belly, through the nose-->
      <!--      and exhale slowly.-->
      <!--    </li>-->
      <!--    <li>Quick Introduction 2: Watch the-->
      <!--      <a href="https://youtu.be/nzCaZQqAs9I?si=zLv5JH1FcLIbXmop">Wim Hof Method breathing tutorial</a>-->
      <!--      by Wim Hof and then try the-->
      <!--      <a href="https://youtu.be/tybOi4hjZFQ?si=fbd9fDWDWdJ9YsAS">Wim Hof Method breathing exercise</a>.-->
      <!--    </li>-->
      <!--    <li>-->
      <!--      <a href="https://youtube.com/@BreatheAndFlow?si=lRjQ42zbHgVgjiBz">Breathe and Flow</a>-->
      <!--      also have-->
      <!--      <a href="https://youtu.be/1LWi8oTZ8ew?si=Wf7tg6ZZtz3F1Kzt">tummo breathing</a>,-->
      <!--      <a href="https://youtu.be/Jqxz98kRC4Y?si=ywxcoFr9n978igLE">breath of fire</a> and-->
      <!--      <a href="https://youtu.be/U-hJiCa1Ep4?si=XkgYCRcepNc0m1es">box breathing</a>-->
      <!--      exercise tutorials on YouTube.-->
      <!--    </li>-->
      <!--  </ul>-->
      <!--</ButtonInfoDialog>-->
      <!-- endregion -->
    </wrapper-text-block>
    <br>
  </wrapper-card>
</template>

<script setup>
import { getGlobalLanguage } from '@/utils/browserUtils'
import WrapperCard from '@/components/wrapper/WrapperCard.vue'
import WrapperInfoText from '@/components/wrapper/WrapperInfoText.vue'
import WrapperHeader from '@/components/wrapper/WrapperHeader.vue'
import WrapperHeaderImage from '@/components/wrapper/WrapperHeaderImage.vue'
import WrapperTextBlock from '@/components/wrapper/WrapperTextBlock.vue'
import ButtonInfoDialog from '@/components/button/ButtonInfoDialog.vue'
import WrapperInlineHeader from '@/components/wrapper/WrapperInlineHeader.vue'
</script>
