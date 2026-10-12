<template>
  <wrapper-card class="text-center">
    <wrapper-info-text v-if="getGlobalLanguage() === 'de'">{{ $t('label.language.de.notavailable') }}</wrapper-info-text>

    <wrapper-header
      :title="$t('knowledge.breathwork.title')"
      enable-back-button
      back-button-route-to="/knowledge"
    />

    <wrapper-header-image
      class="q-pa-md"
      src="/knowledge/articles/breathwork-intro/Breathwork.jpg"
      :alt-text="$t('global.error.imageNotFound')"
      :height-in-pixels="250"
    />

    <wrapper-text-block>
      <!-- region MAIN TEXT -->
      We breathe automatically - passive (normal) breathing. <br>
      But we can also decide to breathe consciously - <b>conscious/active breathing</b>.
      <ButtonInfoDialog>
        Concentrate on your breathing. Feel the air flowing in and out of your nose.
        Feel your belly and chest contract and expand. Feel the air coming in cool and coming out
        warm.
        You can also put your hands on your belly and chest to feel the contraction and expansion
        more actively.
        Breathe deeply and let the air out slowly.
        <br>Congrats! You now have achieved "active breathing"!
      </ButtonInfoDialog>

      <br><br>

      We can breathe either through the <b>mouth</b> or the <b>nose</b>. <br>
      We recommend <b>active breathing</b> through the <b>nose</b>.
      <ButtonInfoDialog>
        <b>Mouth</b> breathing is faster and stronger.
        Mouth breathing is useful, when you need a lot of air quickly.
        (It might dry you out faster. It is more likely to inhale contaminants.)
        But it is essential for certain types of breathing, like rapid inhaling when stressed,
        heavy breathing when doing stronger sports or when hyperventilating.
        <br><br>
        It is not necessary to breathe through the mouth for normal (passive) breathing.
        <u>We recommend you try to breathe actively through the nose, to get your body used to nose breathing.</u>
        Nose breathing is considered healthier than mouth breathing for normal (non rapid) breathing.
        <br><br>
        <b>Nose</b> breathing is slower and cleaner.
        <u>We recommend using <b>active breathing</b> to <b>nose breathe</b> more often.</u>
        (You will get used to breathing more through the nose and it will become more automatic.
        Nose breathing filters some contaminants. Nose breathing makes you dry out less.)
        And especially: <u>nose breathing can make you more
        focused and provide you with energy longer.</u> (Making your energy use more efficient.)
        When you breathe in and out of the nose, slowly, with longer exhales, you might find, that you can focus better
        and thereby are able to perform more. Essentially heightening your energy efficiency.
        <br>
        <br>
        <WrapperInfoText class="q-mb-xs" st>
          People that are stressed or under load a lot, tend to mouth breathe more,
          which can decrease the quality of air they get and they might waste their energy & focus
          quicker.
        </WrapperInfoText>
      </ButtonInfoDialog>

      <br><br>

      We can use <b>active breathing</b>, to achieve <b>directed breathing patterns</b>. <br>
      These are commonly done in the form of <b>breathwork (practice)</b>.

      <br><br>

      Through <b>directed breathing patterns</b> and <b>breathwork (practice)</b>, we can achieve
      heightened states of <i>awareness, focus and energy (mental and physical)</i>.

      <br><br>

      We recommend the <b>Wim Hof Method Breathwork</b> exercise.<br>
      (It can also be done with less than 30 repetitions, for a <b>Mini Wim Hof Method
      Breathwork</b>.)

      <br><br>

      <b>Breathwork</b> is also used, to reach <i>transformative spiritual states</i>. <br>
      For example through the use of <b>holotropic breathwork</b>.

      <br><br>

      <b>Conscious/active breathing</b> and <b>breathwork</b> are also one of the <i>primary techniques</i> used to achieve <b>meditation</b>.

      <br><br>

      <b>Breathwork</b>, is therefore a powerful tool for energy creation and focus control.

      <br><br>

      Breathwork practice can get quite intense for the body. <u>You can pass out from intense
      breathwork</u>. <br>
      Take your time to learn. Don't rush. It is a challenging, but rewarding practice.<br>
      <u>Do not do intense breathwork in dangerous situations</u>, when passing out could lead to injury
      (e.g. doing Wim Hof driving a car).<br>
      <u>Always do intense breathwork in a safe and controlled environment</u> (seated or lying in a safe
      space).

      <br><br>

      Have fun breathing!
      <!-- endregion -->

      <!-- region REFERENCES -->
      <br><br>
      <WrapperInlineHeader label="Practices & Recommendations"/>
      Are you doing the exercise for the first time? Then watch this tutorial: <br>
      <a href="https://youtu.be/nzCaZQqAs9I?si=X82rPs-7FZZ2_dk0" class="text-bold">Wim Hof breathing
        tutorial by Wim Hof</a>
      <br><br>
      Are you ready to try the exercise? Then watch this video and follow along: <br>
      <iframe :width="$q.screen.lt.md ? '320' : '560'" :height="$q.screen.lt.md ? '180' : '315'"
              src="https://www.youtube.com/embed/tybOi4hjZFQ?si=aNMoOms88CIa9zL7"
              title="YouTube video player" frameborder="0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowfullscreen></iframe>

      <br>
      Guided Wim Hof Method (WHM) Breathing with Wim Hof
      <br><br>
      <a href="https://youtu.be/0BNejY1e9ik?si=y5Jkj3Dp0rM1AQ1D" class="text-bold">Guided Wim Hof
        Method Breathing with Wim Hof (Slower Version)</a>
      <br>A slower version of the official Wim Hof Method breathing exercise.
      <br><br>
      <a href="https://youtu.be/avZ_5Cot0wY?si=ZVmz0bjZGKa5l6Ac" class="text-bold">Guided Wim Hof
        Method Breathing by Take A Deep Breath (Even Slower Version)</a>
      <br>An even slower version of the Wim Hof Method breathing exercise, by Take A Deep Breath.
      <br><br>
      <a href="https://www.wimhofmethod.com/practice-the-method" class="text-bold">The Official Wim
        Hof Method Website</a>
      <br>Learn about the 3 pillars of the Wim Hof Method.
      <br>Find events and further practice recommendations.
      <br><br>
      We also recommend looking at these breathwork practices (no links currently available):
      <br>- Double Inhale Long Exhale (calming, anxiety reducing)
      <br>- Box Breathing (calming)
      <br>- Fire Breathing (cleansing)
      <br>- Alternating Nostril Breathing (calming, balancing)

      <!-- endregion -->

      <!-- region CHALLENGES -->
      <br><br>
      <WrapperInlineHeader label="Challenges"/>
      <q-checkbox
        v-model="StoreChallenges.aboutBreath.fiveDeepBreaths"
        label="Challenge: Take 5 deep breaths through the nose and let them out slowly"
      />
      <q-checkbox
        v-model="StoreChallenges.aboutBreath.tenDeepBreaths"
        label="Challenge: Take 10 deep breaths through the nose and let them out slowly"
      />
      <q-checkbox
        v-model="StoreChallenges.aboutBreath.oneRoundWHM"
        label="Challenge: Do one full round of the Wim Hof Method Breathing"
      />
      <q-checkbox
        v-model="StoreChallenges.aboutBreath.threeRoundsWHM"
        label="Challenge: Do three full rounds of the Wim Hof Method Breathing"
      />
      <!-- endregion -->

      <!--&lt;!&ndash; region FURTHER INFORMATION &ndash;&gt;-->
      <!--<br><br>-->
      <!--<WrapperInlineHeader label="More Information"/>-->
      <!--<ButtonInfoDialog>-->
      <!--  <b>Mouth</b> breathing is faster and stronger. Mouth breathing is useful,-->
      <!--  when you need a lot of air quickly. It might dry you out faster. It is more likely to inhale-->
      <!--  contaminants.-->
      <!--  But it is essential for certain types of breathing, like rapid inhaling from stress,-->
      <!--  stronger sports or hyperventilation.-->
      <!--  <br>-->
      <!--  <br>-->
      <!--  <b>Nose</b> breathing is slower and cleaner.-->
      <!--  <span style="text-decoration: underline">We recommend using-->
      <!--    <b>active breathing</b> to <b>nose breathe</b> more often.</span>-->
      <!--  (You will get used to breathing more through the nose and it will become more automatic.)-->
      <!--  Nose breathing filters some contaminants. Nose breathing makes you dry out less.-->
      <!--  And especially: <span style="text-decoration: underline">nose breathing can make you more-->
      <!--  focused and provide you with energy longer.</span> (Making your energy use more efficient)-->
      <!--  <br>-->
      <!--  <br>-->
      <!--  <WrapperInfoText class="q-mb-xs" st>-->
      <!--    People that are stressed or under load a lot, tend to mouth breathe more,-->
      <!--    which can decrease the quality of air they get and they might waste their energy & focus-->
      <!--    quicker.-->
      <!--  </WrapperInfoText>-->
      <!--</ButtonInfoDialog>-->
      <!--&lt;!&ndash; endregion &ndash;&gt;-->
    </wrapper-text-block>
    <br>
  </wrapper-card>
</template>

<script setup>
import { storeChallenges } from '@/stores/storeChallenges'

import WrapperCard from '@/components/wrapper/WrapperCard.vue'
import WrapperHeader from '@/components/wrapper/WrapperHeader.vue'
import WrapperHeaderImage from '@/components/wrapper/WrapperHeaderImage.vue'
import WrapperTextBlock from '@/components/wrapper/WrapperTextBlock.vue'
import ButtonInfoDialog from '@/components/button/ButtonInfoDialog.vue'
import WrapperInfoText from '@/components/wrapper/WrapperInfoText.vue'
import WrapperInlineHeader from '@/components/wrapper/WrapperInlineHeader.vue'
import { getGlobalLanguage } from '@/utils/browserUtils'

const StoreChallenges = storeChallenges()
</script>
