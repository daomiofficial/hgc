<template>
  <div
    ref="rootRef"
    class="skill-node"
    :class="[
      `skill-node--${data.state}`,      `skill-node--rarity-${data.rarity}`,
      masteryComplete ? 'skill-node--mastered' : '',
      masteryComplete && data.state === 'available'
        ? 'skill-node--mastered-off'
        : '',
      designId ? `skill-node--design-${designId}` : '',
      {
        'skill-node--badges-border': badgesAtBorder,
        'skill-node--has-stack-progress': hasStackProgress,
        'skill-node--progress-frame': showFrame,
        'skill-node--collapsed': collapsed,
        'skill-node--has-collapse': canCollapse,
        'skill-node--hover-highlight': hoverHighlight,
        'skill-node--isolate-reveal': isolateReveal,
        'skill-node--collapse-reveal': collapseReveal,
        'skill-node--pointer-hover': pointerHover,
        'skill-node--detail-selected': detailSelected,
        'skill-node--focus-1': focusTier === 1,
        'skill-node--focus-2': focusTier === 2,
        'skill-node--focus-3': focusTier === 3,
        'skill-node--focus-4': focusTier === 4,
        'skill-node--cover-layout': coverLayout,
        'skill-node--image-background': imageCover,
        'skill-node--has-cover-image': showImage && imageCover,
        'skill-node--transparent': transparentMode,
        'skill-node--edit': editMode,
        'skill-node--progress-bump': progressBump,
        'skill-node--expanded': expanded
      }
    ]"
    :style="resizeStyle"
    @click="handleClick"
    @dblclick.stop="handleNodeDoubleClick"
    @pointerup="handleNodePointerUp"
    @pointerenter="handlePointerEnter"
    @pointerleave="handlePointerLeave"
    @pointerdown="handlePointerDown"
  >
    <!-- Hover-Glow: eigener Layer, damit Opacity/Scale sauber blenden
         können, ohne die Box-Shadow-Kette des Nodes zu überschreiben. -->
    <div
      class="skill-node__hover-glow"
      aria-hidden="true"
    />

    <!-- Auswahlring zwischen Node-Inhalt und Overlays. -->
    <span
      class="skill-node__selection-ring"
      aria-hidden="true"
    />

    <!-- FOKUS-STUFE (persönliche Trainingsabsicht)
         Angezeigt wird die Rangfolge: 1 = Primärer Fokus … 3 = Beobachten. -->
    <div
      v-if="focusTier"
      class="skill-node__focus-badge"
      :class="`skill-node__focus-badge--${focusTier}`"
      :title="focusTierLabelText"
      :aria-label="focusTierLabelText"
    >
      <q-icon
        :name="focusTier === 4 ? 'mdi-map-marker-path' : 'mdi-target'"
        size="10px"
      />
      <span>{{ focusTierBadgeText }}</span>
    </div>

    <!-- FORTSCHRITTS-STAPEL:
         Striche und Balken liegen pro Achse untereinander. -->
    <div
      v-if="hasStackProgress"
      class="skill-node__progress-stack"
    >
      <template v-if="showMasteryStack">
        <div
          v-if="showMasterySegments"
          class="skill-node__milestone-row"
        >
          <span
            v-for="step in 5"
            :key="`mastery-step-${step}`"
            class="skill-node__milestone-segment"
            :class="{
              'skill-node__milestone-segment--filled': step <= masteryLevel
            }"
          />
        </div>

        <div
          v-if="showMasteryBar"
          class="skill-node__progress-bar"
          :class="{'skill-node__progress-bar--shine': masteryShine}"
          :title="`Mastery: ${masteryPercent} %`"
        >
          <div
            class="skill-node__progress-bar-fill"
            :style="{width: `${masteryProgress}%`}"
          />
        </div>
      </template>

      <template v-if="showXpStack">
        <div
          v-if="showXpSegments"
          class="skill-node__milestone-row skill-node__milestone-row--xp"
        >
          <span
            v-for="step in 5"
            :key="`xp-step-${step}`"
            class="skill-node__milestone-segment"
            :class="{
              'skill-node__milestone-segment--filled': step <= xpLevel
            }"
          />
        </div>

        <div
          v-if="showXpBar"
          class="skill-node__progress-bar skill-node__progress-bar--xp"
          :title="`${xpValue} XP`"
        >
          <div
            class="skill-node__progress-bar-fill"
            :style="{width: `${xpProgress}%`}"
          />
        </div>
      </template>
    </div>

    <!-- RAHMEN: Mastery-Ring -->
    <div
      v-if="showMasteryRing"
      class="skill-node__mastery"
      :style="{'--skill-node-ring-stroke': `${ringConfig.strokeWidth}`}"
    >
      <svg
        class="skill-node__mastery-svg"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
      >
        <defs>

          <!--
            Partikel-Pfade: drei leicht versetzte Varianten desselben
            Rings, damit die Sterne nicht exakt auf einer Linie kleben.
            Der Ring startet bei 12 Uhr (oben mittig) und läuft im
            Uhrzeigersinn einmal herum – dort endet er auch wieder.
          -->
          <path
            :id="`mastery-path-a-${data.id}`"
            :d="masteryRingPath"
          />

          <path
            :id="`mastery-path-b-${data.id}`"
            :d="masteryRingPathB"
          />

          <path
            :id="`mastery-path-c-${data.id}`"
            :d="masteryRingPathC"
          />

          <!--
            Maske:
            Partikel sind nur dort sichtbar, wo bereits Mastery vorhanden
            ist. Bewusst ein eigener <path> statt <use>: Nur so greift
            `pathLength="100"` für das Dasharray der Maske – sonst würde
            sie in User-Units rechnen und die Partikel an mehreren
            Stellen des Rings auftauchen.
          -->
          <mask :id="`mastery-spark-mask-${data.id}`">
            <path
              :d="masteryRingPath"
              pathLength="100"
              fill="none"
              stroke="white"
              stroke-width="6"
              :style="{
                strokeDasharray: `${masteryProgress} 100`
              }"
            />
          </mask>

        </defs>

        <!-- Hintergrund -->
        <path
          class="skill-node__mastery-background"
          :d="masteryRingPath"
          pathLength="100"
        />

        <!-- Mastery -->
        <path
          v-if="masteryProgress > 0"
          class="skill-node__mastery-progress"
          :d="masteryRingPath"
          pathLength="100"
          :style="{
            strokeDasharray: `${masteryProgress} 100`
          }"
        />

        <!--
          GLITZER-PARTIKEL

          Nur Skills mit Mastery > 0 und nicht gesperrte Skills
          bekommen die animierten Partikel.
        -->
        <g
          v-if="masteryProgress > 0 && data.state !== 'locked'"
          :mask="`url(#mastery-spark-mask-${data.id})`"
        >

          <!-- Partikel 1 -->
          <circle
            class="skill-node__spark"
            cx="0"
            cy="0"
            r="0.8"
            fill="white"
          >
            <animateMotion
              :dur="sparkParticles[0].duration"
              :begin="sparkParticles[0].delay"
              repeatCount="indefinite"
            >
              <mpath :href="`#mastery-path-a-${data.id}`"/>
            </animateMotion>
            <animate
              attributeName="opacity"
              values="0.15;0.8;0.3;1;0.15"
              :dur="sparkParticles[0].twinkle"
              repeatCount="indefinite"
            />
          </circle>

          <!-- Partikel 2 -->
          <circle
            class="skill-node__spark"
            cx="0"
            cy="0"
            r="0.55"
            fill="white"
          >
            <animateMotion
              :dur="sparkParticles[1].duration"
              :begin="sparkParticles[1].delay"
              repeatCount="indefinite"
            >
              <mpath :href="`#mastery-path-b-${data.id}`"/>
            </animateMotion>
            <animate
              attributeName="opacity"
              values="0.2;0.6;0.15;0.9;0.2"
              :dur="sparkParticles[1].twinkle"
              repeatCount="indefinite"
            />
          </circle>

          <!-- Partikel 3 -->
          <circle
            class="skill-node__spark"
            cx="0"
            cy="0"
            r="1"
            fill="white"
          >
            <animateMotion
              :dur="sparkParticles[2].duration"
              :begin="sparkParticles[2].delay"
              repeatCount="indefinite"
            >
              <mpath :href="`#mastery-path-c-${data.id}`"/>
            </animateMotion>
            <animate
              attributeName="opacity"
              values="0.1;1;0.2;0.7;0.1"
              :dur="sparkParticles[2].twinkle"
              repeatCount="indefinite"
            />
          </circle>

          <!-- Partikel 4 -->
          <circle
            class="skill-node__spark"
            cx="0"
            cy="0"
            r="0.65"
            fill="white"
          >
            <animateMotion
              :dur="sparkParticles[3].duration"
              :begin="sparkParticles[3].delay"
              repeatCount="indefinite"
            >
              <mpath :href="`#mastery-path-a-${data.id}`"/>
            </animateMotion>
            <animate
              attributeName="opacity"
              values="0.3;0.9;0.2;0.5;0.3"
              :dur="sparkParticles[3].twinkle"
              repeatCount="indefinite"
            />
          </circle>

          <!-- Partikel 5 -->
          <circle
            class="skill-node__spark"
            cx="0"
            cy="0"
            r="0.45"
            fill="white"
          >
            <animateMotion
              :dur="sparkParticles[4].duration"
              :begin="sparkParticles[4].delay"
              repeatCount="indefinite"
            >
              <mpath :href="`#mastery-path-b-${data.id}`"/>
            </animateMotion>
            <animate
              attributeName="opacity"
              values="0.15;0.7;0.25;0.8;0.15"
              :dur="sparkParticles[4].twinkle"
              repeatCount="indefinite"
            />
          </circle>

          <!-- Partikel 6 -->
          <circle
            class="skill-node__spark"
            cx="0"
            cy="0"
            r="0.9"
            fill="white"
          >
            <animateMotion
              :dur="sparkParticles[5].duration"
              :begin="sparkParticles[5].delay"
              repeatCount="indefinite"
            >
              <mpath :href="`#mastery-path-c-${data.id}`"/>
            </animateMotion>
            <animate
              attributeName="opacity"
              values="0.2;0.9;0.1;0.6;0.2"
              :dur="sparkParticles[5].twinkle"
              repeatCount="indefinite"
            />
          </circle>

          <!-- Partikel 7 -->
          <circle
            class="skill-node__spark"
            cx="0"
            cy="0"
            r="0.5"
            fill="white"
          >
            <animateMotion
              :dur="sparkParticles[6].duration"
              :begin="sparkParticles[6].delay"
              repeatCount="indefinite"
            >
              <mpath :href="`#mastery-path-a-${data.id}`"/>
            </animateMotion>
            <animate
              attributeName="opacity"
              values="0.1;0.8;0.3;0.5;0.1"
              :dur="sparkParticles[6].twinkle"
              repeatCount="indefinite"
            />
          </circle>

          <!-- Partikel 8 -->
          <circle
            class="skill-node__spark"
            cx="0"
            cy="0"
            r="0.7"
            fill="white"
          >
            <animateMotion
              :dur="sparkParticles[7].duration"
              :begin="sparkParticles[7].delay"
              repeatCount="indefinite"
            >
              <mpath :href="`#mastery-path-b-${data.id}`"/>
            </animateMotion>
            <animate
              attributeName="opacity"
              values="0.2;0.7;0.15;1;0.2"
              :dur="sparkParticles[7].twinkle"
              repeatCount="indefinite"
            />
          </circle>

        </g>
      </svg>
    </div>

    <!-- RAHMEN: XP-Ring (innen) -->
    <div
      v-if="showXpRing"
      class="skill-node__xp-ring"
      :style="{'--skill-node-ring-stroke-xp': `${xpRingStrokeWidth}`}"
      :title="`XP: ${xpValue}`"
      :aria-label="`${xpValue} XP`"
    >
      <svg
        class="skill-node__xp-ring-svg"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
      >
        <path
          class="skill-node__xp-ring-background"
          :d="xpRingPath"
          pathLength="100"
        />

        <path
          v-if="xpProgress > 0"
          class="skill-node__xp-ring-progress"
          :d="xpRingPath"
          pathLength="100"
          :style="{strokeDasharray: `${xpProgress} 100`}"
        />
      </svg>
    </div>

    <!-- STUFEN (Meilensteine 1-5; Level 0 bleibt ohne Zahl) -->
    <div
      v-if="showMasteryLevelBadge && masteryLevel > 0"
      class="skill-node__level-badge"
      :class="`skill-node__level-badge--${masteryLevel}`"
      :style="{'--badge-fill': `${masteryLevelFill}%`}"
      :title="`Level ${masteryLevel} · ${masteryLevelLabel}`"
      :aria-label="`Level ${masteryLevel}: ${masteryLevelLabel}`"
    >
      {{ masteryLevel }}
    </div>

    <!-- PROZENT (Mastery 0-100 %) -->
    <div
      v-if="showMasteryPercentBadge"
      class="skill-node__value-badge skill-node__value-badge--percent"
      :style="{'--badge-fill': `${masteryPercent}%`}"
      :title="`${masteryPercent} %`"
      :aria-label="`${masteryPercent} Prozent`"
    >
      {{ masteryPercent }} %
    </div>

    <!-- BINÄR (gelernt / nicht gelernt) -->
    <div
      v-if="showMasteryBinaryBadge"
      class="skill-node__value-badge skill-node__value-badge--binary"
      title="Gelernt"
      aria-label="Gelernt"
    >
      <q-icon
        name="mdi-check-bold"
        size="14px"
      />
    </div>

    <!-- XP-BADGES (Wissen; rechts unten, Mastery bleibt links) -->
    <div
      v-if="showXpPercentBadge"
      class="skill-node__xp-badge"
      :style="{'--badge-fill': `${xpPercent}%`}"
      :title="`${xpPercent} % XP`"
      :aria-label="`${xpPercent} Prozent XP`"
    >
      {{ xpPercent }} %
    </div>

    <div
      v-if="showXpLevelBadge && xpLevel > 0"
      class="skill-node__xp-badge skill-node__xp-badge--level"
      :class="`skill-node__xp-badge--${xpLevel}`"
      :style="{'--badge-fill': `${xpLevelFill}%`}"
      :title="`XP-Level ${xpLevel} · ${xpLevelLabel}`"
      :aria-label="`XP-Level ${xpLevel}: ${xpLevelLabel}`"
    >
      {{ xpLevel }}
    </div>

    <div
      v-if="showXpBinaryBadge"
      class="skill-node__xp-badge skill-node__xp-badge--binary"
      title="XP vorhanden"
      aria-label="XP vorhanden"
    >
      <q-icon
        name="mdi-lightbulb-on-outline"
        size="13px"
      />
    </div>

    <!-- SKILL ORB -->
    <SkillOrb
      :state="data.state"
      :style-type="design.orbStyle"
      @pointerenter="handleOrbPointerEnter"
      @pointerleave="handleOrbPointerLeave"
      @click="handleSkillOrbClick"
    />

    <!--
      ANKER für Kanten: immer exakt am Rahmen, unabhängig vom Modus.
      Sie sind unsichtbar und nicht interaktiv – nur die Kantengeometrie
      hängt an ihnen. Außerhalb des Canvas (Cover-Ansicht) entfallen sie:
      Handle braucht einen Vue-Flow-Node-Kontext.
    -->
    <template v-if="showHandles && treeMode !== 'universe'">
      <Handle
        id="anchor-top"
        type="target"
        :position="Position.Top"
        :connectable="false"
        class="skill-node__handle-anchor"
      />

      <!-- GREIFPUNKT: visuell außerhalb des Nodes. Immer gerendert, damit
           Vue Flow seine Position messen kann; in der Ansicht unsichtbar. -->
      <Handle
        id="grab-top"
        type="target"
        :position="Position.Top"
        class="skill-node__handle-grab"
      />

      <!-- 4 HIMMELSRICHTUNGEN: links/rechts als reine Verbindungsgriffe. -->
      <template v-if="treeMode === 'compass'">
        <Handle
          id="anchor-left"
          type="source"
          :position="Position.Left"
          :connectable="false"
          class="skill-node__handle-anchor"
        />
        <Handle
          id="grab-left"
          type="source"
          :position="Position.Left"
          class="skill-node__handle-grab"
        />

        <Handle
          id="anchor-right"
          type="source"
          :position="Position.Right"
          :connectable="false"
          class="skill-node__handle-anchor"
        />
        <Handle
          id="grab-right"
          type="source"
          :position="Position.Right"
          class="skill-node__handle-grab"
        />
      </template>
    </template>

    <!-- 360°: ein unsichtbarer Griff in der Mitte; Linien laufen direkt. -->
    <template v-if="showHandles && treeMode === 'universe'">
      <Handle
        id="anchor-center"
        type="source"
        :position="Position.Top"
        :connectable="false"
        class="skill-node__handle-anchor skill-node__handle-center"
      />
      <Handle
        id="grab-center"
        type="source"
        :position="Position.Top"
        class="skill-node__handle-grab skill-node__handle-center"
      />
    </template>

    <div class="skill-node__corner skill-node__corner--tl"></div>
    <div class="skill-node__corner skill-node__corner--tr"></div>
    <div class="skill-node__corner skill-node__corner--bl"></div>
    <div class="skill-node__corner skill-node__corner--br"></div>

    <!-- BILD-HINTERGRUND
         Wird gezeigt bei aktivem "Bild-Cover", im Bild-Verschieben-Modus
         oder wenn der Node eine gespeicherte Bildposition hat.
         Der Modus (imageEditing) macht die Ebene greifbar; sonst ist sie
         rein dekorativ. Der Inhalt (Titel, Orb, Rahmen …) liegt darüber. -->
    <div
      v-if="showImage && imageCover"
      class="skill-node__cover-image"
    >
      <img
        ref="coverImageRef"
        class="skill-node__cover-image-media"
        :src="data.image"
        :alt="data.title"
        draggable="false"
        :style="coverImageStyle"
        @load="syncCoverImageSize"
        @error="imageFailed = true"
      >

      <div class="skill-node__cover-scrim"/>
    </div>

    <!-- Unsichtbare Greiffläche im Bild-Modus: liegt über dem Inhalt,
         damit man das Bild überall ziehen kann, ohne Titel/Orb zu treffen. -->
    <div
      v-if="imageEditing"
      ref="dragLayerRef"
      class="skill-node__image-drag-layer"
      @pointerdown="handleImagePointerDown"
      @pointermove="handleImagePointerMove"
      @pointerup="handleImagePointerUp"
      @pointercancel="handleImagePointerUp"
      @wheel.stop.prevent="handleImageWheel"
    />

    <!-- BILD ODER ICON
         In Design B bleibt der Platz erhalten, sichtbar ist dort das Cover. -->
    <img
      v-if="showImage"
      class="skill-node__image"
      :src="data.image"
      :alt="data.title"
      draggable="false"
      @error="imageFailed = true"
    >

    <div
      v-else-if="data.icon"
      class="skill-node__icon"
    >
      {{ data.icon }}
    </div>

    <!-- DESIGN B OHNE BILD: GROSSES ICON ALS FALLBACK
         Ohne Icon bleibt der Bereich bewusst leer (kein Platzhalter). -->
    <div
      v-if="coverLayout && !showImage && data.icon"
      class="skill-node__cover-icon"
      aria-hidden="true"
    >
      {{ data.icon }}
    </div>

    <!-- TITEL
         In Design B ist der Titel absolut positioniert (Pille auf der oberen
         Kante). Der unsichtbare Platzhalter hält die Node-Größe von Design A. -->
    <div
      v-if="coverLayout"
      class="skill-node__title skill-node__title--sizer"
      :class="{'skill-node__title--multiline': Boolean(data.multiline)}"
      aria-hidden="true"
    >
      {{ data.title }}
    </div>

    <div
      :class="[
        'skill-node__title',
        {
          'skill-node__title--pill': coverLayout,
          'skill-node__title--multiline': Boolean(data.multiline),
          'skill-node__title--cyclable': hasTitleVariants
        }
      ]"
      @click="handleTitleClick"
    >
      <span class="skill-node__title-inner">{{ data.title }}</span>
    </div>

    <div
      class="skill-node__state"
      :class="{'skill-node__state--view': !editMode}"
    >
      {{ stateLabel }}
    </div>

    <!-- GOLD EMBLEM WASH (mastered, auch ausgeschaltet) -->
    <div
      v-if="masteryComplete"
      class="skill-node__emblem"
    />

    <!-- ZWEIG EINKLAPPEN
         Runder Randbutton an der Unterkante (gleiches Design wie
         3-Punkte/Zoom). Zugeklappt bleibt er dauerhaft sichtbar und nennt
         die Anzahl der ausgeblendeten Nodes; offen erscheint er nur bei
         Auswahl oder Hover (Touch: Antippen = Auswahl). -->
    <q-btn
      v-if="canCollapse"
      ref="collapseButtonRef"
      class="skill-node__collapse skill-node__corner-btn skill-node__edge-btn skill-node__chevron toolbar-btn"
      :class="{'skill-node__collapse--folded': collapsed}"
      :aria-label="collapseLabel"
      :title="collapseLabel"
      dense
      flat
      round
      @click.stop="handleCollapseClick"
      @pointerdown.stop
    >
      <q-icon
        :name="collapsed ? 'mdi-chevron-down' : 'mdi-chevron-up'"
      />

      <span
        v-if="collapsed"
        class="skill-node__collapse-count"
      >{{ descendantCount }}</span>
    </q-btn>

    <!-- ALLES DARÜBER EINKLAPPEN
         Oben links, Gegenstück zum Einklappen unten – gleiches Design,
         nur Icon, Position und Tooltip unterscheiden sich. Blendet alles
         außer diesem Branch aus; aktiv bleibt der Button sichtbar. -->
    <q-btn
      v-if="canIsolate"
      class="skill-node__isolate skill-node__corner-btn skill-node__edge-btn skill-node__chevron toolbar-btn"
      :class="{'skill-node__isolate--active': isolated}"
      :aria-label="isolateLabel"
      :title="isolateLabel"
      dense
      flat
      round
      @click.stop="handleIsolateClick"
      @pointerdown.stop
    >
      <q-icon
        :name="isolated
          ? 'mdi-chevron-double-up'
          : 'mdi-chevron-double-down'"
      />
      <q-tooltip>{{ isolateLabel }}</q-tooltip>
    </q-btn>

    <!-- SKILL SELBST EINKLAPPEN
         Direkt unter dem Isolations-Chevron, gleiche Optik, aber nur ein
         Pfeil. Klappt diesen Node in seinen übergeordneten Node ein; der
         Parent zeigt ihn dann als ausgeblendet an und kann ihn wieder
         aufklappen. Setzt ausschließlich den „willentlich zugeklappt“-Tag. -->
    <q-btn
      v-if="canSelfFold"
      class="skill-node__self-fold skill-node__corner-btn skill-node__edge-btn skill-node__chevron toolbar-btn"
      :aria-label="selfFoldLabel"
      :title="selfFoldLabel"
      dense
      flat
      round
      @click.stop="handleSelfFoldClick"
      @pointerdown.stop
    >
      <q-icon name="mdi-chevron-up" />
      <q-tooltip>{{ selfFoldLabel }}</q-tooltip>
    </q-btn>

    <!-- BILD-MODUS: Freies Verschieben (links neben „übernehmen“) -->
    <q-btn
      v-if="imageEditing && !imageAutoSave"
      class="skill-node__image-free"
      :class="{'skill-node__image-free--active': freeImagePan}"
      :icon="freeImagePan ? 'mdi-arrow-expand-all' : 'mdi-crop-square'"
      dense
      flat
      round
      :aria-label="freeImagePan
        ? 'Freies Verschieben aktiv – Bild bleibt nicht mehr am Rand'
        : 'Über den Bildrand hinaus verschieben'"
      :aria-pressed="freeImagePan"
      @pointerdown.stop.prevent
      @click.stop="toggleFreeImagePan"
    >
      <q-tooltip>
        {{ freeImagePan
          ? 'Freies Verschieben aus: Bild stoppt wieder am Rand'
          : 'Über den Bildrand hinaus verschieben' }}
      </q-tooltip>
    </q-btn>

    <!-- BILD-MODUS: Position übernehmen (unten rechts, spiegelt das Einklapp-Badge) -->
    <q-btn
      v-if="imageEditing && !imageAutoSave"
      class="skill-node__image-done"
      icon="mdi-check"
      dense
      flat
      round
      aria-label="Bildposition übernehmen"
      title="Bildposition übernehmen"
      @pointerdown.stop.prevent
      @click.stop="finishImageEdit"
    />

    <!-- ANKER unten: Endpunkt der Kanten, immer am Rahmen.
         Außerhalb eines Vue-Flow-Canvas (z. B. Cover-Ansicht) entfallen
         die Handles: sie brauchen einen Node-Kontext. -->
    <template v-if="showHandles && treeMode !== 'universe'">
      <Handle
        id="anchor-bottom"
        type="source"
        :position="Position.Bottom"
        :connectable="false"
        class="skill-node__handle-anchor"
      />

      <!-- GREIFPUNKT unten: immer gerendert, in der Ansicht unsichtbar. -->
      <Handle
        id="grab-bottom"
        type="source"
        :position="Position.Bottom"
        class="skill-node__handle-grab"
      />
    </template>

    <!-- EDIT-MODUS: NODE-MENÜ (oben rechts) -->
    <div
      v-if="editMode && !data.embeddedTreeId"
      class="skill-node__menu skill-node__reveal"
      :class="{'skill-node__menu--open': isMenuOpen}"
      @pointerdown.stop
    >
      <q-btn
        class="skill-node__corner-btn skill-node__edge-btn toolbar-btn"
        icon="mdi-dots-vertical"
        dense
        flat
        round
        aria-label="Skill-Menü"
        @click.stop
      >
        <q-menu
          anchor="bottom right"
          self="top right"
          @show="isMenuOpen = true"
          @hide="isMenuOpen = false"
        >
          <q-list dense style="min-width: 170px">
            <q-item
              clickable
              v-close-popup
              @click="emit('copy-node', data.id)"
            >
              <q-item-section avatar>
                <q-icon
                  name="mdi-content-copy"
                  size="18px"
                />
              </q-item-section>

              <q-item-section>
                Kopieren
              </q-item-section>
            </q-item>

            <q-item
              clickable
              v-close-popup
              @click="emit('duplicate-node', data.id)"
            >
              <q-item-section avatar>
                <q-icon
                  name="mdi-content-duplicate"
                  size="18px"
                />
              </q-item-section>

              <q-item-section>
                Duplizieren
              </q-item-section>
            </q-item>

            <q-item
              v-if="showImage && imageEditActionVisible"
              clickable
              v-close-popup
              @click="emit('edit-image', data.id)"
            >
              <q-item-section avatar>
                <q-icon
                  name="mdi-cursor-move"
                  size="18px"
                />
              </q-item-section>

              <q-item-section>
                Bild verschieben
              </q-item-section>
            </q-item>

            <q-item
              v-if="data.imageFit"
              clickable
              v-close-popup
              @click="emit('reset-image-fit', data.id)"
            >
              <q-item-section avatar>
                <q-icon
                  name="mdi-restore"
                  size="18px"
                />
              </q-item-section>

              <q-item-section>
                Bild zurücksetzen
              </q-item-section>
            </q-item>

            <q-item-label
              header
              class="skill-node__menu-label"
            >
              Umwandeln
            </q-item-label>

            <q-item
              clickable
              v-close-popup
              @click="emit('replace-node', {id: data.id, type: 'header'})"
            >
              <q-item-section avatar>
                <q-icon
                  name="mdi-format-header-1"
                  size="18px"
                />
              </q-item-section>

              <q-item-section>
                Header
              </q-item-section>
            </q-item>

            <q-item
              v-if="data.description"
              clickable
              v-close-popup
              @click="emit('replace-node', {id: data.id, type: 'text'})"
            >
              <q-item-section avatar>
                <q-icon
                  name="mdi-card-text-outline"
                  size="18px"
                />
              </q-item-section>

              <q-item-section>
                Text
              </q-item-section>
            </q-item>

            <div
              class="skill-node__convert-content"
              @pointerdown.stop
              @click.stop
            >
              <BtnTabs
                v-model="convertMode"
                :options="convertModeOptions"
                class="skill-node__convert-toggle"
              />
            </div>

            <template v-if="convertMode !== 'skill'">
              <q-item
                v-for="entry in convertContentTypes"
                :key="entry.value"
                clickable
                v-close-popup
                class="skill-node__convert-type"
                @click="convertToContent(entry.value)"
              >
                <q-item-section avatar>
                  <q-icon
                    :name="entry.icon"
                    size="16px"
                  />
                </q-item-section>

                <q-item-section>
                  {{ entry.label }}
                </q-item-section>
              </q-item>
            </template>

            <q-item
              v-else
              clickable
              v-close-popup
              class="skill-node__convert-type"
              @click="convertToSkill"
            >
              <q-item-section avatar>
                <q-icon
                  name="mdi-star-outline"
                  size="16px"
                />
              </q-item-section>

              <q-item-section>
                Skill
              </q-item-section>
            </q-item>

            <q-separator/>

            <q-item
              clickable
              v-close-popup
              class="text-negative"
              @click="emit('delete-node', data.id)"
            >
              <q-item-section avatar>
                <q-icon
                  name="mdi-trash-can-outline"
                  size="18px"
                />
              </q-item-section>

              <q-item-section>
                Löschen
              </q-item-section>
            </q-item>
          </q-list>
        </q-menu>
      </q-btn>
    </div>

    <!-- ANSICHT: NODE VERGRÖSSERN (unten rechts)
         Gleiche Bubble wie das 3-Punkte-Menü, nur an der unteren Ecke.
         Der Pfeil zeigt nach außen (vergrößern) bzw. nach innen
         (verkleinern), wenn der Node bereits 2x ist. -->
    <div
      v-if="!data.embeddedTreeId && !imageEditing && showNodeZoomButton"
      class="skill-node__zoom skill-node__reveal"
      :class="{'skill-node__zoom--open': expanded}"
      @pointerdown.stop
    >
      <q-btn
        class="skill-node__corner-btn skill-node__edge-btn toolbar-btn"
        :icon="expanded ? 'mdi-arrow-top-left' : 'mdi-arrow-bottom-right'"
        dense
        flat
        round
        :aria-label="zoomLabel"
        :title="zoomLabel"
        @click.stop="toggleExpanded"
      />
    </div>

    <!-- AUSKLAPP-MENÜ (nur wenn willentlich zugeklappte Nodes darunter sind) -->
    <SkillExpandMenu
      v-if="canCollapse"
      ref="expandMenuRef"
      :target="collapseButtonEl"
      :collapsed="collapsed"
      :items="foldedDescendants"
      :branch-collapsed="branchCollapsed"
      @collapse="emit('toggle-collapse', data.id)"
      @expand-all="emit('expand-all', data.id)"
      @expand-one-level="emit('expand-one-level', data.id)"
      @expand-keep-folded="emit('expand-keep-folded', data.id)"
      @expand-tree="emit('expand-tree')"
      @expand-folded="nodeId => emit('expand-folded', {parentId: data.id, nodeId})"
    />
    <!-- RESIZE (einheitlicher Griff, nur Edit) -->
    <NodeResizeHandle
      v-if="editMode && !data.embeddedTreeId && !imageEditing"
      :active="resizing"
      @start="startResize"
      @toggle-default="toggleDefaultSize"
    />
  </div>
</template>

<script setup>
import {computed, inject, onUnmounted, ref, watch} from 'vue'
import {Handle, Position} from '@vue-flow/core'
import NodeResizeHandle from '@/components/skilltree/NodeResizeHandle.vue'
import BtnTabs from '@/components/button/BtnTabs.vue'
import {CONTENT_TYPE_ENTRIES} from '@/utils/skilltree/contentTypes'
import {nodeSizeFromData, useNodeResize} from '@/composables/useNodeResize'
import SkillOrb from "@/components/skilltree/SkillOrb.vue";
import SkillExpandMenu from '@/components/skilltree/SkillExpandMenu.vue'
import {
  DEFAULT_NODE_BADGE_PLACEMENT,
  DEFAULT_NODE_PROGRESS_MODES,
  NODE_BADGE_PLACEMENT_IDS,
  NODE_PROGRESS_MODE_IDS
} from '@/data/skilltree/progressStyles'
import {
  focusTierBadge,
  focusTierLabelFor,
  normalizeFocusTier
} from '@/data/skilltree/focusTiers'
import {
  getLevelLabels,
  MASTERY_DISPLAY_MODES,
  MASTERY_MAX,
  masteryLevelFromValue,
  masteryLevelMinValue,
  masteryThresholdsFor,
  percentFromMastery,
  XP_DISPLAY_MODES,
  XP_MAX,
  xpLevelFromValue,
  xpLevelMinValue,
  xpPercentFromValue,
  xpThresholdsFor
} from '@/utils/skilltree/skillProgress'

const props = defineProps({
  data: {
    type: Object,
    required: true
  },

  design: {
    type: Object,
    required: true
  },

  // Nur bei Test-/Vergleichs-Nodes: eigenes Design unabhängig vom Tree.
  designId: {
    type: String,
    default: ''
  },

  masteryShine: {
    type: Boolean,
    default: true
  },

  // 'bar' = klassischer 0-1000-Balken/Ring,
  // 'levels' = Stufen 0-5 (5 = gemeistert).
  masteryDisplayMode: {
    type: String,
    default: 'bar'
  },

  // Namensstil der 5 Stufen (Dreyfus/Gaming). Nur Anzeige, keine Daten.
  levelNamingStyle: {
    type: String,
    default: 'dreyfus'
  },

  // XP-Anzeige (Wissen): off/binary/percent/bar/levels.
  xpDisplayMode: {
    type: String,
    default: 'off'
  },

  // Kombinierbare Bausteine: badges/bars/milestones/frame.
  progressModes: {
    type: Array,
    default: () => [...DEFAULT_NODE_PROGRESS_MODES]
  },

  // Kreise: inline in der Node oder am Rand (halb außen).
  badgePlacement: {
    type: String,
    default: DEFAULT_NODE_BADGE_PLACEMENT
  },

  coverLayout: {
    type: Boolean,
    default: false
  },

  // Baum-Modus: default | compass | universe (bestimmt die Handles).
  treeMode: {
    type: String,
    default: 'default'
  },

  transparentMode: {
    type: Boolean,
    default: true
  },

  // Für das Einklappen von Zweigen: true = Zweig ist zu, die Node zeigt
  // dann die Anzahl der ausgeblendeten Nodes.
  collapsed: {
    type: Boolean,
    default: false
  },

  // Anzahl aller Nodes unterhalb dieses Nodes (0 = kein Zweig).
  descendantCount: {
    type: Number,
    default: 0
  },

  // true, wenn der Node den Branch isolieren darf (nicht in Mini-/Sub-Trees).
  canIsolate: {
    type: Boolean,
    default: false
  },

  // true, wenn der Node einen übergeordneten Node hat und sich daher
  // „willentlich“ in ihn einklappen kann (nicht in Mini-/Sub-Trees).
  canSelfFold: {
    type: Boolean,
    default: false
  },

  // true, wenn dieser Node als Zweig eingeklappt ist. Zusammen mit
  // `foldedDescendants` entscheidet das, ob der Chevron direkt ausklappt
  // oder das Ausklapp-Menü zeigt.
  branchCollapsed: {
    type: Boolean,
    default: false
  },

  // Willentlich zugeklappte Nodes unterhalb dieses Nodes ({id, title}).
  foldedDescendants: {
    type: Array,
    default: () => []
  },

  // true, wenn aktuell nur der Branch unter diesem Node sichtbar ist.
  isolated: {
    type: Boolean,
    default: false
  },

  // Hover-Hervorhebung: überfahrene und geöffnete Skills voll sichtbar.
  hoverHighlight: {
    type: Boolean,
    default: true
  },

  // true, solange dieser Node im Detail-Panel geöffnet ist.
  detailSelected: {
    type: Boolean,
    default: false
  },

  // Bild-Verschieben-Modus: Bild wird greifbar (Drag/Pinch/Wheel),
  // restlicher Node-Inhalt bleibt unverändert.
  imageEditing: {
    type: Boolean,
    default: false
  },

  // Auto-Modus: Änderungen sofort speichern, ohne Bestätigung.
  imageAutoSave: {
    type: Boolean,
    default: false
  },

  // Overlay-Button „Node vergrößern“ (Default aus; Doppelklick/-tap reicht).
  showNodeZoomButton: {
    type: Boolean,
    default: false
  },

  // Menüpunkt „Bild verschieben“ anbieten (im Auto-Modus nicht).
  imageEditActionVisible: {
    type: Boolean,
    default: true
  },

  // Nur im Vue-Flow-Canvas nötig: Kanten-Anker und Greifpunkte. Außerhalb
  // (z. B. großes Cover auf der Skills-Seite) würden sie einen Node-Kontext
  // erwarten, den es dort nicht gibt.
  showHandles: {
    type: Boolean,
    default: true
  },

  // Canvas-Zoom für 1:1-Resize (Maus-Delta / Zoom).
  zoom: {
    type: Number,
    default: 1
  }
})

const emit = defineEmits([
  'select',
  'select-subtree',
  'skill-orb-click',
  'duplicate-node',
  'copy-node',
  'replace-node',
  'resize',
  'delete-node',
  'toggle-collapse',
  'toggle-isolate',
  'toggle-self-collapse',
  'expand-all',
  'expand-one-level',
  'expand-keep-folded',
  'expand-tree',
  'expand-folded',
  'edit-image',
  'save-image-fit',
  'reset-image-fit',
  'finish-image-edit',
  'cycle-title'
])

// Edit-Modus kommt als Ref vom SkillTree. Dadurch reagieren die Nodes
// sofort auf den Toolbar-Umschalter, ohne dass Vue Flow neu rendern muss.
const editMode = inject('skillTreeEditMode', ref(false))
const rootRef = ref(null)

// Umwandeln-Menü: Inhalt (umschaltbar), Inhalt (fest) oder Skill.
const convertMode = ref('content')
const convertModeOptions = [
  {label: 'Inhalt', value: 'content'},
  {label: 'Inhalt fest', value: 'content-fixed'},
  {label: 'Skill', value: 'skill'}
]

const convertContentTypes = CONTENT_TYPE_ENTRIES

function convertToContent(contentType) {
  emit('replace-node', {
    id: props.data.id,
    type: 'content',
    contentType,
    contentSwitchable: convertMode.value !== 'content-fixed'
  })
}

function convertToSkill() {
  emit('replace-node', {id: props.data.id, type: 'skill'})
}

// Einheitliche Größe: ohne gespeicherte `data.size` bleibt die feste
// CSS-Größe; nach dem ersten Resize wird die Größe im Node gespeichert.
const resizableSize = computed(
  () => nodeSizeFromData(props.data, 120, 110)
)

// Mehrzeilig (wie Header-Node): Default einzeilig, Checkbox im Detail-Panel.
// Kein Title-Zeilen-Zähler mehr.

const {style: resizeStyle, resizing, startResize, toggleDefaultSize} = useNodeResize({
  enabled: () => editMode.value,
  size: resizableSize,
  rootRef,
  zoom: () => props.zoom,
  minWidth: 120,
  minHeight: 110,
  onEnd: size => emit('resize', size),
  onReset: () => emit('resize', null)
})

// Mastery-Cap des umgebenden Trees (Dance: 1000, Default 10000).
const masteryMax = inject('skillTreeMasteryMax', ref(MASTERY_MAX))
const masteryThresholds = computed(
  () => masteryThresholdsFor(masteryMax.value)
)

// Eine defekte Bild-URL darf den Node nicht kaputt machen: In dem Fall
// fällt die Darstellung wieder auf das Icon zurück.
const imageFailed = ref(false)

// Das Menü liegt in einem Portal außerhalb des Nodes – solange es offen
// ist, muss der 3-Punkte-Button sichtbar bleiben, auch wenn der Zeiger
// den Node verlässt.
const isMenuOpen = ref(false)

// Temporäre Vergrößerung (2x) zum Betrachten des Node-Bildes. Rein lokal:
// wird nicht gespeichert und beim Verlassen des Trees zurückgesetzt.
const expanded = ref(false)

const zoomLabel = computed(
  () => (expanded.value ? 'Node verkleinern' : 'Node vergrößern')
)

function toggleExpanded() {
  expanded.value = !expanded.value
}

// ─────────────────────────────────────────
// BILD-POSITION (Cover / "Bild verschieben")
// ─────────────────────────────────────────

const IMAGE_SCALE_MIN = 1
const IMAGE_SCALE_MAX = 4

// Freies Verschieben: deutlich mehr Spielraum als der Rand erlaubt,
// damit das Bild bewusst über die Node-Kante hinaus wandern kann.
const IMAGE_FREE_OFFSET_MAX = 100

const coverImageRef = ref(null)
const dragLayerRef = ref(null)
const coverImageSize = ref({width: 0, height: 0})

function syncCoverImageSize() {
  const img = coverImageRef.value

  if (!img?.naturalWidth || !img?.naturalHeight) {
    return
  }

  coverImageSize.value = {
    width: img.naturalWidth,
    height: img.naturalHeight
  }
}

/**
 * Maximaler Versatz je Achse in Prozent der Node-Fläche.
 *
 * `object-fit: contain` zeigt zunächst das ganze Bild; beim Zoomen
 * (`scale`) entsteht Überstand. Genau dieser Überstand darf verschoben
 * werden, damit beim Hineinzoomen alle Bildteile erreichbar bleiben.
 * Achsen ohne Überstand bleiben fix (kein Rand sichtbar).
 */
function imagePanLimits(scale) {
  const layer = dragLayerRef.value || coverImageRef.value?.parentElement
  const width = layer?.offsetWidth || 0
  const height = layer?.offsetHeight || 0
  const image = coverImageSize.value

  if (!width || !height || !image.width || !image.height) {
    return null
  }

  const containScale = Math.min(
    width / image.width,
    height / image.height
  )
  const paintedWidth = containScale * image.width * scale
  const paintedHeight = containScale * image.height * scale

  return {
    x: Math.max(0, ((paintedWidth - width) / (2 * width)) * 100),
    y: Math.max(0, ((paintedHeight - height) / (2 * height)) * 100)
  }
}

/**
 * Normalisiert die Bildposition:
 * - `scale` 1…4 (1 = zeigt das ganze Bild wie `object-fit: contain`)
 * - `x`/`y` in Prozent der Bildfläche. Standardmäßig begrenzt auf den
 *   Bereich, in dem das Bild den Node noch vollständig bedeckt –
 *   formatangepasst je Achse.
 * - `free` hebt diese Grenze auf: Das Bild darf über den Rand hinaus.
 */
function normalizeImageFit(fit) {
  const scale = Math.min(
    IMAGE_SCALE_MAX,
    Math.max(IMAGE_SCALE_MIN, Number(fit?.scale) || 1)
  )
  const free = fit?.free === true
  const limits = free ? null : imagePanLimits(scale)
  const fallback = free ? IMAGE_FREE_OFFSET_MAX : (scale - 1) * 50
  const maxX = limits ? limits.x : fallback
  const maxY = limits ? limits.y : fallback

  return {
    scale,
    x: Math.min(maxX, Math.max(-maxX, Number(fit?.x) || 0)),
    y: Math.min(maxY, Math.max(-maxY, Number(fit?.y) || 0)),
    free
  }
}

// Lokaler Stand während des Verschiebens; gespeichert wird erst beim
// Bestätigen über den Check-Button.
const localImageFit = ref(normalizeImageFit(props.data.imageFit))

// Freies Verschieben ist nur eine Bearbeitungs-Option; gespeichert wird
// sie zusammen mit der Position, damit der Ausschnitt reproduzierbar bleibt.
const freeImagePan = computed(() => localImageFit.value.free === true)

function toggleFreeImagePan() {
  localImageFit.value = normalizeImageFit({
    ...localImageFit.value,
    free: !freeImagePan.value
  })
}

const imagePointers = new Map()
let imageDrag = null
let imagePinch = null
let imageSaveTimer = null

function resetImageGesture() {
  imagePointers.clear()
  imageDrag = null
  imagePinch = null
}

/**
 * Auto-Modus: Position sofort in den Node schreiben, ohne „übernehmen“.
 * Im Menü-Modus bleibt das Speichern beim Bestätigen.
 */
function persistImageFit() {
  if (!props.imageAutoSave) {
    return
  }

  clearTimeout(imageSaveTimer)
  imageSaveTimer = null

  emit(
    'save-image-fit',
    props.data.id,
    {...normalizeImageFit(localImageFit.value)}
  )
}

function scheduleImagePersist() {
  if (!props.imageAutoSave) {
    return
  }

  clearTimeout(imageSaveTimer)
  imageSaveTimer = setTimeout(persistImageFit, 150)
}

watch(
  () => props.imageEditing,
  editing => {
    if (!editing) {
      // Auto-Modi: letzten Stand beim Verlassen des Edit-Modus sichern.
      if (props.imageAutoSave && props.data?.image) {
        persistImageFit()
      }

      resetImageGesture()

      return
    }

    localImageFit.value = normalizeImageFit(props.data.imageFit)
    resetImageGesture()
  }
)

// Bei aktivem "Bild-Cover", im Bearbeitungsmodus und bei gespeicherter
// Position wird das Bild als Hintergrund gerendert.
const imageCover = computed(
  () => props.coverLayout || props.imageEditing || Boolean(props.data.imageFit)
)

const imageFit = computed(() => (
  normalizeImageFit(
    props.imageEditing
      ? localImageFit.value
      : props.data.imageFit
  )
))

// Nach dem Bild-Load stehen die echten Maße fest: bestehende Offsets auf
// die formatangepassten Grenzen zurückholen, damit kein Rand aufblitzt.
watch(coverImageSize, () => {
  if (props.imageEditing) {
    localImageFit.value = normalizeImageFit(localImageFit.value)
  }
})

const coverImageStyle = computed(() => ({
  transform: `translate(${imageFit.value.x}%, ${imageFit.value.y}%) ` +
    `scale(${imageFit.value.scale})`
}))

function pointerDistance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

function handleImagePointerDown(event) {
  if (!props.imageEditing) {
    return
  }

  // Nur eingreifen, wenn das Bild überhaupt verschoben werden kann
  // (gezoomt oder freies Verschieben). Bei Scale 1 ohne Überstand wäre ein
  // Bild-Drag wirkungslos und würde sonst Klick/Drag des Nodes blockieren.
  const limits = localImageFit.value.free
    ? null
    : imagePanLimits(localImageFit.value.scale)
  const canPan = localImageFit.value.free ||
    Boolean(limits && (limits.x > 0.01 || limits.y > 0.01))

  if (!canPan) {
    return
  }

  event.preventDefault()
  event.stopPropagation()

  event.currentTarget?.setPointerCapture?.(event.pointerId)

  imagePointers.set(event.pointerId, {
    x: event.clientX,
    y: event.clientY
  })

  if (imagePointers.size === 1) {
    imageDrag = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      fit: {...localImageFit.value}
    }
    imagePinch = null

    return
  }

  if (imagePointers.size === 2) {
    imageDrag = null
    imagePinch = {
      distance: pointerDistance(...imagePointers.values()),
      fit: {...localImageFit.value}
    }
  }
}

function handleImagePointerMove(event) {
  if (!props.imageEditing || !imagePointers.has(event.pointerId)) {
    return
  }

  event.preventDefault()

  imagePointers.set(event.pointerId, {
    x: event.clientX,
    y: event.clientY
  })

  // Zwei Finger: Pinch-Zoom um die Node-Mitte.
  if (imagePointers.size >= 2 && imagePinch) {
    const [a, b] = [...imagePointers.values()]
    const distance = pointerDistance(a, b)

    if (imagePinch.distance > 0) {
      localImageFit.value = normalizeImageFit({
        ...imagePinch.fit,
        scale: imagePinch.fit.scale * (distance / imagePinch.distance)
      })
    }

    return
  }

  if (!imageDrag || imageDrag.pointerId !== event.pointerId) {
    return
  }

  // Die Bildposition rechnet in Prozent der unskalierten Node-Fläche.
  // `offsetWidth`/`offsetHeight` ignorieren den Vue-Flow-Zoom, damit sich
  // das Bild bei jedem Zoom direkt am Zeiger bewegt (`getBoundingClientRect`
  // wäre um den Zoomfaktor größer und der Drag dadurch träge).
  const width = event.currentTarget?.offsetWidth
  const height = event.currentTarget?.offsetHeight

  if (!width || !height) {
    return
  }

  localImageFit.value = normalizeImageFit({
    ...imageDrag.fit,
    x: imageDrag.fit.x +
      ((event.clientX - imageDrag.startX) / width) * 100,
    y: imageDrag.fit.y +
      ((event.clientY - imageDrag.startY) / height) * 100
  })
}

function handleImagePointerUp(event) {
  imagePointers.delete(event.pointerId)

  event.currentTarget?.releasePointerCapture?.(event.pointerId)

  if (imagePointers.size < 2) {
    imagePinch = null
  }

  if (imagePointers.size === 0) {
    imageDrag = null

    // Drag/Pinch beendet → im Auto-Modus direkt speichern.
    persistImageFit()
  }
}

function handleImageWheel(event) {
  if (!props.imageEditing) {
    return
  }

  const factor = Math.exp(-event.deltaY * 0.0015)

  localImageFit.value = normalizeImageFit({
    ...localImageFit.value,
    scale: localImageFit.value.scale * factor
  })

  scheduleImagePersist()
}

function finishImageEdit() {
  emit(
    'finish-image-edit',
    props.data.id,
    {...normalizeImageFit(localImageFit.value)}
  )
}


watch(
  () => props.data.image,
  () => {
    imageFailed.value = false
  }
)

const showImage = computed(
  () => Boolean(props.data.image) && !imageFailed.value
)

const masteryProgress = computed(() => {
  return Math.max(
    0,
    Math.min(
      100,
      percentFromMastery(props.data.mastery, masteryMax.value)
    )
  )
})

// Kleiner Schub, wenn Mastery/XP durch Tracking steigen.
const progressBump = ref(false)
let progressBumpTimer = null

function triggerProgressBump() {
  progressBump.value = false

  requestAnimationFrame(() => {
    progressBump.value = true

    clearTimeout(progressBumpTimer)
    progressBumpTimer = setTimeout(() => {
      progressBump.value = false
    }, 640)
  })
}

watch(
  () => [
    Number(props.data?.mastery) || 0,
    Number(props.data?.xp) || 0
  ],
  ([mastery, xp], [previousMastery, previousXp]) => {
    if (mastery > previousMastery || xp > previousXp) {
      triggerProgressBump()
    }
  }
)

onUnmounted(() => {
  clearTimeout(progressBumpTimer)
  clearTimeout(imageSaveTimer)
})

// Stufen-Anzeige: 0-5. Level 0 hat noch keinen Meilenstein erreicht und
// zeigt bewusst keine Zahl am Node; ab Level 1 erscheint der Badge.
const masteryDisplay = computed(
  () => (MASTERY_DISPLAY_MODES.includes(props.masteryDisplayMode)
    ? props.masteryDisplayMode
    : 'bar')
)

const masteryPercent = computed(
  () => percentFromMastery(props.data?.mastery ?? 0, masteryMax.value)
)

// Volle Mastery = gemeistert – unabhängig davon, ob der Skill gerade
// eingeschaltet ist. Dadurch bleibt der Gold-Look auch im Zustand „aus“.
const masteryComplete = computed(
  () => (Number(props.data?.mastery) || 0) >= masteryMax.value
)

const masteryIsLearned = computed(
  () => props.data?.state === 'active' || props.data?.state === 'mastered'
)

const masteryLevel = computed(
  () => masteryLevelFromValue(
    props.data?.mastery ?? 0,
    masteryThresholds.value
  )
)

const masteryLevelLabel = computed(
  () => getLevelLabels(props.levelNamingStyle)[masteryLevel.value - 1] ?? ''
)

// XP (Wissen) ist eine eigene Achse: gleiche Level-Logik, eigene Farbe
// und eigene Badge-Position, damit Mastery und XP gleichzeitig lesbar
// bleiben.
const xpDisplay = computed(
  () => (XP_DISPLAY_MODES.includes(props.xpDisplayMode)
    ? props.xpDisplayMode
    : 'off')
)

const xpMax = inject('skillTreeXpMax', ref(XP_MAX))
const xpThresholds = computed(() => xpThresholdsFor(xpMax.value))

const xpValue = computed(() => {
  const numeric = Number(props.data?.xp) || 0

  return Math.max(0, Math.min(xpMax.value, numeric))
})

const xpProgress = computed(() => (xpValue.value / xpMax.value) * 100)

const xpPercent = computed(
  () => xpPercentFromValue(xpValue.value, xpMax.value)
)

const xpLevel = computed(
  () => xpLevelFromValue(xpValue.value, xpThresholds.value)
)

const xpLevelLabel = computed(
  () => getLevelLabels(props.levelNamingStyle)[xpLevel.value - 1] ?? ''
)

const xpIsPresent = computed(() => xpValue.value > 0)

/**
 * Fortschritt innerhalb der aktuellen Stufe (0–100), unabhängig von der
 * Gesamt-Skala. Level 5 läuft bis `maxValue`.
 */
function levelFillPercent(value, level, minValue, maxValue) {
  const start = minValue(level)
  const next = level >= 5 ? maxValue : minValue(level + 1)

  if (next <= start) {
    return 100
  }

  return Math.max(
    0,
    Math.min(100, Math.round(((Number(value) - start) / (next - start)) * 100))
  )
}

const masteryLevelFill = computed(() => levelFillPercent(
  Number(props.data?.mastery) || 0,
  masteryLevel.value,
  level => masteryLevelMinValue(level, masteryThresholds.value),
  masteryMax.value
))

const xpLevelFill = computed(() => levelFillPercent(
  xpValue.value,
  xpLevel.value,
  level => xpLevelMinValue(level, xpThresholds.value),
  xpMax.value
))

// ─────────────────────────────────────────
// NODE-LAYOUT (Border-Stil ist getrennt)
// ─────────────────────────────────────────

// Vier kombinierbare Bausteine. Eine leere Auswahl ist gültig.
const activeProgressModes = computed(() => {
  const source = Array.isArray(props.progressModes)
    ? props.progressModes
    : []
  const selected = new Set(
    source.filter(id => NODE_PROGRESS_MODE_IDS.includes(id))
  )

  return selected
})

const showBadges = computed(
  () => activeProgressModes.value.has('badges')
)

const showBars = computed(
  () => activeProgressModes.value.has('bars')
)

const showMilestones = computed(
  () => activeProgressModes.value.has('milestones')
)

const showFrame = computed(
  () => activeProgressModes.value.has('frame')
)

const resolvedBadgePlacement = computed(
  () => (NODE_BADGE_PLACEMENT_IDS.includes(props.badgePlacement)
    ? props.badgePlacement
    : DEFAULT_NODE_BADGE_PLACEMENT)
)

const badgesAtBorder = computed(
  () => showBadges.value && resolvedBadgePlacement.value === 'border'
)

// Balken gelten für `bar` und `levels`; Prozent bleibt beim Kreis.
// 5 Striche nur für `levels`.

const showMasteryBar = computed(
  () => showBars.value &&
    ['bar', 'levels', 'percent'].includes(masteryDisplay.value)
)

const showMasterySegments = computed(
  () => showMilestones.value && masteryDisplay.value === 'levels'
)

const showMasteryRing = computed(
  () => showFrame.value &&
    ['bar', 'levels', 'percent'].includes(masteryDisplay.value)
)

const showMasteryLevelBadge = computed(
  () => showBadges.value && masteryDisplay.value === 'levels'
)

const showMasteryPercentBadge = computed(
  () => showBadges.value &&
    ['bar', 'percent'].includes(masteryDisplay.value)
)

const showMasteryBinaryBadge = computed(
  () => showBadges.value &&
    masteryDisplay.value === 'binary' &&
    masteryIsLearned.value
)

const showXpBar = computed(
  () => showBars.value && ['bar', 'levels', 'percent'].includes(xpDisplay.value)
)

const showXpSegments = computed(
  () => showMilestones.value && xpDisplay.value === 'levels'
)

const showXpRing = computed(
  () => showFrame.value &&
    ['bar', 'levels', 'percent'].includes(xpDisplay.value)
)

const showXpLevelBadge = computed(
  () => showBadges.value && xpDisplay.value === 'levels'
)

const showXpPercentBadge = computed(
  () => showBadges.value && ['bar', 'percent'].includes(xpDisplay.value)
)

const showXpBinaryBadge = computed(
  () => showBadges.value &&
    xpDisplay.value === 'binary' &&
    xpIsPresent.value
)

const showMasteryStack = computed(
  () => showMasteryBar.value || showMasterySegments.value
)

const showXpStack = computed(
  () => showXpBar.value || showXpSegments.value
)

const hasStackProgress = computed(
  () => showMasteryStack.value || showXpStack.value
)

const focusTier = computed(() => normalizeFocusTier(props.data?.focusTier))

// Anzeige: Q (Hauptpfad), F1, F2, F3. Der gespeicherte Wert bleibt
// unverändert (4 = Hauptpfad, 3 = stärkster Fokus, siehe Highlight-Logik).
const focusTierBadgeText = computed(() => focusTierBadge(focusTier.value))
const focusTierLabelText = computed(
  () => focusTierLabelFor(focusTier.value)
)

// ─────────────────────────────────────────
// GLOW-RINGE
// ─────────────────────────────────────────

/*
 * Der Ring beginnt bei 12 Uhr (oben mittig) und läuft im Uhrzeigersinn
 * einmal herum. `pathLength="100"` normalisiert die Länge, damit die
 * Prozent-Dasharrays unabhängig von der Ringgröße funktionieren.
 *
 * Form und Strichstärke kommen aus dem Border-Stil (`design.ring`):
 * Modern folgt dem 16px-Radius, Arcane bleibt eckig, Fantasy wird
 * eckig und dicker, damit der 10px-Rahmen den Ring nicht schluckt.
 */
const ringConfig = computed(() => {
  const ring = props.design?.ring
  const numeric = value => Number.isFinite(Number(value))

  return {
    inset: numeric(ring?.inset) ? Number(ring.inset) : 2,
    radius: numeric(ring?.radius) ? Number(ring.radius) : 2,
    strokeWidth: numeric(ring?.strokeWidth)
      ? Number(ring.strokeWidth)
      : 3
  }
})

function roundedRingPath(inset, radius) {
  const max = 100 - inset
  const r = Math.max(0, Math.min(radius, (max - inset) / 2))
  const corner = inset + r

  return `M 50 ${inset} H ${max - r} A ${r} ${r} 0 0 1 ${max} ${corner} ` +
    `V ${max - r} A ${r} ${r} 0 0 1 ${max - r} ${max} ` +
    `H ${corner} A ${r} ${r} 0 0 1 ${inset} ${max - r} ` +
    `V ${corner} A ${r} ${r} 0 0 1 ${corner} ${inset} H 50`
}

const masteryRingPath = computed(
  () => roundedRingPath(
    ringConfig.value.inset,
    ringConfig.value.radius
  )
)

const masteryRingPathB = computed(
  () => roundedRingPath(
    ringConfig.value.inset + 1,
    Math.max(1, ringConfig.value.radius - 1)
  )
)

const masteryRingPathC = computed(
  () => roundedRingPath(
    ringConfig.value.inset + 1.5,
    Math.max(0.75, ringConfig.value.radius - 1.25)
  )
)

// XP-Ring außen um den Mastery-Ring: gleiche Form, etwas größerer Radius.
const xpRingPath = computed(
  () => roundedRingPath(0, ringConfig.value.radius + 1)
)

const xpRingStrokeWidth = computed(
  () => Math.max(1, ringConfig.value.strokeWidth - 1.5)
)

// Einklappen nur im Haupt-Tree: eingebettete Sub-Trees sind read-only
// und folgen ihrer Karte.
const canCollapse = computed(
  () => props.descendantCount > 0 && !props.data.embeddedTreeId
)

// Einzige Hover-Wahrheit für die Chevrons: Pointer-Events statt CSS-:hover.
// Nur echte Maus zählt (Touch/Stift nicht), damit Android nichts „kleben“
// lässt. Der untere Chevron bleibt zusätzlich sichtbar, solange der Zweig
// zugeklappt ist (dann mit Anzahl); der obere nur bei Auswahl/Hover bzw.
// aktiver Isolation.
const pointerHover = ref(false)

const collapseReveal = computed(
  () => pointerHover.value || props.detailSelected || props.collapsed
)

const isolateReveal = computed(
  () => pointerHover.value || props.detailSelected || props.isolated
)

let orbPointerHover = false

function handlePointerEnter(event) {
  pointerHover.value = event?.pointerType === 'mouse' && !orbPointerHover
}

function handlePointerLeave() {
  orbPointerHover = false
  pointerHover.value = false
}

function handleOrbPointerEnter(event) {
  if (event?.pointerType !== 'mouse') {
    return
  }

  // Orb-Hover ist kein Node-Hover (Glow, Reveals, Hover-Highlight aus).
  orbPointerHover = true
  pointerHover.value = false
}

function handleOrbPointerLeave(event) {
  if (event?.pointerType !== 'mouse') {
    return
  }

  orbPointerHover = false
  const related = event?.relatedTarget

  // Zurück auf den Node: Hover wieder aktiv; nach außen: aus.
  pointerHover.value = Boolean(related && rootRef.value?.contains?.(related))
}

function handlePointerDown(event) {
  lastPointerType = event?.pointerType || 'mouse'

  // Jeder neue Pointerdown im Node bricht einen noch wartenden Doppelklick-
  // Zoom ab (der dritte Klick bzw. Drag soll nicht vom alten Timer überholt
  // werden); die Zähler bleiben für die Triple-Erkennung im Click erhalten.
  if (pendingZoomTimer) {
    const windowMs = lastPointerType === 'mouse'
      ? MULTI_CLICK_WINDOW_MS
      : TOUCH_TAP_WINDOW_MS

    cancelPendingZoomTimer()
    scheduleSequenceExpiry(windowMs)
  }

  // Touch/Pen: Hover sofort aus, damit nichts bis zum nächsten Event bleibt.
  if (event?.pointerType !== 'mouse') {
    pointerHover.value = false
  }

  if (event?.pointerType !== 'mouse' && !isNodeControl(event?.target)) {
    nodeTapStart = {
      x: event.clientX,
      y: event.clientY,
      time: Date.now()
    }
  }
}

// Doppelklick/-tap auf den Node = 2×-Ansicht (ersetzt den Overlay-Button).
function isNodeControl(target) {
  return Boolean(target?.closest?.(
    'button, .q-btn, input, textarea, select, [contenteditable="true"], ' +
    '.q-menu, .skill-node__menu, .node-resize-handle, .vue-flow__handle, ' +
    '.skill-node__title--cyclable'
  ))
}

const MULTI_CLICK_WINDOW_MS = 300
const TOUCH_TAP_WINDOW_MS = 350
const TOUCH_TRIPLE_CLICK_SUPPRESS_MS = 120

let nodeTapStart = null
let lastPointerType = 'mouse'
let mouseClickCount = 0
let lastMouseClickAt = 0
let touchTapCount = 0
let lastTapAt = 0
let pendingZoomTimer = null
let sequenceResetTimer = null
let suppressTouchClickUntil = 0

function armOutsidePointerCancel() {
  document.addEventListener('pointerdown', handleOutsidePointerCancel, true)
}

function disarmOutsidePointerCancel() {
  document.removeEventListener('pointerdown', handleOutsidePointerCancel, true)
}

function cancelPendingZoomTimer() {
  if (!pendingZoomTimer) {
    return
  }

  clearTimeout(pendingZoomTimer)
  pendingZoomTimer = null
}

function cancelSequenceResetTimer() {
  if (!sequenceResetTimer) {
    return
  }

  clearTimeout(sequenceResetTimer)
  sequenceResetTimer = null
}

function resetClickCounts() {
  mouseClickCount = 0
  lastMouseClickAt = 0
  touchTapCount = 0
  lastTapAt = 0
  nodeTapStart = null
}

function clearClickSequence() {
  cancelPendingZoomTimer()
  cancelSequenceResetTimer()
  disarmOutsidePointerCancel()
  resetClickCounts()
}

function handleOutsidePointerCancel(event) {
  // Klick außerhalb dieses Nodes beendet eine laufende Klick-/Tap-Sequenz
  // (sonst würde z. B. ein später Klick auf A als Doppelklick zu A zählen).
  if (rootRef.value?.contains?.(event.target)) {
    return
  }

  clearClickSequence()
}

function scheduleSequenceExpiry(delay) {
  cancelSequenceResetTimer()
  armOutsidePointerCancel()

  sequenceResetTimer = setTimeout(() => {
    sequenceResetTimer = null

    if (pendingZoomTimer) {
      return
    }

    resetClickCounts()
    disarmOutsidePointerCancel()
  }, delay)
}

function schedulePendingZoom(delay) {
  cancelSequenceResetTimer()
  cancelPendingZoomTimer()
  armOutsidePointerCancel()

  pendingZoomTimer = setTimeout(() => {
    pendingZoomTimer = null
    disarmOutsidePointerCancel()
    resetClickCounts()

    if (props.showHandles && !props.data?.embeddedTreeId) {
      toggleExpanded()
    }
  }, delay)
}

function handleNodeDoubleClick(event) {
  if (
    !props.showHandles ||
    isNodeControl(event?.target) ||
    props.data?.embeddedTreeId
  ) {
    return
  }

  // Reguläre Node-Doppelklicks laufen bereits über die Klick-Sequenz
  // (300 ms Verzögerung wegen möglichem Triple-Click). Dieser Fallback
  // deckt nur Klicks ab, deren Click-Event nicht am Node-Root ankommt,
  // z. B. den Titel ohne Titel-Varianten.
  if (!pendingZoomTimer && mouseClickCount === 0 && touchTapCount === 0) {
    schedulePendingZoom(MULTI_CLICK_WINDOW_MS)
  }
}

function handleNodePointerUp(event) {
  if (!props.showHandles || event?.pointerType === 'mouse' || isNodeControl(event?.target)) {
    return
  }

  const start = nodeTapStart
  nodeTapStart = null

  if (!start || Math.hypot(event.clientX - start.x, event.clientY - start.y) > 12) {
    return
  }

  const now = Date.now()
  const isSameSequence =
    touchTapCount > 0 &&
    now - lastTapAt <= TOUCH_TAP_WINDOW_MS

  touchTapCount = isSameSequence ? touchTapCount + 1 : 1
  lastTapAt = now

  if (touchTapCount === 2) {
    schedulePendingZoom(TOUCH_TAP_WINDOW_MS)
    return
  }

  if (touchTapCount >= 3) {
    clearClickSequence()
    suppressTouchClickUntil = now + TOUCH_TRIPLE_CLICK_SUPPRESS_MS
    emit('select-subtree', props.data.id)
    return
  }

  scheduleSequenceExpiry(TOUCH_TAP_WINDOW_MS)
}

const collapseButtonRef = ref(null)
const expandMenuRef = ref(null)
const collapseButtonEl = computed(
  () => collapseButtonRef.value?.$el ?? undefined
)

const collapseLabel = computed(() => {
  const count = props.descendantCount
  const unit = count === 1 ? 'Node' : 'Nodes'

  return props.collapsed
    ? `${count} ${unit} ausgeblendet – Zweig ausklappen`
    : `Von unten einklappen (Zweig, ${count} ${unit})`
})

let collapseClickTimer = null
let lastDirectToggleAt = 0

/**
 * Menü nur beim Ausklappen: Ist der Zweig offen, klappt ein Klick direkt
 * ein (kein Menü mit nur einem Befehl). Ist er eingeklappt, öffnet ein
 * Klick das Ausklapp-Menü; Doppelklick/-tap schaltet direkt um.
 */
function handleCollapseClick() {
  // Ohne echten Zweig gibt es kein Menü (kein Chevron im DOM).
  if (!canCollapse.value) {
    return
  }

  if (!props.collapsed) {
    const now = Date.now()

    if (now - lastDirectToggleAt > 300) {
      lastDirectToggleAt = now
      emit('toggle-collapse', props.data.id)
    }

    return
  }

  if (collapseClickTimer) {
    clearTimeout(collapseClickTimer)
    collapseClickTimer = null
    emit('toggle-collapse', props.data.id)
    return
  }

  collapseClickTimer = setTimeout(() => {
    collapseClickTimer = null
    expandMenuRef.value?.openMenu()
  }, 260)
}

onUnmounted(() => {
  clearTimeout(collapseClickTimer)
  collapseClickTimer = null
  cancelSequenceResetTimer()
  cancelPendingZoomTimer()
  disarmOutsidePointerCancel()
})

const isolateLabel = computed(() => props.isolated
  ? 'Baum wieder ausklappen'
  : 'Von oben einklappen (Baum)'
)

function handleIsolateClick() {
  emit('toggle-isolate', props.data.id)
}

const selfFoldLabel = computed(
  () => 'Diesen Skill am übergeordneten Node einklappen'
)

function handleSelfFoldClick() {
  emit('toggle-self-collapse', props.data.id)
}

/*
 * Nur acht Partikel.
 *
 * Die unterschiedlichen Werte sorgen dafür,
 * dass sie nicht synchron wirken.
 */
const sparkParticles = [
  {
    duration: '4.1s',
    delay: '-0.8s',
    twinkle: '2.7s'
  },
  {
    duration: '5.3s',
    delay: '-3.1s',
    twinkle: '3.4s'
  },
  {
    duration: '3.7s',
    delay: '-1.9s',
    twinkle: '2.3s'
  },
  {
    duration: '4.8s',
    delay: '-4.2s',
    twinkle: '3.8s'
  },
  {
    duration: '6.1s',
    delay: '-2.6s',
    twinkle: '4.1s'
  },
  {
    duration: '4.4s',
    delay: '-0.3s',
    twinkle: '2.9s'
  },
  {
    duration: '5.7s',
    delay: '-4.8s',
    twinkle: '3.6s'
  },
  {
    duration: '3.9s',
    delay: '-2.1s',
    twinkle: '2.5s'
  }
]

const hasTitleVariants = computed(
  () => (Number(props.data?.titleCycleCount) || 0) > 1
)

function handleTitleClick(event) {
  // Titel-Overlay ist eine eigene Fläche: Klick wählt den Node nicht aus
  // (nur der Node selbst selektiert), cycled aber bei Varianten die Titel.
  event?.stopPropagation?.()

  if (!hasTitleVariants.value) {
    return
  }

  emit('cycle-title', props.data.id)
}

const handleClick = (event) => {
  // Ein Node-Klick schließt ein eventuell noch offenes Ausklapp-Menü –
  // sonst schwebt der Stand des vorherigen Nodes über der Auswahl.
  expandMenuRef.value?.closeMenu?.()

  if (lastPointerType === 'mouse') {
    const now = Date.now()
    const isSameSequence =
      mouseClickCount > 0 &&
      now - lastMouseClickAt <= MULTI_CLICK_WINDOW_MS

    mouseClickCount = isSameSequence ? mouseClickCount + 1 : 1
    lastMouseClickAt = now

    if (mouseClickCount === 2) {
      emit('select', props.data.id, event)
      schedulePendingZoom(MULTI_CLICK_WINDOW_MS)
      return
    }

    if (mouseClickCount >= 3) {
      clearClickSequence()
      emit('select', props.data.id, event)
      emit('select-subtree', props.data.id)
      return
    }

    scheduleSequenceExpiry(MULTI_CLICK_WINDOW_MS)
  } else if (Date.now() <= suppressTouchClickUntil) {
    // Der dritte Tap hat die Mehrfachauswahl bereits ausgelöst; der
    // nachlaufende native Click darf sie nicht wieder auf den Root reduzieren.
    suppressTouchClickUntil = 0
    return
  }

  emit('select', props.data.id, event)
}

// HANDLE SKILL ORB CLICK
const handleSkillOrbClick = () => {
  // Der Orb schaltet nur den Skill-Zustand (an/aus) und selektiert den
  // Node nicht. Der Orb stoppt die Propagation zum Node-Klick selbst.
  emit('skill-orb-click', props.data.id)
}

const stateLabel = computed(() => {
  if (props.data.state === 'locked') {
    return 'Gesperrt'
  }

  // Gleiche Logik wie der Status-Chip im Detail-Panel: AN/AUS ist die
  // Nutzer-Entscheidung, „gemeistert“ hängt an der vollen Mastery.
  const isOn = props.data.state === 'active' ||
    props.data.state === 'mastered'

  if (masteryComplete.value) {
    return isOn ? 'Gemeistert (AN)' : 'Gemeistert (AUS)'
  }

  return isOn ? 'Aktiv (AN)' : 'Verfügbar (AUS)'
})
</script>

<style scoped lang="scss">
/* Kurzer Fortschritts-Schub beim Tracking (Mastery/XP steigt). */
.skill-node--progress-bump {
  // Der kurze Schub bleibt zentriert; die Basis-Origin des Nodes ist
  // top-left (2x-Ansicht).
  transform-origin: center;

  animation: skill-node-progress-bump 640ms cubic-bezier(0.2, 0.8, 0.3, 1);
}

@keyframes skill-node-progress-bump {
  0% {
    transform: scale(1);
  }

  28% {
    transform: scale(1.045);
  }

  60% {
    transform: scale(0.995);
  }

  100% {
    transform: scale(1);
  }
}

.skill-node {
  position: relative;

  // Zoom-Mitwachsen (Tree-Setting): skaliert nur den Node-Inhalt, nicht
  // das Layout. 1 = aus / Basisgröße.
  scale: var(--node-growth-scale, 1);
  transform-origin: center;
  // Rahmen-Akzent (Border, Ring, Ornamente). Bei "mastered" wird das
  // auf Gold gesetzt – die Rarity-Farbe (--skill-node-rarity-color)
  // bleibt erhalten, damit der Orb die Rarity weiter anzeigt.
  --skill-node-frame-color: var(--skill-node-rarity-color);

  // Fokus-Stufen (Phase 2): multipliziert sich mit der State-Dämpfung.
  --skill-node-focus-opacity: 1;
  --skill-node-focus-glow: 0 0 0 transparent;

  // Glow-Farbe für Icon/Emblem im Node (Bild-Cover und Icon gleich).
  --skill-node-icon-glow: var(--skill-node-rarity-color);
  --skill-node-icon-glow-blur: 3px;

  // Dämpfung inaktiver Zustände (Settings: off/soft/normal/strong).
  --dim-available-opacity: 0.5;
  --dim-locked-opacity: 0.2;
  --dim-solid-opacity: 0.45;
  --dim-mastered-opacity: 0.55;
  --dim-available-filter: grayscale(1);
  --dim-locked-filter: grayscale(1);
  --dim-solid-filter: grayscale(0.8);
  --dim-mastered-filter: saturate(0.55) brightness(0.85);

  min-width: 160px;
  padding: 16px;

  border: var(--skill-node-border-width) var(--skill-node-border-style) var(--skill-node-frame-color);

  border-radius: var(--skill-node-radius);

  background: var(--skill-node-background);
  color: #222;

  text-align: center;

  opacity: calc(
    var(--skill-node-state-opacity, 1) * var(--skill-node-focus-opacity)
  );

  box-shadow: var(--skill-node-focus-glow),
  var(--skill-node-glow),
  var(--skill-node-shadow);

  overflow: visible !important;

  // 2x-Ansicht wächst mittig aus der Node heraus (Ursprung Zentrum).
  transform-origin: center;

  transition: transform 0.2s ease,
  box-shadow 0.2s ease,
  border-color 0.2s ease,
  opacity 0.2s ease,
  filter 0.2s ease;

  // Inset-Kante auf eigener Fläche: über dem Hintergrund, unter dem
  // Inhalt. Cover-Nodes nutzen Bild-/Icon-Ebene (siehe designs.css).
  &::before {
    content: '';

    position: absolute;
    inset: 0;
    z-index: -1;

    border-radius: inherit;

    box-shadow: var(--skill-node-inner-border);

    pointer-events: none;
  }

  // Nur wenn eine echte Bild-/Icon-Ebene existiert, übernimmt diese den
  // Inset (designs.css). Ohne Inhalt bleibt ::before sichtbar, damit das
  // Fullbody-Overlay unabhängig vom Node-Inhalt gemalt wird.
  &--cover-layout:has(.skill-node__cover-image)::before,
  &--cover-layout:has(.skill-node__cover-icon)::before,
  &--has-cover-image::before {
    display: none;
  }

  // Hover-Glow: eigener Layer in der Node-/Rarity-Farbe. Der Box-Shadow
  // bleibt in beiden Zuständen identisch; nur Opacity + Scale blenden –
  // dadurch fadet der Glow gleichmäßig, ohne Farb-/Blur-Interpolation.
  //
  // Bewusst NUR der weiche Halo, kein harter 1-px-Ring: Der Ring lag direkt
  // auf der Außenkante und ließ den gedämpften Rahmen (38 %/20 % im
  // Cover-Layout) wieder vollfarbig wirken – der Glow darf den Rahmen nicht
  // überschreiben.
  &__hover-glow {
    position: absolute;
    inset: calc(-1 * var(--skill-node-border-width));
    z-index: 0;

    border-radius: inherit;

    opacity: 0;
    transform: scale(0.96);
    transform-origin: center;

    box-shadow:
      0 0 20px 5px color-mix(in srgb, var(--skill-node-frame-color) 45%, transparent);

    pointer-events: none;

    transition: opacity 0.2s ease, transform 0.2s ease;
  }

  &--pointer-hover &__hover-glow {
    opacity: 1;
    transform: scale(1);
  }

  @media (prefers-reduced-motion: reduce) {
    &__hover-glow {
      transition: none;
    }
  }

  // ─────────────────────────────────────────
  // FOKUS-STUFE
  // ─────────────────────────────────────────

  &__focus-badge {
    position: absolute;
    top: -8px;
    right: -8px;
    z-index: 6;

    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 2px;

    min-width: 20px;
    height: 18px;
    padding: 0 4px;

    border: 1px solid currentColor;
    border-radius: 999px;

    background: #111827;
    color: #67e8f9;

    font-size: 9px;
    font-weight: 800;
    line-height: 1;

    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.45);

    pointer-events: none;

    // Icon und Ziffer auf dieselbe optische Mitte ziehen: Das Icon hat
    // eine 1-em-Box, die Ziffer eine 9-px-Zeile. Beide als Block-Kinder
    // im Flex-Container verhindern Baseline-Versätze.
    :deep(.q-icon) {
      display: block;
      line-height: 1;

      // Optischer Ausgleich: Das Ziel-Glyph sitzt in seiner Em-Box etwas
      // hoch – nur das Icon, nicht das Badge, minimal nach unten.
      transform: translateY(0.5px);
    }

    > span {
      display: flex;
      align-items: center;
      height: 1em;
      line-height: 1;
    }
  }

  // F3 „Beobachten": leiser Schimmer in der Fokusfarbe.
  &__focus-badge--1 {
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.45),
    0 0 5px color-mix(in srgb, currentColor 35%, transparent);
  }

  // F2 „Sekundärer Fokus": mittlerer Glow.
  &__focus-badge--2 {
    color: #fbbf24;

    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.45),
    0 0 7px color-mix(in srgb, currentColor 50%, transparent);
  }

  // F1 „Primärer Fokus": kräftigster Glow (zwei Lagen).
  &__focus-badge--3 {
    color: #f9a8d4;

    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.45),
    0 0 10px color-mix(in srgb, currentColor 70%, transparent),
    0 0 20px color-mix(in srgb, currentColor 35%, transparent);
  }

  // Q „Hauptpfad": eigene Farbe, stärkster Glow.
  &__focus-badge--4 {
    color: #a78bfa;

    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.45),
    0 0 12px color-mix(in srgb, currentColor 75%, transparent),
    0 0 24px color-mix(in srgb, currentColor 40%, transparent);
  }

  // XP-STUFE (Modus "Stufen")
  &__level-badge {
    --badge-fill: 0%;
    --badge-tone: var(--skill-node-frame-color, #7c3aed);

    position: absolute;
    left: 8px;
    bottom: 8px;
    z-index: 6;

    display: flex;
    align-items: center;
    justify-content: center;

    width: 22px;
    height: 22px;

    border: 1px solid currentColor;
    border-radius: 50%;

    // Wasserstand: der Pegel zeigt den Fortschritt in der aktuellen Stufe.
    background:
      linear-gradient(
        to top,
        color-mix(in srgb, var(--badge-tone) 62%, transparent) 0 var(--badge-fill),
        transparent var(--badge-fill) 100%
      ),
      #111827;
    color: var(--skill-node-frame-color, #7c3aed);

    font-size: 11px;
    font-weight: 800;
    line-height: 1;

    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.45);

    pointer-events: none;
  }

  &__level-badge--5 {
    color: #f6c453;

    box-shadow: 0 0 10px rgba(246, 196, 83, 0.6);
  }

  // XP-ACHSE (Wissen)
  // Eigene Farbe (Himmelblau), damit sie nie mit Mastery verwechselt wird.

  &__xp-badge {
    --badge-fill: 0%;
    --badge-tone: #38bdf8;

    position: absolute;
    right: 8px;
    bottom: 8px;
    z-index: 6;

    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 1px;

    min-width: 22px;
    height: 22px;
    padding: 0 5px;

    border: 1px solid currentColor;
    border-radius: 999px;

    // Wasserstand: bei Prozent der Gesamtwert, bei Stufen der Stufen-Fortschritt.
    background:
      linear-gradient(
        to top,
        color-mix(in srgb, var(--badge-tone) 62%, transparent) 0 var(--badge-fill),
        transparent var(--badge-fill) 100%
      ),
      #111827;
    color: #67e8f9;

    font-size: 10px;
    font-weight: 800;
    line-height: 1;

    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.45);

    pointer-events: none;
  }

  &__xp-badge--5 {
    color: #a5f3fc;

    box-shadow: 0 0 8px rgba(103, 232, 249, 0.6);
  }

  &__xp-badge--binary {
    width: 22px;
    padding: 0;
  }

  // FORTSCHRITTS-STAPEL (Striche + Balken pro Achse)
  &__progress-stack {
    position: absolute;
    left: 40px;
    right: 40px;
    bottom: 12px;
    z-index: 5;

    display: flex;
    flex-direction: column;
    gap: 3px;

    pointer-events: none;
  }

  &__progress-bar {
    height: 4px;

    background: rgba(0, 0, 0, 0.12);
    border-radius: 999px;
    overflow: hidden;
  }

  &__progress-bar-fill {
    position: relative;

    height: 100%;

    background: linear-gradient(
      90deg,
      var(--skill-node-frame-color),
      color-mix(
        in srgb,
        var(--skill-node-frame-color) 70%,
        white
      )
    );
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.5),
    0 0 4px var(--skill-node-frame-color);

    border-radius: 999px;

    transition: width 0.4s ease-out;
    overflow: hidden;
  }

  &__progress-bar--xp .skill-node__progress-bar-fill {
    background: linear-gradient(90deg, #0284c7, #67e8f9);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.5),
    0 0 5px rgba(56, 189, 248, 0.6);
  }

  &__progress-bar--shine .skill-node__progress-bar-fill::after {
    content: '';
    position: absolute;
    top: 0;
    bottom: 0;
    width: 20px;

    background: rgba(255, 255, 255, 0.35);

    transform: skewX(-20deg);
    animation: mastery-shine 3s infinite;
  }

  &__milestone-row {
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: 3px;
  }

  &__milestone-segment {
    height: 4px;

    border-radius: 999px;

    background: rgba(0, 0, 0, 0.15);
  }

  &__milestone-segment--filled {
    background: var(--skill-node-frame-color, #7c3aed);

    box-shadow: 0 0 3px var(--skill-node-frame-color, #7c3aed);
  }

  &__milestone-row--xp &__milestone-segment--filled {
    background: #0ea5e9;

    box-shadow: 0 0 3px rgba(56, 189, 248, 0.7);
  }

  // RAHMEN: XP-Ring außen um den Mastery-Ring
  &__xp-ring {
    position: absolute;
    z-index: 1;

    top: -8px;
    left: -8px;

    width: calc(100% + 16px);
    height: calc(100% + 16px);

    pointer-events: none;
  }

  &__xp-ring-svg {
    display: block;

    width: 100%;
    height: 100%;

    overflow: visible;
  }

  &__xp-ring-background,
  &__xp-ring-progress {
    fill: none;
  }

  &__xp-ring-background {
    stroke: rgba(0, 0, 0, 0.06);
    stroke-width: var(--skill-node-ring-stroke-xp, 1.5);
  }

  &__xp-ring-progress {
    stroke: #38bdf8;
    stroke-width: var(--skill-node-ring-stroke-xp, 1.5);
    stroke-linecap: round;

    filter: drop-shadow(0 0 2px rgba(56, 189, 248, 0.65));

    transition: stroke-dasharray 0.3s ease;
  }

  // Prozent-/Binär-Anzeige (Modi "percent" und "binary")
  &__value-badge {
    --badge-fill: 0%;
    --badge-tone: var(--skill-node-frame-color, #7c3aed);

    position: absolute;
    left: 8px;
    bottom: 8px;
    z-index: 6;

    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 1px;

    min-width: 22px;
    height: 22px;
    padding: 0 5px;

    border: 1px solid currentColor;
    border-radius: 999px;

    background:
      linear-gradient(
        to top,
        color-mix(in srgb, var(--badge-tone) 62%, transparent) 0 var(--badge-fill),
        transparent var(--badge-fill) 100%
      ),
      #111827;
    color: var(--skill-node-frame-color, #7c3aed);

    font-size: 10px;
    font-weight: 800;
    line-height: 1;

    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.45);

    pointer-events: none;
  }

  &__value-badge--binary {
    width: 22px;
    padding: 0;

    color: #4ade80;
  }

  // Kreise am Rand: halb außen an den unteren Ecken.
  // Der Zoom-/Expand-Button rechts rückt nach innen, damit der Kreis Platz hat.
  &--badges-border {
    .skill-node__level-badge,
    .skill-node__value-badge {
      left: -16px;
    }

    .skill-node__xp-badge {
      right: -16px;
    }

    .skill-node__zoom {
      right: 26px;
    }

    // Spiegelbild links: der Zweig-Chevron weicht dem Mastery-Kreis aus.
    .skill-node__collapse {
      left: 26px;
    }
  }

  // Balken laufen jetzt über den Fortschritts-Stapel (__progress-bar).
  @keyframes mastery-shine {
    from {
      left: -30px;
    }

    to {
      left: 100%;
    }
  }

  // ─────────────────────────────────────────
  // MASTERY FRAME
  // ─────────────────────────────────────────

  &__mastery {
    position: absolute;
    z-index: 1;

    top: -8px;
    left: -8px;

    width: calc(100% + 16px);
    height: calc(100% + 16px);

    pointer-events: none;
  }

  &__mastery-svg {
    display: block;

    width: 100%;
    height: 100%;

    overflow: visible;
  }

  &__mastery-background,
  &__mastery-progress {
    fill: none;
  }

  &__mastery-background {
    stroke: rgba(0, 0, 0, 0.08);
    stroke-width: var(--skill-node-ring-stroke, 3);
  }

  &__mastery-progress {
    //stroke: var(--skill-node-frame-color);

    stroke: color-mix(
      in srgb,
      var(--skill-node-frame-color) 65%,
      black
    );

    stroke-width: var(--skill-node-ring-stroke, 3);
    stroke-linecap: round;


    //opacity: 0.6;

    transition: stroke-dasharray 0.3s ease;
  }

  // ─────────────────────────────────────────
  // RING-MASTERY LAYERING (Fortschritts-Stil "frame")
  //
  // Mastery- und XP-Ring laufen um den Node herum.
  // Reihenfolge von vorne nach hinten:
  // innerer Rahmen > Ringe > äußerer Rahmen
  // ─────────────────────────────────────────

  &--progress-frame {
    // Inneren Rahmen oberhalb der Ringe nachzeichnen,
    // damit die Linien den Rahmen nicht überlagern.
    &::before {
      content: '';

      position: absolute;
      inset: calc(-1 * var(--skill-node-border-width));
      z-index: 3;

      border: var(--skill-node-border-width) var(--skill-node-border-style) var(--skill-node-frame-color);
      border-radius: inherit;

      pointer-events: none;
    }

    .skill-node__mastery,
    .skill-node__xp-ring {
      z-index: 2;
    }

    .skill-node__corner {
      z-index: 1;
    }
  }

  // ─────────────────────────────────────────
  // MASTERY GLITZER
  // ─────────────────────────────────────────

  &__spark {
    pointer-events: none;

    /*
     * Kein Filter, kein Shadow, keine CSS-Animation.
     *
     * Die Bewegung und das Funkeln übernimmt
     * direkt die SVG-Animation.
     */
    fill: #ffffff;

    mix-blend-mode: screen;
  }

  // ─────────────────────────────────────────
  // ARCANE CORNER ORNAMENTS
  // ─────────────────────────────────────────

  &__corner {
    position: absolute;
    z-index: 2;

    width: var(--skill-node-corner-size);
    height: var(--skill-node-corner-size);

    border-color: var(--skill-node-corner-color);
    border-style: solid;
    border-width: 0;

    opacity: var(--skill-node-decoration-opacity);

    pointer-events: none;

    &--tl {
      top: -8px;
      left: -8px;

      width: 32px;
      height: 32px;

      border: none;

      background: linear-gradient(
        to right,
        var(--skill-node-corner-color) 4px,
        transparent 32px
      ) left top / 100% 4px no-repeat,
      linear-gradient(
        to bottom,
        var(--skill-node-corner-color) 4px,
        transparent 32px
      ) left top / 4px 100% no-repeat;
    }

    &--tr {
      top: -8px;
      right: -8px;

      width: 32px;
      height: 32px;

      border: none;

      background: linear-gradient(
        to left,
        var(--skill-node-corner-color) 4px,
        transparent 32px
      ) right top / 100% 4px no-repeat,
      linear-gradient(
        to bottom,
        var(--skill-node-corner-color) 4px,
        transparent 32px
      ) right top / 4px 100% no-repeat;
    }

    &--bl {
      bottom: -8px;
      left: -8px;

      width: 32px;
      height: 32px;

      border: none;

      background: linear-gradient(
        to right,
        var(--skill-node-corner-color) 4px,
        transparent 32px
      ) left bottom / 100% 4px no-repeat,
      linear-gradient(
        to top,
        var(--skill-node-corner-color) 4px,
        transparent 32px
      ) left bottom / 4px 100% no-repeat;
    }

    &--br {
      right: -8px;
      bottom: -8px;

      width: 32px;
      height: 32px;

      border: none;

      background: linear-gradient(
        to left,
        var(--skill-node-corner-color) 4px,
        transparent 32px
      ) right bottom / 100% 4px no-repeat,
      linear-gradient(
        to top,
        var(--skill-node-corner-color) 4px,
        transparent 32px
      ) right bottom / 4px 100% no-repeat;
    }
  }

  // ─────────────────────────────────────────
  // DESIGN B: BILD-COVER
  // ─────────────────────────────────────────

  // ─────────────────────────────────────────
  // BILD-HINTERGRUND
  //
  // Gilt für „Bild-Cover“ UND für Nodes mit eigener Bildposition
  // (`imageFit`): In beiden Fällen liegt das Bild hinter dem Inhalt.
  // ─────────────────────────────────────────

  &--cover-layout,
  &--image-background {
    isolation: isolate;

    .skill-node__cover-image {
      position: absolute;
      inset: 0;
      z-index: 0;

      border-radius: inherit;

      background: var(--skill-node-background);

      overflow: hidden;

      pointer-events: none;
    }

    .skill-node__cover-image-media {
      display: block;

      width: 100%;
      height: 100%;

      // Ganzes Bild zeigen: nichts wird vorab beschnitten. Was durch
      // Zoom/Verschieben über die Node hinausragt, schneidet der Rahmen
      // (`overflow: hidden`) ab.
      object-fit: contain;

      transform-origin: center center;
    }

    // Bild-Modus: unsichtbare Greiffläche über dem Inhalt. Bei Scale 1 ohne
    // Überstand lässt sie Pointer durch (Node-Klick/-Drag funktioniert);
    // gegriffen wird sie erst, wenn das Bild wirklich verschiebbar ist.
    .skill-node__image-drag-layer {
      position: absolute;
      // Rand (10 px) bleibt für Node-Drag in Vue Flow frei.
      inset: 10px;
      // Über dem Bild/Inhalt, aber unter Menü (6), Chevrons (5) und
      // Resize-Griff (6) – die bleiben im Auto-Modus bedienbar.
      z-index: 4;

      cursor: grab;

      touch-action: none;

      &:active {
        cursor: grabbing;
      }
    }

    .skill-node__cover-scrim {
      position: absolute;
      inset: 0;

      background: linear-gradient(
        to bottom,
        rgba(0, 0, 0, 0.08) 0%,
        transparent 28%,
        transparent 58%,
        rgba(0, 0, 0, 0.55) 100%
      );
    }

    // Kleines Bild nur noch als Platzhalter: unsichtbar, aber die
    // Fläche bleibt reserviert.
    .skill-node__image {
      visibility: hidden;
    }
  }

  // In Design A liegen Titel/Icon im normalen Fluss und würden sonst
  // hinter dem absolut positionierten Bild (z-index 0) verschwinden.
  // Z-index 5 hält sie außerdem über der Bild-Drag-Fläche (4), damit
  // Klick/Drag des Nodes auch bei gezoomtem Bild erreichbar bleibt.
  &--image-background:not(&--cover-layout) {
    .skill-node__title,
    .skill-node__icon {
      position: relative;
      z-index: 5;
    }

    // Titel liegt hier direkt auf dem Foto (kein Scrim wie im Cover);
    // ein weicher Schatten hält ihn auch auf hellen Bildern lesbar.
    .skill-node__title {
      text-shadow: 0 1px 4px rgba(0, 0, 0, 0.65),
      0 0 12px rgba(0, 0, 0, 0.35);
    }
  }

  &--cover-layout {
    .skill-node__icon {
      visibility: hidden;
    }

    // Ohne (ladbares) Bild: großes Icon mittig über dem Cover.
    .skill-node__cover-icon {
      position: absolute;
      inset: 0;
      z-index: 1;

      display: flex;
      align-items: center;
      justify-content: center;

      padding-bottom: 18px;

      font-size: 64px;
      line-height: 1;

      filter: drop-shadow(0 3px 8px rgba(0, 0, 0, 0.45));
    }

    // Unsichtbarer Platzhalter mit den Titel-Maßen aus Design A. Er hält
    // Breite und Höhe des Nodes, während die Pille frei schweben kann.
    .skill-node__title--sizer {
      visibility: hidden;
    }

    // Titel liegt auf der oberen Kante und läuft halb darüber hinaus.
    .skill-node__title--pill {
      position: absolute;
      // Absolut positionierte Kinder beziehen sich auf die Innenkante des
      // Rahmens. Der negative Border-Offset setzt die Pillenmitte exakt auf
      // die Außenkante – unabhängig von der Rahmenbreite des Designs.
      top: calc(-1 * var(--skill-node-border-width));
      left: 50%;
      z-index: 5;

      // Ohne max-content würde die absolut positionierte Pill auf die halbe
      // Node-Breite geschrumpft und selbst kurze Titel mehrzeilig umbrechen.
      width: max-content;
      max-width: calc(100% + 16px);

      // Kompaktere Pille: Bei zweizeiligen Titeln wirkte der Wrapper
      // sonst schnell zu hoch/klobig.
      padding: 2px 10px;

      border: 1px solid color-mix(
        in srgb,
        var(--skill-node-frame-color) 55%,
        white
      );
      border-radius: 999px;

      background: color-mix(
        in srgb,
        var(--skill-node-frame-color) 12%,
        white
      );

      box-shadow: 0 3px 10px rgba(0, 0, 0, 0.25);

      font-size: 15px;
      line-height: 1.1;

      text-align: center;
      overflow-wrap: anywhere;

      transform: translate(-50%, -50%);
    }

    // Mehrzeilig (wie Header): Textarea-/pre-wrap-Optik, Box wächst mit dem
    // eingetragenen Text; Hintergrund/Rahmen kommen weiter vom Overlay.
    .skill-node__title--pill.skill-node__title--multiline {
      max-width: calc(100% + 16px);
      padding: 4px 10px;

      border-radius: 14px;
      line-height: 1.25;
    }

    // Status-Chip bleibt absolut über dem Orb (Basisregel, z-index 6).
    // Früher stand er hier wieder im Fluss – dadurch schob ihn ein
    // mehrzeiliger Titel nach unten.

    .skill-node__progress-stack {
      z-index: 2;
    }
  }

  // ─────────────────────────────────────────
  // STATES
  // ─────────────────────────────────────────

  // Ohne transparentes Design: verfügbar sieht aus wie aktiv, gesperrt
  // bleibt abgedunkelt und entsättigt.
  &--locked {
    --skill-node-state-opacity: var(--dim-solid-opacity);

    filter: var(--dim-solid-filter);
  }

  // Transparentes Design (Standard): nur die noch nicht erreichten
  // Zustände treten in den Hintergrund. Das gilt für den GESAMTEN Node –
  // Rahmen (border), Titel-Pille und Inhalt werden gemeinsam über
  // `opacity` + `grayscale` gedämpft. Eine Cover-Layout-Sonderregel, die
  // nur die Kinder dimmt und Rahmen/Titel hell lässt, gibt es nicht mehr.
  &--transparent#{&}--available {
    --skill-node-state-opacity: var(--dim-available-opacity);

    filter: var(--dim-available-filter);
  }

  &--transparent#{&}--locked {
    --skill-node-state-opacity: var(--dim-locked-opacity);

    filter: var(--dim-locked-filter);
  }

  // GEMEISTERT, ABER AUSGESCHALTET (Chip = AUS): Der Gold-Look bleibt
  // (Rahmen/Glow/Emblem kommen aus --mastered), der Node wird aber
  // gedämpft. Bewusst nicht grau wie „verfügbar“ – Gold bleibt erkennbar.
  // Gilt wie oben für den ganzen Node, auch im Cover-Layout.
  &--transparent#{&}--mastered-off {
    --skill-node-state-opacity: var(--dim-mastered-opacity);

    filter: var(--dim-mastered-filter);
  }

  // Eingeklappte Nodes erhalten KEINE Sonderbehandlung: Sie werden wie
  // jeder andere inaktive Node gedämpft. Das Zähl-Badge erbt die
  // State-Dämpfung und wird erst bei Hover/Auswahl voll sichtbar.

  // Offener Zweig: Die State-Dämpfung bleibt im Ruhezustand unverändert.
  // Das Aufhellen beim Hover steuert ausschließlich die Einstellung
  // „Hover-Hervorhebung“ – kein Sonderfall mehr für Nodes mit Chevron.

  // Hover-Hervorhebung (Option, Default an): Am PC nur Maus-Hover.
  &--hover-highlight#{&}--locked.skill-node--pointer-hover,
  &--hover-highlight#{&}--available.skill-node--pointer-hover {
    --skill-node-state-opacity: 1;

    filter: none;
  }

  // Maus-Hover hebt auch die Fokus-Dämpfung kurz auf (Phase 2).
  .skill-tree--focus-tiers &.skill-node--pointer-hover {
    --skill-node-focus-opacity: 1;
  }

  // AUSGEWÄHLT = volle Farben wie „aktiv“, unabhängig vom State und von
  // transparentMode/hoverHighlight. Gilt auch für „gemeistert (AUS)“ und
  // gesperrte/verfügbare Nodes; die Auswahl ist der Fokus.
  &--transparent#{&}--available#{&}--detail-selected,
  &--transparent#{&}--locked#{&}--detail-selected,
  &--locked#{&}--detail-selected,
  &--mastered-off#{&}--detail-selected,
  &--detail-selected {
    --skill-node-state-opacity: 1;
    --skill-node-focus-opacity: 1;

    filter: none;
  }

  // ─────────────────────────────────────────
  // FOKUS-STUFEN (Phase 2)
  //
  // Nur wenn der Tree überhaupt Fokus-Stufen nutzt, gilt die Staffel;
  // Q/F1 = 100 %, F2 = 70 %, F3 = 40 %, Rest = 10 %.
  // ─────────────────────────────────────────

  // Farbe je Stufe (Glow + Badge-Anmutung).
  &--focus-4 { --skill-node-focus-color: #a78bfa; }
  &--focus-3 { --skill-node-focus-color: #f9a8d4; }
  &--focus-2 { --skill-node-focus-color: #fbbf24; }
  &--focus-1 { --skill-node-focus-color: #67e8f9; }

  .skill-tree--focus-tiers & {
    --skill-node-focus-opacity: 0.1;
  }

  // Reine Fokus-Staffel ersetzt die Zustands-Dämpfung; im Modus
  // „Fokus + Default“ bleibt sie zusätzlich erhalten.
  .skill-tree--focus-tiers:not(.skill-tree--focus-default) & {
    --skill-node-state-opacity: 1;
  }

  .skill-tree--focus-tiers &.skill-node--focus-4,
  .skill-tree--focus-tiers &.skill-node--focus-3 {
    --skill-node-focus-opacity: 1;
    --skill-node-focus-glow: 0 0 32px color-mix(in srgb, var(--skill-node-focus-color) 55%, transparent);
  }

  .skill-tree--focus-tiers &.skill-node--focus-2 {
    --skill-node-focus-opacity: 0.7;
    --skill-node-focus-glow: 0 0 20px color-mix(in srgb, var(--skill-node-focus-color) 45%, transparent);
  }

  .skill-tree--focus-tiers &.skill-node--focus-1 {
    --skill-node-focus-opacity: 0.4;
    --skill-node-focus-glow: 0 0 12px color-mix(in srgb, var(--skill-node-focus-color) 35%, transparent);
  }

  // Auswahl bleibt immer voll sichtbar, auch bei „Rest“.
  .skill-tree--focus-tiers &.skill-node--detail-selected {
    --skill-node-focus-opacity: 1;
  }

  // ─────────────────────────────────────────
  // COLOR-/GLOW-SYSTEME (pro Tree)
  //
  // Little Light: Rarity wird nur zur Helligkeit, Farbe bleibt
  // golden-weiß. Heaven/Hell: invertierte Bewertungsskala (legendary
  // grün = Himmel, common rot = Hölle) inklusive Rarity-Fläche/Rand.
  // ─────────────────────────────────────────

  .skill-tree--glow-little-light &.skill-node--rarity-common {
    --skill-node-glow: 0 0 5px rgba(255, 240, 200, 0.3);
    --skill-node-icon-glow: #fff3c4;
    --skill-node-icon-glow-blur: 2px;
  }

  .skill-tree--glow-little-light &.skill-node--rarity-uncommon {
    --skill-node-glow: 0 0 9px rgba(255, 236, 180, 0.42);
    --skill-node-icon-glow: #fff3c4;
    --skill-node-icon-glow-blur: 4px;
  }

  .skill-tree--glow-little-light &.skill-node--rarity-rare {
    --skill-node-glow: 0 0 13px rgba(255, 232, 160, 0.55);
    --skill-node-icon-glow: #fff3c4;
    --skill-node-icon-glow-blur: 6px;
  }

  .skill-tree--glow-little-light &.skill-node--rarity-epic {
    --skill-node-glow: 0 0 18px rgba(255, 228, 140, 0.68);
    --skill-node-icon-glow: #fff3c4;
    --skill-node-icon-glow-blur: 9px;
  }

  .skill-tree--glow-little-light &.skill-node--rarity-legendary {
    --skill-node-glow: 0 0 26px rgba(255, 224, 120, 0.85);
    --skill-node-icon-glow: #fff3c4;
    --skill-node-icon-glow-blur: 12px;
  }

  .skill-tree--glow-little-light &.skill-node--mastered {
    --skill-node-glow: 0 0 30px rgba(255, 248, 220, 0.95);
    --skill-node-glow-mastered: 0 0 30px rgba(255, 248, 220, 0.95);
    --skill-node-glow-mastered-strong: 0 0 42px rgba(255, 250, 235, 1);
    --skill-node-icon-glow: #fff8dc;
  }

  .skill-tree--glow-heaven-hell &.skill-node--rarity-common {
    --skill-node-icon-glow-blur: 3px;
  }

  .skill-tree--glow-heaven-hell &.skill-node--rarity-uncommon {
    --skill-node-icon-glow-blur: 5px;
  }

  .skill-tree--glow-heaven-hell &.skill-node--rarity-rare {
    --skill-node-icon-glow-blur: 8px;
  }

  .skill-tree--glow-heaven-hell &.skill-node--rarity-epic {
    --skill-node-icon-glow-blur: 11px;
  }

  .skill-tree--glow-heaven-hell &.skill-node--rarity-legendary {
    --skill-node-icon-glow-blur: 14px;
  }

  // Titel/Badges ziehen im Heaven/Hell-System mit der Stufenfarbe mit.
  .skill-tree--glow-heaven-hell & {
    .skill-node__title {
      color: color-mix(in srgb, var(--skill-node-rarity-color) 45%, white);

      text-shadow:
        0 0 8px var(--skill-node-rarity-color),
        0 0 20px color-mix(in srgb, var(--skill-node-rarity-color) 55%, transparent);
    }

    .skill-node__state {
      border-color: color-mix(in srgb, var(--skill-node-rarity-color) 70%, white);
      box-shadow: 0 0 10px color-mix(in srgb, var(--skill-node-rarity-color) 55%, transparent);
    }

    .skill-node__level-badge,
    .skill-node__value-badge,
    .skill-node__xp-badge,
    .skill-node__focus-badge {
      box-shadow: 0 0 8px color-mix(in srgb, var(--skill-node-rarity-color) 55%, transparent);
    }
  }

  // Little Light: Titel/Badges bleiben warm-weiß, Intensität folgt der Stufe.
  .skill-tree--glow-little-light & {
    .skill-node__title {
      text-shadow:
        0 0 8px rgba(255, 240, 200, 0.55),
        0 0 18px rgba(255, 245, 210, 0.35);
    }

    .skill-node__state,
    .skill-node__level-badge,
    .skill-node__value-badge,
    .skill-node__xp-badge,
    .skill-node__focus-badge {
      box-shadow: 0 0 8px rgba(255, 245, 210, 0.45);
    }
  }

  // ─────────────────────────────────────────
  // RARITY
  // ─────────────────────────────────────────

  &--rarity-common {
    --skill-node-rarity-color: var(--skill-node-color-common);
    --skill-node-glow: var(--skill-node-glow-common);
    --skill-node-corner-color: var(--skill-node-frame-color);
  }

  &--rarity-uncommon {
    --skill-node-rarity-color: var(--skill-node-color-uncommon);
    --skill-node-glow: var(--skill-node-glow-uncommon);
    --skill-node-corner-color: var(--skill-node-frame-color);
  }

  &--rarity-rare {
    --skill-node-rarity-color: var(--skill-node-color-rare);
    --skill-node-glow: var(--skill-node-glow-rare);
    --skill-node-corner-color: var(--skill-node-frame-color);
  }

  &--rarity-epic {
    --skill-node-rarity-color: var(--skill-node-color-epic);
    --skill-node-glow: var(--skill-node-glow-epic);
    --skill-node-corner-color: var(--skill-node-frame-color);
  }

  &--rarity-legendary {
    --skill-node-rarity-color: var(--skill-node-color-legendary);
    --skill-node-glow: var(--skill-node-glow-legendary);
    --skill-node-corner-color: var(--skill-node-frame-color);
  }

  // ─────────────────────────────────────────
  // MASTERED FRAME (golden, übersteuert Rarity)
  // ─────────────────────────────────────────

  &--mastered {
    // Nur Rahmen/Akzent auf Gold setzen – die Rarity-Farbe bleibt
    // erhalten, damit der Orb die Rarity weiterhin anzeigt.
    --skill-node-frame-color: var(--skill-node-color-mastered);
    --skill-node-glow: var(--skill-node-glow-mastered);

    // Blend-Kontext, damit der Gold-Wash (multiply) nur mit dem
    // Node selbst verrechnet wird – nicht mit der Karte dahinter.
    isolation: isolate;

    animation: skill-node-mastered-shimmer 5.5s ease-in-out infinite;
  }

  // Sanfter Gold-Wash über den gesamten Node (Emblem-Look).
  &__emblem {
    position: absolute;
    inset: 0;
    z-index: 2;

    border-radius: inherit;

    pointer-events: none;

    background:
      // feine, unregelmäßige Metall-Textur (bricht das Streifenmuster)
      url("data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20width='160'%20height='160'%3E%3Cfilter%20id='n'%3E%3CfeTurbulence%20type='fractalNoise'%20baseFrequency='0.85'%20numOctaves='3'%20stitchTiles='stitch'/%3E%3CfeColorMatrix%20type='saturate'%20values='0'/%3E%3C/filter%3E%3Crect%20width='100%25'%20height='100%25'%20filter='url(%23n)'%20opacity='0.28'/%3E%3C/svg%3E") center / 160px 160px,
      // außermittiger Glanzpunkt (Lichtquelle)
      radial-gradient(
        68% 130% at 24% -12%,
        rgba(255, 252, 232, 0.6) 0%,
        rgba(255, 240, 190, 0.18) 42%,
        transparent 70%
      ),
      // breite, asymmetrische Reflexion (kein gleichmäßiger Rhythmus)
      linear-gradient(
        118deg,
        rgba(88, 64, 14, 0.85) 0%,
        rgba(150, 112, 26, 0.6) 24%,
        rgba(255, 244, 200, 0.55) 39%,
        rgba(190, 144, 16, 0.55) 51%,
        rgba(104, 78, 18, 0.78) 70%,
        rgba(214, 172, 66, 0.5) 86%,
        rgba(96, 72, 16, 0.8) 100%
      ),
      // leichte Vignette für Emblem-Tiefe
      radial-gradient(
        135% 135% at 50% 50%,
        transparent 58%,
        rgba(88, 64, 14, 0.32) 100%
      );

    mix-blend-mode: multiply;
  }

  // Zarter Gold-Schimmer, der diagonal über den Node zieht.
  &--mastered::after {
    content: '';
    position: absolute;
    inset: 0;
    z-index: 3;

    border-radius: inherit;

    pointer-events: none;

    background: linear-gradient(
      115deg,
      transparent 38%,
      rgba(255, 226, 140, 0.16) 47%,
      rgba(255, 250, 224, 0.3) 50%,
      rgba(255, 226, 140, 0.16) 53%,
      transparent 62%
    );
    background-size: 250% 100%;
    background-position: 200% 0;

    opacity: 0;

    animation: skill-node-mastered-sheen 8s ease-in-out infinite;
  }

  // ─────────────────────────────────────────
  // CONTENT
  // ─────────────────────────────────────────

  &__image {
    display: block;

    width: 48px;
    height: 48px;

    margin: 0 auto 8px;

    border-radius: 12px;

    background: rgba(0, 0, 0, 0.06);

    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.18);

    object-fit: cover;

    user-select: none;
    pointer-events: none;
  }

  &__icon {
    margin-bottom: 8px;

    font-size: 32px;
  }

  &__title {
    font-size: 18px;
    font-weight: 600;
  }

  // Standard: einzeilig mit Ellipse. Mehrzeilig (Checkbox im Detail-Panel)
  // respektiert Zeilenumbrüche und lässt den Text wie beim Header umbrechen.
  &__title-inner {
    display: block;

    min-width: 0;
    max-width: 100%;

    background: transparent;

    // Ellipse einzeilig, aber Text-Shadow-Glow nicht am Textkasten abschneiden:
    // `overflow: hidden` würde den Glow zu einer harten Farbbox clippen.
    // `clip` + Margin begrenzt nur das Layout, lässt den Glow aber wie zuvor
    // über die Pille hinausstrahlen (hidden bleibt Fallback für alte Browser).
    overflow: hidden;
    overflow: clip;
    overflow-clip-margin: 32px;
    text-overflow: ellipsis;
    overflow-wrap: anywhere;
    white-space: nowrap;
  }

  &__title--multiline &__title-inner {
    overflow: visible;

    text-overflow: clip;
    white-space: pre-wrap;
    word-break: break-word;
  }

  // Status-Hinweis (nur Edit-Modus).
  // Liegt direkt auf dem SkillOrb, ist aber reiner Hinweis: `pointer-events:
  // none` sorgt dafür, dass der Klick immer den Orb darunter trifft.
  // Absolute Positionierung verhindert, dass der Text je nach Titelzeilen
  // unterschiedlich hoch sitzt.
  &__state {
    position: absolute;
    left: 50%;
    // Mitte exakt auf die Orb-Mitte legen. `bottom` bezieht sich auf die
    // Padding-Box – und genau dort liegt auch die Orb-Mitte (bottom: -11px
    // bei 22 px Höhe), unabhängig von der Rahmenbreite des Designs.
    bottom: 0;
    z-index: 6;

    transform: translate(-50%, 50%);

    padding: 1px 6px;

    border: 1px solid rgba(255, 255, 255, 0.55);
    border-radius: 999px;

    background: rgba(10, 10, 16, 0.34);

    box-shadow: 0 0 6px rgba(255, 255, 255, 0.35),
    inset 0 0 4px rgba(255, 255, 255, 0.18);

    color: rgba(255, 255, 255, 0.92);

    font-size: 8.5px;
    font-weight: 600;
    line-height: 1.25;

    text-transform: uppercase;
    letter-spacing: 0.08em;
    text-shadow: 0 0 4px rgba(255, 255, 255, 0.55);
    white-space: nowrap;

    pointer-events: none;
    user-select: none;

    // In der Ansicht bleibt der Platz erhalten (stabile Node-Größe),
    // der Status-Text wird aber ausgeblendet.
    &--view {
      visibility: hidden;
    }
  }
}

// ─────────────────────────────────────────
// BILD-POSITION: BESTÄTIGEN & FREI VERSCHIEBEN
// ─────────────────────────────────────────

// Beide kleinen Bubble-Buttons unten rechts: identische Geometrie.
.skill-node__image-done,
.skill-node__image-free {
  position: absolute;
  bottom: -12px;
  z-index: 8;

  min-width: 24px;
  min-height: 24px;
  width: 24px;
  height: 24px;
  padding: 0;

  background: var(--skill-node-background);
  border-radius: 50%;

  -webkit-tap-highlight-color: transparent;
}

// Kleiner Check-Button unten rechts (spiegelt das Einklapp-Badge links).
.skill-node__image-done {
  right: 10px;

  color: #22c55e;

  // MainLayout setzt im Dark Mode global einen grauen 2-px-Rahmen auf
  // alle Buttons – der ist hier spezifischer und muss überschrieben werden.
  border: 1px solid rgba(34, 197, 94, 0.85) !important;

  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.25),
  0 0 8px rgba(34, 197, 94, 0.45);

  &:hover {
    box-shadow: 0 3px 10px rgba(0, 0, 0, 0.3),
    0 0 12px rgba(34, 197, 94, 0.65);
  }
}

// Freies Verschieben: links daneben. Aktiv = lila gefüllt, damit der
// Zustand ohne Tooltip erkennbar ist.
.skill-node__image-free {
  right: 42px;

  color: #a78bfa;

  border: 1px solid rgba(167, 139, 250, 0.7) !important;

  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.25),
  0 0 6px rgba(167, 139, 250, 0.35);

  &:hover {
    box-shadow: 0 3px 10px rgba(0, 0, 0, 0.3),
    0 0 10px rgba(167, 139, 250, 0.6);
  }

  &--active {
    color: #f8fafc;

    background: #7c3aed;

    border-color: #c4b5fd !important;

    box-shadow: 0 0 10px rgba(124, 58, 237, 0.75);
  }
}

// ─────────────────────────────────────────
// ZWEIG EINKLAPPEN
// ─────────────────────────────────────────
// Kleine Pille unten links:
//  - eingeklappt: Chevron + Anzahl der ausgeblendeten Nodes (immer sichtbar)
//  - offen: nur ein runder Chevron-Button, der erst bei Hover/Fokus auftaucht
//
// Bewusst NICHT mittig: Dort sitzt der SkillOrb (Status-Kugel) und darunter
// starten die Verbindungen zum nächsten Node.
// Branch-Isolation: gleiche Pille wie das Einklappen unten, aber oben links.
// Blendet alles außer dem Branch unter diesem Node aus.
// Gemeinsame Optik der vier Randbuttons am Skill-Node (Baum/Zweig
// einklappen, Node-Zoom, 3-Punkte): Hintergrund = Node-Fläche, 1-px-Rahmen
// in der Node-Rahmenfarbe, Textfarbe = Node-Textfarbe.
.skill-node__edge-btn {
  color: inherit;
  background: var(--skill-node-background);
  // 0,5 px statt 1 px: Die Buttons skalieren mit dem Canvas-Zoom, dadurch
  // wirkt 1 px bei hohem Zoom (oder hoher Display-Skalierung) wie 2 px.
  // Die halbe Breite bleibt als feine Haarlinie sichtbar.
  border: 0.5px solid var(--skill-node-frame-color) !important;
  border-radius: 999px;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.18);

  font-size: calc(12px * var(--skilltree-menu-scale, 1)) !important;

  transition: background 0.15s ease, box-shadow 0.15s ease;

  -webkit-tap-highlight-color: transparent;

  & :deep(.q-btn__content) {
    flex-wrap: nowrap;
    gap: 2px;
    line-height: 1;
  }

  &:hover {
    box-shadow: 0 3px 10px rgba(0, 0, 0, 0.25);
  }
}

// Button-Stil „Weich“ (Skilltree-Einstellungen → Design): die vier
// Randbuttons am Node werden randlos. „Rand“ (Default) behält den Rahmen
// aus __edge-btn unverändert.
.skill-tree--buttons-soft .skill-node__edge-btn {
  border: 0 !important;
}

// ─────────────────────────────────────────
// REVEAL DER RAND-BUTTONS (gemeinsam)
// ─────────────────────────────────────────
// Vorbild ist der Node-Zoom-Button: Menü und Zoom sind im Ruhezustand
// unsichtbar, blenden mit derselben Dauer ein und reagieren auf dieselben
// Auslöser – Hover, Fokus, geöffnetes Detail-Panel, 2x-Ansicht.
// „Angepinnt“ bleibt nur ein offenes Menü.
.skill-node__reveal {
  opacity: 0;
  pointer-events: none;

  transition: opacity 0.15s ease;
}

.skill-node:hover .skill-node__reveal,
.skill-node:focus-within .skill-node__reveal,
.skill-node--detail-selected .skill-node__reveal,
.skill-node--expanded .skill-node__reveal,
.skill-node__menu--open {
  opacity: 1;
  pointer-events: auto;
}

// ─────────────────────────────────────────
// CHEVRONS AM NODE (einklappen oben/unten)
// ─────────────────────────────────────────
// Getrennte Wahrheiten: `skill-node--isolate-reveal` (oben) und
// `skill-node--collapse-reveal` (unten) werden in der Komponente aus
// `pointerHover` (nur echte Maus), Auswahl und dem jeweiligen Zustand
// berechnet. Der untere bleibt bei zugeklapptem Zweig dauerhaft sichtbar,
// der obere nicht – CSS-:hover gibt es hier bewusst nicht.
.skill-node__chevron {
  opacity: 0;
  pointer-events: none;

  transition: opacity 0.15s ease;
}

.skill-node--isolate-reveal .skill-node__isolate,
.skill-node--isolate-reveal .skill-node__self-fold,
.skill-node--collapse-reveal .skill-node__collapse,
.skill-node__chevron:focus-visible {
  opacity: 1;
  pointer-events: auto;
}

.skill-node__isolate {
  position: absolute;
  // Gespiegelt zum 3-Punkte-Menü (oben rechts): halb über der Ecke.
  left: -15px;
  top: -15px;
  z-index: 5;
}

// Zweiter Chevron direkt unter dem Isolations-Button: klappt genau diesen
// Skill in seinen Parent ein. 24px-Schritt = 20px Button + 4px Lücke.
.skill-node__self-fold {
  position: absolute;
  left: -15px;
  top: calc(-15px + 24px * var(--skilltree-menu-scale, 1));
  z-index: 5;
}

.skill-node__collapse {
  position: absolute;
  // Gespiegelt zum Node-Zoom-Button (unten rechts): halb über der Ecke.
  left: -15px;
  bottom: -15px;
  z-index: 5;

  // Größe/Rahmen/Fläche und die Sichtbarkeit kommen von
  // .skill-node__corner-btn + __edge-btn + __chevron – hier steht nur noch
  // die Position und die Ausnahme für den zugeklappten Zustand.

  // Eingeklappt zeigt er zusätzlich die Anzahl – dann darf er breiter
  // werden als der runde 20-px-Button.
  &.skill-node__collapse--folded {
    width: auto;
    padding: 0 calc(4px * var(--skilltree-menu-scale, 1));
  }
}

.skill-node__collapse-count {
  font-size: calc(11px * var(--skilltree-menu-scale, 1));
  font-weight: 700;
  line-height: 1;
}

// ─────────────────────────────────────────
// MASTERED ANIMATIONS
// ─────────────────────────────────────────

@keyframes skill-node-mastered-shimmer {
  0%, 100% {
    box-shadow: var(--skill-node-glow),
    var(--skill-node-shadow);
  }

  50% {
    box-shadow: var(--skill-node-glow-mastered-strong),
    var(--skill-node-shadow);
  }
}

@keyframes skill-node-mastered-sheen {
  0% {
    background-position: 200% 0;
    opacity: 0;
  }

  12% {
    opacity: 1;
  }

  58% {
    background-position: -200% 0;
    opacity: 1;
  }

  72%, 100% {
    background-position: -200% 0;
    opacity: 0;
  }
}

/*
 * Verbindungspunkte
 *
 * Vue Flow setzt das Kantenende auf die Kante des Handles (oben die
 * Oberkante, unten die Unterkante), nicht auf dessen Mitte. Ein normal
 * großer Handle würde die Linie daher um eine halbe Handle-Höhe plus
 * Rahmenbreite verschieben.
 *
 * Deshalb gibt es zwei Arten von Handles:
 *  - Anker: 0 × 0 px, unsichtbar, immer exakt auf der Außenkante des
 *    Rahmens. An ihnen hängen alle Kanten (sourceHandle/targetHandle).
 *  - Greifpunkte: sichtbar und nur im Edit-Modus, außerhalb des Nodes,
 *    damit man sie frei greifen kann.
 */
.skill-node :deep(.skill-node__handle-anchor) {
  width: 0;
  height: 0;
  min-width: 0;
  min-height: 0;

  border: 0;
  background: transparent;
  box-shadow: none;

  opacity: 0;
  pointer-events: none;
}

// Anker exakt auf der Außenkante (Positionierung bezieht sich auf die
// Innenkante des Rahmens).
.skill-node :deep(.skill-node__handle-anchor.vue-flow__handle-top) {
  top: calc(-1 * var(--skill-node-border-width, 2px));
}

.skill-node :deep(.skill-node__handle-anchor.vue-flow__handle-bottom) {
  bottom: calc(-1 * var(--skill-node-border-width, 2px));
}

// Greifpunkte im Edit-Modus nach außen schieben; in der Ansicht unsichtbar
// (aber im Layout, damit Vue Flow die Bounds messen kann).
.skill-node:not(.skill-node--edit) :deep(.skill-node__handle-grab) {
  visibility: hidden;
  pointer-events: none;
}

.skill-node--edit :deep(.skill-node__handle-grab.vue-flow__handle-top) {
  top: -16px;
}

.skill-node--edit :deep(.skill-node__handle-grab.vue-flow__handle-bottom) {
  bottom: -24px;
}

// Design B: Pille ragt über die Oberkante – Punkt im Edit-Modus darüber setzen.
.skill-node--edit.skill-node--cover-layout :deep(.skill-node__handle-grab.vue-flow__handle-top) {
  top: -32px;
}

// 360°: ein Griff exakt in der Mitte (Vue-Flow-Klassen überschreiben).
.skill-node :deep(.skill-node__handle-center) {
  top: 50% !important;
  left: 50% !important;
  right: auto !important;
  bottom: auto !important;

  transform: translate(-50%, -50%) !important;
}

// Der Center-Griff liegt über dem Node-Inhalt und muss greifbar sein.
.skill-node--edit :deep(.skill-node__handle-grab.skill-node__handle-center) {
  z-index: 30 !important;

  width: 10px;
  height: 10px;

  border: 1px solid rgba(255, 255, 255, 0.75);
  background: var(--skill-node-rarity-color, #7c3aed);

  box-shadow:
    0 0 6px var(--skill-node-rarity-color, #7c3aed),
    0 0 12px var(--skill-node-rarity-color, #7c3aed);

  opacity: 0.9;
}

@media (prefers-reduced-motion: reduce) {
  .skill-node--mastered,
  .skill-node--mastered::after {
    animation: none;
  }
}

// NODE-MENÜ (nur im Edit-Modus)
// Bubble hängt halb über der oberen rechten Ecke, damit sie sichtbar
// zum Node gehört, aber nicht im Inhalt liegt. Die Sichtbarkeit kommt aus
// der gemeinsamen Regel `.skill-node__reveal` (siehe oben).
.skill-node__menu {
  position: absolute;
  top: -15px;
  right: -15px;
  z-index: 6;
}

// Umwandeln: Mode-Toggle + eingerückte Typ-Zeilen (wie Tabs).
.skill-node__convert-content {
  padding: 4px 10px;
}

.skill-node__convert-toggle {
  width: 100%;
}

.skill-node__convert-type {
  min-height: 26px;
  padding-left: 38px !important;

  font-size: 12px;
}

// Gemeinsames Design der beiden runden Randbuttons (3-Punkte oben rechts,
// Node-Zoom unten rechts). Beide tragen dieselben Klassen und sind damit
// in Größe, Rahmen, Hintergrund, Farbe, Radius, Schatten, Hover und
// Icon-Größe identisch. Unterschiedlich ist nur der Wrapper drumherum:
// `.skill-node__menu` (oben rechts) und `.skill-node__zoom` (unten rechts)
// setzen Position und Sichtbarkeit.
.skill-node__corner-btn {
  width: calc(20px * var(--skilltree-menu-scale, 1));
  height: calc(20px * var(--skilltree-menu-scale, 1));
  min-width: calc(20px * var(--skilltree-menu-scale, 1)) !important;
  min-height: calc(20px * var(--skilltree-menu-scale, 1));
  padding: 0;

  // Icon etwas kleiner als Quasars Standard (1.715em). `em` übernimmt die
  // Zoom-Skalierung der Schaltfläche automatisch.
  & :deep(.q-icon) {
    font-size: 1.25em;
  }
}

// ─────────────────────────────────────────
// VERGRÖSSERN (Bubble unten rechts)
// ─────────────────────────────────────────

// Gleiches Design wie das Menü oben rechts (siehe .skill-node__corner-btn),
// hier nur an der unteren Ecke. Die Sichtbarkeit kommt aus der gemeinsamen
// Regel `.skill-node__reveal` (siehe oben).
.skill-node__zoom {
  position: absolute;
  right: -15px;
  bottom: -15px;
  z-index: 6;
}

// 2x mittig: Ursprung Zentrum, damit die Node in alle Richtungen gleich
// wächst, statt nach rechts/unten auszubrechen. Das Bild wächst mit.
.skill-node--expanded {
  transform: scale(2);
  transform-origin: center;

  z-index: 20;
}

// Titel bleibt bei 2x-Ansicht in Normalgröße (Gegen-Skalierung 0.5), damit
// die Titel-Pille nicht riesig über der gezoomten Node klebt.
.skill-node--expanded .skill-node__title:not(.skill-node__title--sizer) {
  transform: scale(0.5);
  transform-origin: center;
}

.skill-node--expanded .skill-node__title--pill {
  transform: translate(-50%, -50%) scale(0.5);
}

// Der vergrößerte Node ragt über Nachbarn. Ohne diesen Vorrang würden
// später gerenderte Nodes die Zoom-Bubble überdecken und Klicks abfangen.
:global(.vue-flow__node:has(.skill-node--expanded)) {
  z-index: 30 !important;
}

.skill-node__title--cyclable {
  cursor: pointer;
}
</style>
