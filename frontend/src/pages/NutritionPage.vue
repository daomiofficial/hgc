<template>
  <q-page>
    <wrapper-card>
      <!-- HEADER -->
      <wrapper-header :title="$t('nutrition.page.title')">
        <template #info>
          <p class="q-mb-sm">
            {{ $t('nutrition.page.infoDataSource') }}
            <a
              href="https://www.blsdb.de"
              target="_blank"
              rel="noopener"
              class="text-primary"
            >blsdb.de</a>, {{ $t('nutrition.page.infoDataLicense') }}
          </p>

          <p class="q-mb-none">
            {{ $t('nutrition.page.infoLocal') }}
          </p>
        </template>
      </wrapper-header>

      <!-- DATE NAVIGATION: Tag wechseln -->
      <q-card-section
        class="row items-center justify-center"
        style="height: 60px"
      >
        <DateNavigation
          v-model="selectedDate"
          mode="day"
          show-today
        />
      </q-card-section>

      <q-separator/>

      <!-- MAIN VALUE: CALORIES -->
      <q-card-section class="calorie-hero row items-center justify-center q-col-gutter-lg">
        <div class="col-auto">
          <div class="calorie-ring">
            <svg
              class="calorie-ring__svg"
              viewBox="0 0 200 200"
              aria-hidden="true"
            >
              <!-- empty baseline ring -->
              <circle
                class="calorie-ring__track"
                cx="100"
                cy="100"
                :r="CALORIE_RING.radius"
                :stroke-width="CALORIE_RING.stroke"
              />

              <!--
                Continuous progress arc. One single flowing line — the
                full circle is the dash, dashoffset hides the unfilled
                part. rotate(-90) starts the arc at 12 o'clock.
              -->
              <circle
                v-if="totalsAvailable && caloriePercent > 0"
                class="calorie-ring__arc"
                cx="100"
                cy="100"
                :r="CALORIE_RING.radius"
                :stroke-width="CALORIE_RING.stroke"
                transform="rotate(-90 100 100)"
                :stroke-dasharray="CALORIE_CIRCUMFERENCE"
                :stroke-dashoffset="calorieArcOffset"
              />

              <!--
                Second lap: same lane, primary color, again starting
                at 12 o'clock. It fills up to 200 % and then stays full.
              -->
              <circle
                v-if="totalsAvailable && calorieOverflowPercent > 0"
                class="calorie-ring__arc calorie-ring__arc--overflow"
                cx="100"
                cy="100"
                :r="CALORIE_RING.radius"
                :stroke-width="CALORIE_RING.stroke"
                transform="rotate(-90 100 100)"
                :stroke-dasharray="CALORIE_CIRCUMFERENCE"
                :stroke-dashoffset="calorieOverflowArcOffset"
              />
            </svg>

            <div class="calorie-center">
              <div class="calorie-number">
                {{ totalsAvailable ? formatNumber(totals.calories) : totalsPlaceholder }}
              </div>

              <div class="calorie-unit">
                kcal
              </div>

              <div class="calorie-lap">
                {{ totalsAvailable
                  ? lapLabel
                  : (totalsLoading
                    ? $t('nutrition.page.loadingShort')
                    : $t('nutrition.page.loadErrorShort')) }}
              </div>
            </div>
          </div>
        </div>

        <div class="col-12 col-sm-auto text-center text-sm-left">
          <div class="hero-label">
            {{ $t('nutrition.page.dailyGoal') }}
          </div>

          <div class="hero-target">
            {{ formatNumber(store.target.calories) }} kcal
          </div>

          <q-chip
            dense
            text-color="white"
            class="hero-status q-mt-sm"
            :color="statusColor"
            :icon="statusIcon"
          >
            {{ statusText }}
          </q-chip>

          <div
            v-if="totalsAvailable"
            class="hero-progress text-caption q-mt-sm"
          >
            {{ $t('nutrition.page.percentReached', {percent: caloriePercent}) }}
          </div>

          <div
            v-else
            class="hero-progress text-caption q-mt-sm"
          >
            {{ totalsPlaceholder }}
          </div>

          <div class="q-mt-md">
            <q-btn
              flat
              dense
              no-caps
              icon="mdi-tune-variant"
              :label="$t('nutrition.page.goals')"
              class="toolbar-btn"
              @click="showSettingsDialog = true"
            />
          </div>
        </div>
      </q-card-section>

      <!-- MACROS -->
      <q-card-section class="q-pt-none">
        <div class="row q-col-gutter-md">
          <div
            v-for="macro in macros"
            :key="macro.key"
            class="col-12 col-sm-4"
          >
            <div
              class="macro-card"
              :style="{ '--macro-color': macro.color }"
            >
              <div class="row items-center no-wrap">
                <q-icon
                  :name="macro.icon"
                  size="17px"
                  class="macro-icon q-mr-xs"
                />

                <div class="macro-name">
                  {{ macro.label }}
                </div>

                <q-space/>

                <div class="macro-percent">
                  {{ totalsAvailable ? `${macro.percent} %` : totalsPlaceholder }}
                </div>
              </div>

              <div class="macro-values">
                <strong>{{ totalsAvailable ? formatNumber(macro.current) : totalsPlaceholder }}</strong>

                <span class="macro-divider">/</span>

                <span class="macro-target">
                  {{ formatNumber(macro.target) }} g
                </span>
              </div>

              <div class="macro-gauge">
                <!-- stage 1: within the daily goal -->
                <div class="macro-gauge__lane">
                  <div
                    class="macro-gauge__fill"
                    :style="{ width: macro.progress + '%' }"
                  />
                </div>

                <!-- stage 2: overflow, starts again from zero -->
                <div class="macro-gauge__lane macro-gauge__lane--overflow">
                  <div
                    class="macro-gauge__fill"
                    :style="{ width: macro.overflow + '%' }"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- MICRONUTRIENTS (collapsible daily totals) -->
        <q-btn
          flat
          no-caps
          class="micronutrients-toggle toolbar-btn"
          :aria-expanded="showMicronutrients"
          aria-controls="micronutrients-panel"
          @click="showMicronutrients = !showMicronutrients"
        >
          <span class="micronutrients-toggle__label">{{ $t('nutrition.page.micronutrients') }}</span>

          <q-icon
            :name="showMicronutrients ? 'mdi-chevron-up' : 'mdi-chevron-down'"
            size="18px"
            class="micronutrients-toggle__chevron"
          />
        </q-btn>

        <q-slide-transition>
          <div
            v-show="showMicronutrients"
            id="micronutrients-panel"
            class="micronutrients-panel"
          >
            <div class="micronutrient-row micronutrient-row--head">
              <span class="micronutrient-label">{{ $t('nutrition.page.nutrient') }}</span>
              <span class="micronutrient-value">{{ $t('nutrition.page.today') }}</span>

              <span class="micronutrient-refs micronutrient-refs--head">
                <span
                  class="micronutrient-ref"
                  :title="$t('nutrition.page.rangeTooltip', {group: DEFAULT_DGE_GROUP_LABEL})"
                >{{ $t('nutrition.page.range') }}</span>
                <span
                  class="micronutrient-ref"
                  :title="$t('nutrition.page.nrvTitle')"
                >EU</span>
              </span>
            </div>

            <div class="micronutrients-reference-note">
              {{ $t('nutrition.page.rangeNote', {group: DEFAULT_DGE_GROUP_LABEL}) }}
            </div>

            <div class="micronutrients-reference-legend">
              <span
                v-for="status in REFERENCE_STATUS_LEGEND"
                :key="status.key"
                class="micronutrients-reference-legend__item"
                :class="'micronutrients-reference-legend__item--' + status.key"
              >{{ referenceStatusLabel(status.key) }}</span>
            </div>

            <div
              v-if="referencesLoading"
              class="micronutrients-reference-loading"
            >
              {{ $t('nutrition.page.referencesLoading') }}
            </div>

            <div
              v-if="micronutrientsLoading"
              class="micronutrients-reference-loading micronutrients-load-state"
            >
              <q-spinner size="12px"/>
              <span>{{ $t('nutrition.page.micronutrientsLoading') }}</span>
            </div>

            <div
              v-else-if="micronutrientsError"
              class="micronutrients-reference-loading micronutrients-load-state micronutrients-load-state--error"
            >
              <q-icon
                name="mdi-alert-circle-outline"
                size="14px"
              />
              <span>{{ $t('nutrition.page.micronutrientsError') }}</span>
              <q-btn
                flat
                dense
                no-caps
                size="sm"
                icon="mdi-refresh"
                :label="$t('nutrition.page.retry')"
                class="toolbar-btn"
                @click="retryMicronutrients"
              />
            </div>

            <div
              v-for="nutrient in micronutrientRows"
              :key="nutrient.code"
              class="micronutrient-row"
            >
              <span
                class="micronutrient-label"
                :title="nutrient.label"
              >{{ nutrient.label }}</span>

              <span class="micronutrient-value">
                <template v-if="nutrient.value === null">
                  –
                </template>

                <template v-else>
                  {{ formatMicronutrient(nutrient.value) }} {{ nutrient.unit }}<span
                    v-if="nutrient.missing > 0"
                    class="micronutrient-partial"
                  >*</span>
                </template>
              </span>

              <span class="micronutrient-refs">
                <span
                  class="micronutrient-ref"
                  :title="nutrient.dge.title"
                >
                  <span
                    class="micronutrient-ref__percent"
                    :class="'micronutrient-ref__percent--' + nutrient.dge.status"
                  >{{ nutrient.dge.percentText }}</span>
                  <span class="micronutrient-ref__amount">{{ nutrient.dge.amountText }}</span>
                </span>

                <span
                  class="micronutrient-ref"
                  :title="nutrient.eu.title"
                >
                  <span
                    class="micronutrient-ref__percent"
                    :class="'micronutrient-ref__percent--' + nutrient.eu.status"
                  >{{ nutrient.eu.percentText }}</span>
                  <span class="micronutrient-ref__amount">{{ nutrient.eu.amountText }}</span>
                </span>
              </span>
            </div>

            <div
              v-if="hasPartialMicronutrients"
              class="micronutrients-note"
            >
              {{ $t('nutrition.page.microPartialNote') }}
            </div>
          </div>
        </q-slide-transition>
      </q-card-section>

      <q-separator/>

      <!-- FOOD SEARCH -->
      <q-card-section class="add-section">
        <div class="add-panel">
          <div class="add-panel__content">
            <div
            class="add-panel__search row items-center no-wrap q-gutter-sm"
            @keydown.enter.capture="onSearchEnterKeydown"
            @keyup.enter="onSearchEnter"
          >
            <q-select
              ref="searchSelectRef"
              v-model="selectedFood"
              :options="searchResults"
              :loading="searchLoading"
              option-label="nameDe"
              option-value="id"
              emit-value
              map-options
              use-input
              hide-selected
              fill-input
              input-debounce="200"
              outlined
              dense
              hide-bottom-space
              :label="searchLabel"
              class="search-field col"
              @filter="onFilter"
              @focus="onSearchFocus"
              @blur="onSearchBlur"
            >
              <template #prepend>
                <q-icon name="mdi-magnify" size="18px"/>
              </template>

              <template #no-option>
                <q-item>
                  <q-item-section class="text-grey">
                    {{ emptySearchText }}
                  </q-item-section>
                </q-item>
              </template>

              <template #option="scope">
                <q-item v-bind="scope.itemProps">
                  <q-item-section>
                    <q-item-label class="row items-center no-wrap">
                      <q-icon
                        v-if="scope.opt.type === 'recipe'"
                        name="mdi-book-open-variant"
                        size="15px"
                        color="secondary"
                        class="q-mr-xs"
                      />

                      <q-icon
                        v-else-if="scope.opt.type === 'custom'"
                        name="mdi-food-apple-outline"
                        size="15px"
                        color="primary"
                        class="q-mr-xs"
                      />

                      <q-icon
                        v-else-if="scope.opt.pinned"
                        name="mdi-pin"
                        size="14px"
                        color="primary"
                        class="q-mr-xs"
                      />

                      <span class="ellipsis">{{ scope.opt.nameDe }}</span>

                      <q-badge
                        v-if="scope.opt.type === 'recipe'"
                        color="secondary"
                        :label="$t('nutrition.page.recipeBadge')"
                        class="q-ml-sm"
                      />

                      <q-badge
                        v-else-if="scope.opt.type === 'custom'"
                        color="primary"
                        :label="$t('nutrition.page.customBadge')"
                        class="q-ml-sm"
                      />
                    </q-item-label>

                    <q-item-label caption class="row items-center no-wrap q-gutter-xs">
                      <template v-if="scope.opt.type === 'recipe'">
                        <span class="ellipsis">
                          {{ scope.opt.ingredientCount }}
                          {{ scope.opt.ingredientCount === 1
                            ? $t('nutrition.page.ingredientSingular')
                            : $t('nutrition.page.ingredientPlural') }} ·
                          {{ formatNumber(scope.opt.totalGrams) }} g
                        </span>
                      </template>

                      <template v-else-if="scope.opt.type === 'custom'">
                        <span class="ellipsis">{{ scope.opt.nameEn }}</span>

                        <span
                          v-if="scope.opt.note"
                          class="ellipsis"
                        >· {{ scope.opt.note }}</span>
                      </template>

                      <template v-else>
                        <span class="ellipsis">{{ scope.opt.nameEn }}</span>

                        <q-badge
                          v-if="scope.opt.state"
                          :color="stateColor(scope.opt.stateBucket)"
                          :label="scope.opt.state"
                        />
                      </template>
                    </q-item-label>
                  </q-item-section>

                  <q-item-section
                    v-if="scope.opt.type !== 'recipe' || scope.opt.recent"
                    side
                  >
                    <div class="row items-center no-wrap">
                      <q-chip
                        v-if="scope.opt.recent"
                        dense
                        square
                        icon="mdi-history"
                        :label="$t('nutrition.page.recently')"
                        color="grey-7"
                        text-color="white"
                        class="option-recent-chip"
                      >
                        <q-tooltip>{{ $t('nutrition.page.recentlyTooltip') }}</q-tooltip>
                      </q-chip>

                      <q-btn
                        v-if="scope.opt.type === 'custom'"
                        flat
                        round
                        dense
                        size="sm"
                        icon="mdi-pencil-outline"
                        color="grey-6"
                        @click.stop.prevent="openCustomFoodEditor(scope.opt)"
                      >
                        <q-tooltip>{{ $t('nutrition.page.editCustomFood') }}</q-tooltip>
                      </q-btn>

                      <q-btn
                        v-if="scope.opt.type !== 'recipe'"
                        flat
                        round
                        dense
                        size="sm"
                        :icon="scope.opt.pinned ? 'mdi-pin' : 'mdi-pin-outline'"
                        :color="scope.opt.pinned ? 'primary' : 'grey-6'"
                        @click.stop.prevent="togglePin(scope.opt)"
                      >
                        <q-tooltip>
                          {{ scope.opt.pinned ? $t('nutrition.page.removePin') : $t('nutrition.page.pin') }}
                        </q-tooltip>
                      </q-btn>
                    </div>
                  </q-item-section>
                </q-item>
              </template>
            </q-select>

            <q-btn
              flat
              round
              class="toolbar-btn"
              icon="mdi-food-apple-outline"
              :aria-label="$t('nutrition.page.customFoods')"
              @click="showCustomFoodLibrary = true"
            >
              <q-tooltip>{{ $t('nutrition.page.customFoods') }}</q-tooltip>
            </q-btn>

            <q-btn
              flat
              round
              class="toolbar-btn recipe-library-btn"
              icon="mdi-bookshelf"
              :aria-label="$t('nutrition.page.manageRecipes')"
              @click="showRecipeLibrary = true"
            >
              <q-tooltip>{{ $t('nutrition.page.manageRecipes') }}</q-tooltip>
            </q-btn>
          </div>

          <div
            v-if="searchError && !store.catalogError"
            class="add-panel__error add-panel__search-error"
          >
            <q-icon name="mdi-alert-circle-outline" size="14px"/>
            <span>{{ $t('nutrition.page.searchLoadError') }}</span>
            <q-btn
              flat
              dense
              no-caps
              size="sm"
              icon="mdi-refresh"
              :label="$t('nutrition.page.retry')"
              class="toolbar-btn add-panel__retry"
              @click="retrySearch"
            />
          </div>

          <div class="add-panel__filters">
            <span class="add-panel__filter-label">
              <q-icon name="mdi-filter-variant" size="14px"/>
              {{ $t('nutrition.page.filter') }}
            </span>

            <q-chip
              dense
              clickable
              :outline="!recipeOnly"
              :color="recipeOnly ? 'primary' : 'grey-7'"
              :text-color="recipeOnly ? 'white' : undefined"
              :icon="recipeOnly ? 'mdi-check' : 'mdi-book-open-variant'"
              @click="toggleRecipeOnly"
            >
              {{ $t('nutrition.page.recipes') }}

              <q-tooltip>{{ $t('nutrition.page.recipesOnlyHint') }}</q-tooltip>
            </q-chip>

            <q-separator
              vertical
              class="add-panel__filter-separator"
            />

            <template v-if="!recipeOnly">
              <span class="add-panel__filter-label">
                {{ $t('nutrition.page.state') }}
              </span>

              <q-chip
                v-for="filter in STATE_FILTERS"
                :key="filter.value"
                dense
                clickable
                :outline="!isStateIncluded(filter.value)"
                :color="isStateIncluded(filter.value) ? 'primary' : 'grey-7'"
                :text-color="isStateIncluded(filter.value) ? 'white' : undefined"
                :icon="isStateIncluded(filter.value) ? 'mdi-check' : undefined"
                @click="toggleStateFilter(filter.value)"
              >
                {{ stateFilterLabel(filter.value) }}

                <q-tooltip>{{ stateFilterDescription(filter.value) }}</q-tooltip>
              </q-chip>

              <q-btn
                v-if="hasStateFilter"
                flat
                dense
                no-caps
                size="sm"
                :label="$t('nutrition.page.showAll')"
                class="toolbar-btn add-panel__clear-filter"
                @click="clearStateFilters"
              />
            </template>

            <span
              v-else
              class="add-panel__filter-note"
            >
              {{ $t('nutrition.page.recipesNoState') }}
            </span>
          </div>

          <q-separator class="add-panel__divider"/>

          <div class="add-panel__amount row q-col-gutter-sm items-center justify-between">
            <div
              ref="amountFieldRef"
              class="col col-sm-6 col-md-5"
            >
              <q-input
                v-if="!weighedMode"
                v-model.number="newGrams"
                type="number"
                min="0"
                step="10"
                outlined
                dense
                hide-bottom-space
                suffix="g"
                :label="$t('nutrition.page.amountEdible')"
              />

              <q-input
                v-else
                :model-value="effectiveGrams"
                type="number"
                outlined
                dense
                readonly
                hide-bottom-space
                suffix="g"
                :label="$t('nutrition.page.amountEdible')"
              />
            </div>

            <div class="col-auto">
              <q-btn
                flat
                round
                no-caps
                class="toolbar-btn add-food-settings-btn"
                :color="weighedMode ? 'primary' : 'grey-7'"
                icon="mdi-cog-outline"
                :aria-label="$t('nutrition.page.portionSettingsAria')"
              >
                <q-tooltip>
                  {{ selectedIsRecipe
                    ? $t('nutrition.page.recipeQuickTooltip')
                    : $t('nutrition.page.portionTooltip') }}
                </q-tooltip>

                <q-menu anchor="bottom right" self="top right">
                  <q-card
                    flat
                    bordered
                    style="min-width: 300px; max-width: 360px; max-height: 80vh; overflow-y: auto;"
                  >
                    <q-card-section
                      v-if="!selectedIsRecipe"
                      class="q-gutter-y-sm"
                    >
                      <div class="text-subtitle2">
                        {{ $t('nutrition.page.portion') }}
                      </div>

                      <div class="text-caption text-grey-7">
                        {{ $t('nutrition.page.portionHint') }}
                      </div>

                      <q-toggle
                        :model-value="weighedMode"
                        dense
                        :label="$t('nutrition.page.weighedToggle')"
                        @update:model-value="setWeighedMode"
                      />

                      <template v-if="weighedMode">
                        <q-input
                          v-model.number="weighedGrams"
                          type="number"
                          min="0"
                          step="10"
                          outlined
                          dense
                          hide-bottom-space
                          suffix="g"
                          :label="$t('nutrition.page.weighedLabel')"
                        />

                        <q-input
                          v-model.number="edibleShare"
                          type="number"
                          min="1"
                          max="100"
                          step="1"
                          outlined
                          dense
                          hide-bottom-space
                          suffix="%"
                          :label="$t('nutrition.page.edibleShare')"
                        />

                        <div class="text-caption search-filter-label">
                          {{ $t('nutrition.page.edibleResult', {grams: formatNumber(effectiveGrams)}) }}
                        </div>
                      </template>
                    </q-card-section>

                    <q-separator v-if="!selectedIsRecipe"/>

                    <q-card-section class="q-gutter-y-sm">
                      <div class="text-subtitle2">
                        {{ $t('nutrition.page.recipeQuick') }}
                      </div>

                      <div class="text-caption text-grey-7">
                        {{ $t('nutrition.page.recipeQuickHint') }}
                      </div>

                      <div
                        v-for="size in recipeSizes"
                        :key="size.id"
                        class="recipe-size-setting row items-center no-wrap q-gutter-sm"
                      >
                        <span class="recipe-size-setting__label">{{ size.label }}</span>

                        <q-input
                          v-model.number="size.grams"
                          type="number"
                          min="1"
                          step="10"
                          outlined
                          dense
                          hide-bottom-space
                          suffix="g"
                          class="col"
                          @blur="saveRecipeSizes"
                          @keyup.enter="saveRecipeSizes"
                        />
                      </div>

                      <div class="text-caption search-filter-label">
                        {{ $t('nutrition.page.autoSaved') }}
                      </div>
                    </q-card-section>
                  </q-card>
                </q-menu>
              </q-btn>
            </div>
          </div>

          <div
            v-if="selectedIsRecipe"
            class="recipe-size-presets"
          >
            <span class="recipe-size-presets__label">{{ $t('nutrition.page.quickSelect') }}</span>

            <q-chip
              v-for="size in recipeSizes"
              :key="size.id"
              dense
              clickable
              :outline="!isRecipeSizeActive(size)"
              :color="isRecipeSizeActive(size) ? 'primary' : 'grey-7'"
              :text-color="isRecipeSizeActive(size) ? 'white' : undefined"
              :icon="isRecipeSizeActive(size) ? 'mdi-check' : undefined"
              @click="applyRecipeSize(size.grams)"
            >
              {{ size.label }} · {{ formatNumber(size.grams) }} g

              <q-tooltip>
                {{ $t('nutrition.page.recipeQuickAdd', {
                  label: size.label,
                  grams: formatNumber(size.grams)
                }) }}
              </q-tooltip>
            </q-chip>
          </div>

          <div
            v-if="selectedIsRecipe && selectedRecipe"
            class="add-panel__hint"
          >
            <q-icon
              name="mdi-book-open-variant"
              size="14px"
            />

            <span>
              {{ selectedRecipe.ingredients.length === 1
                ? $t('nutrition.page.recipeHintSingular', {
                  count: selectedRecipe.ingredients.length,
                  grams: formatNumber(recipeTotalGrams(selectedRecipe))
                })
                : $t('nutrition.page.recipeHintPlural', {
                  count: selectedRecipe.ingredients.length,
                  grams: formatNumber(recipeTotalGrams(selectedRecipe))
                }) }}
            </span>
          </div>

          <div
            v-if="store.catalogError"
            class="add-panel__error"
          >
            <q-icon name="mdi-alert-circle-outline" size="14px"/>
            <span>{{ $t('nutrition.page.catalogError') }}</span>
            <q-btn
              flat
              dense
              no-caps
              size="sm"
              icon="mdi-refresh"
              :label="$t('nutrition.page.retry')"
              :loading="store.catalogLoading"
              class="toolbar-btn add-panel__retry"
              @click="retryCatalog"
            />
          </div>
          </div>

          <q-btn
            unelevated
            no-caps
            color="primary"
            :label="$t('nutrition.page.add')"
            icon-right="mdi-chevron-down"
            class="add-food-btn add-panel__submit"
            :loading="addingFood"
            :disable="!selectedFood || effectiveGrams <= 0 || (selectedIsRecipe && !selectedRecipe) || addingFood"
            @click="addSelectedFood"
          />
        </div>
      </q-card-section>

      <q-separator/>

      <!-- ENTRIES OF THE SELECTED DAY -->
      <q-card-section>
        <div class="row items-center q-mb-sm">
          <div class="text-subtitle1 text-weight-medium">
            {{ $t('nutrition.page.entries') }}
            <span class="text-caption">{{ dayLabel }}</span>
          </div>

          <q-space/>

          <q-btn
            flat
            dense
            no-caps
            icon="mdi-restore"
            :label="$t('nutrition.page.resetDay')"
            class="toolbar-btn"
            :disable="entries.length === 0"
            @click="resetDay"
          />
        </div>

        <div
          v-if="totalsLoading"
          class="entries-load-state"
        >
          <q-spinner size="14px"/>
          <span>{{ $t('nutrition.page.nutrientsLoading') }}</span>
        </div>

        <div
          v-else-if="totalsHasError"
          class="entries-load-state entries-load-state--error"
        >
          <q-icon
            name="mdi-alert-circle-outline"
            size="15px"
          />
          <span>{{ $t('nutrition.page.entriesLoadError') }}</span>
          <q-btn
            flat
            dense
            no-caps
            size="sm"
            icon="mdi-refresh"
            :label="$t('nutrition.page.retry')"
            class="toolbar-btn"
            @click="retryEntryFoods"
          />
        </div>

        <div
          v-if="entries.length === 0"
          class="entries-empty text-caption"
        >
          {{ $t('nutrition.page.noEntries') }}
        </div>

        <q-list
          v-else
          separator
          class="entries-list"
        >
          <template
            v-for="(row, index) in entryRows"
            :key="row.key"
          >
            <template v-if="row.type === 'recipe'">
              <q-item class="recipe-entry">
                <q-item-section avatar>
                  <q-btn
                    flat
                    round
                    dense
                    :icon="isRecipeEntryExpanded(row.entry.id)
                      ? 'mdi-chevron-up'
                      : 'mdi-chevron-down'"
                    class="toolbar-btn"
                    :aria-label="isRecipeEntryExpanded(row.entry.id)
                      ? $t('nutrition.page.hideIngredients')
                      : $t('nutrition.page.showIngredients')"
                    @click="toggleRecipeEntry(row.entry.id)"
                  >
                    <q-tooltip>
                      {{ isRecipeEntryExpanded(row.entry.id)
                        ? $t('nutrition.page.hideIngredients')
                        : $t('nutrition.page.showIngredients') }}
                    </q-tooltip>
                  </q-btn>
                </q-item-section>

                <q-item-section>
                  <q-item-label class="row items-center no-wrap">
                    <q-icon
                      name="mdi-book-open-variant"
                      size="15px"
                      color="secondary"
                      class="q-mr-xs"
                    />

                    <span class="ellipsis">{{ row.name }}</span>

                    <q-badge
                      color="secondary"
                      :label="$t('nutrition.page.recipeBadge')"
                      class="q-ml-sm"
                    />
                  </q-item-label>

                  <q-item-label caption>
                    {{ formatNumber(row.grams) }} g ·
                    <span :style="{ color: NUTRIENT_COLORS.calories }">
                      {{ row.formatted.calories }} kcal
                    </span> ·
                    <span :style="{ color: NUTRIENT_COLORS.carbs }">
                      KH {{ row.formatted.carbs }} g
                    </span> ·
                    <span :style="{ color: NUTRIENT_COLORS.protein }">
                      P {{ row.formatted.protein }} g
                    </span> ·
                    <span :style="{ color: NUTRIENT_COLORS.fat }">
                      F {{ row.formatted.fat }} g
                    </span>
                    <span
                      v-if="row.partial"
                      class="entry-partial"
                      :title="$t('nutrition.page.partialTitle')"
                    >*</span>
                    <q-btn
                      v-if="row.hasError"
                      flat
                      dense
                      no-caps
                      size="sm"
                      icon="mdi-refresh"
                      :label="$t('nutrition.page.retry')"
                      class="toolbar-btn entry-row-retry"
                      @click="retryFoodIds(row.errorFoodIds)"
                    />
                  </q-item-label>
                </q-item-section>

                <q-item-section side>
                  <div class="row items-center no-wrap">
                    <q-input
                      v-model.number="gramsDraft[index]"
                      type="number"
                      min="0"
                      step="10"
                      outlined
                      dense
                      hide-bottom-space
                      suffix="g"
                      class="entry-grams"
                      @change="value => commitGramsFromChange(index, value)"
                      @blur="commitGrams(index, $event)"
                      @keyup.enter="commitGrams(index, $event)"
                    />

                    <q-btn
                      flat
                      round
                      dense
                      icon="mdi-close"
                      class="toolbar-btn q-ml-xs"
                      @click="removeEntry(index)"
                    />
                  </div>
                </q-item-section>
              </q-item>

              <q-slide-transition>
                <div
                  v-show="isRecipeEntryExpanded(row.entry.id)"
                  class="recipe-entry__ingredients"
                >
                  <div
                    v-for="ingredientRow in row.ingredientRows"
                    :key="ingredientRow.key"
                    class="recipe-ingredient-row"
                  >
                    <div class="recipe-ingredient-row__main">
                      <span class="recipe-ingredient-row__name">
                        {{ ingredientRow.status === 'loading'
                          ? $t('nutrition.page.loadingShort')
                          : ingredientRow.name || ingredientRow.ingredient.foodId }}
                      </span>

                      <span class="recipe-ingredient-row__values">
                        <span :style="{ color: NUTRIENT_COLORS.calories }">
                          {{ ingredientRow.formatted.calories }} kcal
                        </span> ·
                        <span :style="{ color: NUTRIENT_COLORS.carbs }">
                          KH {{ ingredientRow.formatted.carbs }} g
                        </span> ·
                        <span :style="{ color: NUTRIENT_COLORS.protein }">
                          P {{ ingredientRow.formatted.protein }} g
                        </span> ·
                        <span :style="{ color: NUTRIENT_COLORS.fat }">
                          F {{ ingredientRow.formatted.fat }} g
                        </span>
                      </span>
                    </div>

                    <div class="recipe-ingredient-row__actions">
                      <q-input
                        v-model.number="ingredientDrafts[ingredientDraftKey(row.entry, ingredientRow.ingredientIndex)]"
                        type="number"
                        min="0"
                        step="10"
                        outlined
                        dense
                        hide-bottom-space
                        suffix="g"
                        class="recipe-ingredient-grams"
                        @change="value => commitIngredientFromChange(index, ingredientRow.ingredientIndex, value)"
                        @blur="commitIngredient(index, ingredientRow.ingredientIndex, $event)"
                        @keyup.enter="commitIngredient(index, ingredientRow.ingredientIndex, $event)"
                      />

                      <q-btn
                        v-if="ingredientRow.status === 'error'"
                        flat
                        round
                        dense
                        size="sm"
                        icon="mdi-refresh"
                        class="toolbar-btn entry-row-retry"
                        :aria-label="$t('nutrition.page.retry')"
                        @click="retryFoodIds([ingredientRow.foodId])"
                      >
                        <q-tooltip>{{ $t('nutrition.page.retry') }}</q-tooltip>
                      </q-btn>

                      <q-btn
                        flat
                        round
                        dense
                        size="sm"
                        icon="mdi-delete-outline"
                        class="toolbar-btn"
                        color="grey-7"
                        :aria-label="$t('nutrition.page.removeIngredient')"
                        @click="removeRecipeIngredient(index, ingredientRow.ingredientIndex)"
                      >
                        <q-tooltip>{{ $t('nutrition.page.removeIngredient') }}</q-tooltip>
                      </q-btn>
                    </div>
                  </div>
                </div>
              </q-slide-transition>
            </template>

            <q-item v-else>
              <q-item-section>
                <q-item-label>
                  {{ row.name }}
                </q-item-label>

                <q-item-label caption>
                  {{ formatNumber(row.grams) }} g ·
                  <span :style="{ color: NUTRIENT_COLORS.calories }">
                    {{ row.formatted.calories }} kcal
                  </span> ·
                  <span :style="{ color: NUTRIENT_COLORS.carbs }">
                    KH {{ row.formatted.carbs }} g
                  </span> ·
                  <span :style="{ color: NUTRIENT_COLORS.protein }">
                    P {{ row.formatted.protein }} g
                  </span> ·
                  <span :style="{ color: NUTRIENT_COLORS.fat }">
                    F {{ row.formatted.fat }} g
                  </span>

                  <template v-if="entryWeighedLabel(row.entry)">
                    · {{ entryWeighedLabel(row.entry) }}
                  </template>

                  <q-btn
                    v-if="row.hasError"
                    flat
                    dense
                    no-caps
                    size="sm"
                    icon="mdi-refresh"
                    :label="$t('nutrition.page.retry')"
                    class="toolbar-btn entry-row-retry"
                    @click="retryFoodIds(row.errorFoodIds)"
                  />
                </q-item-label>
              </q-item-section>

              <q-item-section side>
                <div class="row items-center no-wrap">
                  <q-btn
                    flat
                    round
                    dense
                    size="sm"
                    :icon="store.isPinned(row.entry.foodId) ? 'mdi-pin' : 'mdi-pin-outline'"
                    :color="store.isPinned(row.entry.foodId) ? 'primary' : 'grey-6'"
                    class="toolbar-btn q-mr-xs"
                    @click="toggleEntryPin(row.entry)"
                  >
                    <q-tooltip>
                      {{ store.isPinned(row.entry.foodId) ? $t('nutrition.page.removePin') : $t('nutrition.page.pin') }}
                    </q-tooltip>
                  </q-btn>

                  <q-input
                    v-model.number="gramsDraft[index]"
                    type="number"
                    min="0"
                    step="10"
                    outlined
                    dense
                    hide-bottom-space
                    suffix="g"
                    class="entry-grams"
                    @change="value => commitGramsFromChange(index, value)"
                    @blur="commitGrams(index, $event)"
                    @keyup.enter="commitGrams(index, $event)"
                  />

                  <q-btn
                    flat
                    round
                    dense
                    icon="mdi-close"
                    class="toolbar-btn q-ml-xs"
                    @click="removeEntry(index)"
                  />
                </div>
              </q-item-section>
            </q-item>
          </template>
        </q-list>
      </q-card-section>
    </wrapper-card>

    <!-- SETTINGS DIALOG: Tagesziele -->
    <q-dialog v-model="showSettingsDialog">
      <q-card style="width: 450px; max-width: 90vw;">
        <q-card-section class="row items-center">
          <div class="text-h6">
            {{ $t('nutrition.page.settingsTitle') }}
          </div>

          <q-space/>

          <q-btn
            flat
            round
            dense
            icon="close"
            v-close-popup
          />
        </q-card-section>

        <q-separator/>

        <q-card-section>
          <q-input
            v-for="field in targetFields"
            :key="field.key"
            :model-value="store.target[field.key]"
            class="values-field"
            type="number"
            :min="0"
            :step="field.step"
            outlined
            dense
            hide-bottom-space
            :label="field.label"
            :suffix="field.suffix"
            @update:model-value="value => store.setTarget(field.key, value)"
          >
            <template #prepend>
              <q-icon
                name="circle"
                size="10px"
                :style="{ color: field.color }"
              />
            </template>
          </q-input>

          <div class="values-hint text-caption q-mt-md">
            <q-icon name="mdi-content-save-outline" size="14px"/>
            {{ $t('nutrition.page.autoSaved') }}
          </div>
        </q-card-section>

        <q-card-actions align="right">
          <q-btn
            color="primary"
            :label="$t('nutrition.page.done')"
            v-close-popup
          />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- RECIPE LIBRARY -->
    <NutritionRecipeLibraryDialog
      v-model="showRecipeLibrary"
    />

    <!-- CUSTOM FOODS -->
    <NutritionCustomFoodLibraryDialog
      v-model="showCustomFoodLibrary"
    />

    <NutritionCustomFoodDialog
      v-model="showCustomFoodDialog"
      :food="editingCustomFood"
      @saved="onCustomFoodSaved"
    />

    <!-- Kurzes Eintrags-Feedback: HE1 (Food) / HE1+2 (Rezept), je Zuwachs eine Schicht -->
    <HealOverlay
      v-for="layer in entryHealLayers"
      :key="layer.id"
      :active="layer.active"
      :variant="layer.variant"
    />
  </q-page>
</template>

<script setup>
// region IMPORTS
import {computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch} from 'vue'
import {useQuasar} from 'quasar'
import {useI18n} from 'vue-i18n'

import {getLocalDateKey} from '@/utils/dateUtils'
import {
  NUTRIENT_CODES,
  collectNutritionFoodIds,
  useStoreNutrition
} from '@/stores/nutrition/storeNutrition'
import {
  MACRO_SERIES,
  NUTRIENT_SERIES,
  STATE_BUCKET_COLORS
} from '@/stores/nutrition/nutritionDefinitions'
import {STATE_FILTERS} from '@/services/nutrition/nutritionSearch'
import {
  isRecipeId,
  recipeEntryIngredients,
  recipeIdFromSearchId,
  recipeTotalGrams
} from '@/services/nutrition/nutritionRecipeModel'
import {isNumericNutrient} from '@/services/nutrition/nutritionCatalogService'
import {parseNutritionSearchInput} from '@/services/nutrition/nutritionSearchInput'
import {
  DEFAULT_DGE_GROUP_ID,
  DEFAULT_DGE_GROUP_LABEL,
  getReferencePair,
  getReferencePercent,
  getReferenceStatusKey,
  loadMicronutrientReferences
} from '@/services/nutrition/nutritionReferences'

import {useSkillTrackingFeedback} from '@/composables/useSkillTrackingFeedback'
import HealOverlay from '@/components/overlay/HealOverlay.vue'
import {syncHealBuffFromNutrition} from '@/services/buffs/nutritionBuffBridge'
import {useStoreConfig} from '@/stores/storeConfig'
import NutritionRecipeLibraryDialog from '@/components/nutrition/NutritionRecipeLibraryDialog.vue'
import NutritionCustomFoodLibraryDialog from '@/components/nutrition/NutritionCustomFoodLibraryDialog.vue'
import NutritionCustomFoodDialog from '@/components/nutrition/NutritionCustomFoodDialog.vue'
import DateNavigation from '@/components/general/DateNavigation.vue'
import WrapperCard from '@/components/wrapper/WrapperCard.vue'
import WrapperHeader from '@/components/wrapper/WrapperHeader.vue'
// endregion

// region CONSTANTS
// Anzeige-Metadaten (Label, Farbe, Icon) kommen aus nutritionDefinitions,
// damit Tracker und Statistik dieselben Farben verwenden.
const MACRO_DEFINITIONS = MACRO_SERIES

// Farben der Nährwerte – dieselben Werte wie in der Statistik.
const NUTRIENT_COLORS = Object.freeze(
  Object.fromEntries(
    NUTRIENT_SERIES.map(series => [series.key, series.color])
  )
)

const NUTRIENT_KEYS = Object.freeze(Object.keys(NUTRIENT_CODES))

const CALORIE_RING = {
  radius: 84,
  stroke: 16
}

const CALORIE_CIRCUMFERENCE = 2 * Math.PI * CALORIE_RING.radius
// endregion

// region VARIABLES
const $q = useQuasar()
const {t, locale} = useI18n()

const store = useStoreNutrition()
const storeConfig = useStoreConfig()
const {announce: announceRewards, pointFromEvent} = useSkillTrackingFeedback()

function announceNutritionXp(amount, point = null) {
  const xp = Math.max(0, Math.round(Number(amount) || 0))

  if (xp <= 0) {
    return
  }

  announceRewards({
    result: {
      rewards: {mastery: 0, xp},
      skill: {title: t('nutrition.page.title')}
    },
    point
  })
}

/** Anker für das XP-Feedback: linker Anfang des Menge-Inputs. */
const amountFieldRef = ref(null)

function amountFieldPoint() {
  const element = amountFieldRef.value

  if (!element?.getBoundingClientRect) {
    return null
  }

  const field = element.querySelector('.q-field') ?? element
  const rect = field.getBoundingClientRect()

  return {
    x: Math.round(rect.left + 14),
    y: Math.round(rect.top + rect.height / 2)
  }
}

/** Linker Anfang des gerade fokussierten Mengen-Inputs. */
function activeInputPoint() {
  if (typeof document === 'undefined') {
    return null
  }

  const element = document.activeElement

  if (!element?.getBoundingClientRect) {
    return null
  }

  const rect = element.getBoundingClientRect()

  if (!rect.width || !rect.height) {
    return null
  }

  return {
    x: Math.round(rect.left + 14),
    y: Math.round(rect.top + rect.height / 2)
  }
}

const ENTRY_HEAL_DURATION_MS = 4000
const ENTRY_HEAL_FADE_MS = 1000
const ENTRY_HEAL_MAX_LAYERS = 12
const entryHealLayers = ref([])
const entryHealTimers = new Set()
let entryHealSequence = 0

function scheduleEntryHealCleanup(layer) {
  const deactivateTimer = setTimeout(() => {
    entryHealTimers.delete(deactivateTimer)

    const current = entryHealLayers.value.find(item => item.id === layer.id)

    if (!current) {
      return
    }

    current.active = false

    const removeTimer = setTimeout(() => {
      entryHealTimers.delete(removeTimer)
      entryHealLayers.value = entryHealLayers.value.filter(
        item => item.id !== layer.id
      )
    }, ENTRY_HEAL_FADE_MS + 100)

    entryHealTimers.add(removeTimer)
  }, ENTRY_HEAL_DURATION_MS)

  entryHealTimers.add(deactivateTimer)
}

/**
 * Kurzes Eintrags-Feedback (HE1 bei Food, HE1+2 bei Rezept); unabhängig
 * vom Heilungs-Buff. Jeder Zuwachs startet eine eigene Schicht, sodass
 * mehrfaches Hochzählen mehr Funken übereinander legt.
 */
function playEntryHealFeedback(entryType = 'food') {
  if (storeConfig.settings.buffAnimationsEnabled !== true) {
    return
  }

  if (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  ) {
    return
  }

  const layer = {
    id: ++entryHealSequence,
    variant: entryType === 'recipe' ? 'neon-aqua' : 'neon',
    active: true
  }
  const next = [...entryHealLayers.value, layer]

  entryHealLayers.value = next.length > ENTRY_HEAL_MAX_LAYERS
    ? next.slice(next.length - ENTRY_HEAL_MAX_LAYERS)
    : next

  scheduleEntryHealCleanup(layer)
}

function syncNutritionHealBuff(previousCalories) {
  return syncHealBuffFromNutrition({
    dateKey: selectedDateKey.value,
    caloriesBefore: previousCalories,
    caloriesAfter: toNumber(totals.calories),
    targetCalories: toNumber(store.target.calories)
  })
}

// Aktuell angezeigter Tag (über die Datumsnavigation umschaltbar).
const selectedDate = ref(new Date())

// Datums-Schlüssel (YYYY-MM-DD) des angezeigten Tages.
const selectedDateKey = computed(() => getLocalDateKey(selectedDate.value))

// Ist der angezeigte Tag der heutige?
const isToday = computed(() => selectedDateKey.value === getLocalDateKey())

// Kurzbezeichnung des angezeigten Tages für Überschriften.
const dayLabel = computed(() => {
  if (isToday.value) {
    return t('nutrition.page.todayLabel')
  }

  return `· ${selectedDate.value.toLocaleDateString(locale.value === 'de' ? 'de-DE' : 'en-US', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit'
  })}`
})

// Suchfeld
const searchSelectRef = ref(null)
const searchResults = ref([])
const searchLoading = ref(false)
const selectedFood = ref(null)
const newGrams = ref(100)
const searchQuery = ref('')

// Rezept-Filter im Haupt-Suchfeld und Rezept-Bibliothek.
const recipeOnly = ref(false)
const showRecipeLibrary = ref(false)
const showCustomFoodLibrary = ref(false)
const showCustomFoodDialog = ref(false)
const editingCustomFood = ref(null)
const expandedRecipeEntries = reactive({})

// Zutaten-Eingaben der aufgeklappten Rezept-Einträge:
// `${entryId}:${ingredientIndex}` -> Gramm (angezeigte Menge).
const ingredientDrafts = reactive({})

// Zustands-Einschlussfilter (leer = alle anzeigen).
const includedStates = ref([])

// Laufende Suchanfrage: ältere Antworten dürfen neuere nicht überschreiben.
let searchRequestId = 0
let activeSearchPromise = null
let activeSearchQuery = null
const searchError = ref(null)

// Suchbegriff, zu dem die aktuell angezeigten Treffer gehören.
let searchResultsQuery = null

// Auswahl vor dem Enter-Druck (QSelect wählt ggf. selbst beim Keydown).
let selectionBeforeEnter = null

// Menge aus dem Suchtext vor dem Enter-Druck (QSelect ersetzt den Text).
let amountBeforeEnter = null

// Optionale Eingabe "gewogen mit Knochen/Schale". Gerechnet wird immer
// mit der essbaren Menge; die Rohmenge ist nur eine Herkunftsangabe.
const weighedMode = ref(false)
const weighedGrams = ref(0)
const edibleShare = ref(100)

// Einstellungen (Tagesziele) liegen in einem Dialog, damit die Seite
// schlank bleibt.
const showSettingsDialog = ref(false)

// Gramm-Eingaben der Einträge (entkoppelt vom Store, damit Tippen nicht
// bei jedem Zeichen gespeichert wird; übernommen beim Verlassen/Fertig).
const gramsDraft = reactive({})

// Lazy Shard-Status der Einträge: foodId -> laufende Requests / Fehler.
// Die Zeilenanzeige leitet daraus Lade-/Fehlerzustände ab, statt stille
// 0-Werte oder rohe IDs zu zeigen.
const entryFoodPending = reactive({})
const entryFoodErrors = reactive({})

// Mikronährstoff-Tageswerte; standardmäßig eingeklappt und erst beim
// Aufklappen berechnet (inkl. eigenem Lade-/Fehlerzustand).
const showMicronutrients = ref(false)
const micronutrients = ref([])
const micronutrientsLoading = ref(false)
const micronutrientsError = ref(null)
const micronutrientReferences = ref(null)
const referencesLoading = ref(false)
const micronutrientCache = new Map()
let micronutrientRequestId = 0

// Verhindert doppeltes Absenden, während die Nährwerte des gewählten Foods
// noch per Shard nachgeladen werden.
const addingFood = ref(false)

const entries = computed(() => store.getEntries(selectedDateKey.value))

const totals = reactive({
  calories: 0,
  carbs: 0,
  protein: 0,
  fat: 0
})

const targetFields = computed(() => NUTRIENT_SERIES.map(({key, suffix, color}) => ({
  key,
  label: t(`nutrition.nutrients.${key}`),
  suffix,
  color,
  step: key === 'calories' ? 10 : 1
})))

const numberFormatter = new Intl.NumberFormat('de-DE', {
  maximumFractionDigits: 1
})

// Mikros können sehr klein sein (z. B. Vitamin B12). Zwei Nachkommastellen
// reichen für die normale Anzeige; unter 1 g/mg/µg bleiben drei
// signifikante Stellen, damit aus 0,004 nicht fälschlich "0" wird.
const micronutrientFormatter = new Intl.NumberFormat('de-DE', {
  maximumFractionDigits: 2
})

const micronutrientPreciseFormatter = new Intl.NumberFormat('de-DE', {
  maximumSignificantDigits: 3
})
// endregion

// region COMPUTED
/**
 * Menge, mit der gerechnet wird. Im normalen Modus die eingegebene
 * essbare Menge, im "gewogen"-Modus das Ergebnis aus Rohgewicht und
 * essbarem Anteil.
 */
const effectiveGrams = computed(() => {
  if (!weighedMode.value) {
    return toNumber(newGrams.value)
  }

  const share = Math.min(100, toNumber(edibleShare.value))

  return Math.round(toNumber(weighedGrams.value) * share / 100)
})

const hasStateFilter = computed(() => includedStates.value.length > 0)

const searchLabel = computed(() => (
  recipeOnly.value
    ? t('nutrition.page.searchRecipePlaceholder')
    : t('nutrition.page.searchFoodPlaceholder')
))

const selectedIsRecipe = computed(() => isRecipeId(selectedFood.value))

const selectedRecipe = computed(() => {
  const recipeId = recipeIdFromSearchId(selectedFood.value)

  return recipeId ? store.getRecipe(recipeId) : null
})

const emptySearchText = computed(() => {
  if (searchError.value) {
    return t('nutrition.page.searchLoadError')
  }

  if (searchQuery.value.trim() === '') {
    if (recipeOnly.value) {
      return t('nutrition.page.noRecipes')
    }

    return t('nutrition.page.noPinsOrRecipes')
  }

  if (recipeOnly.value) {
    return t('nutrition.page.noRecipeFound')
  }

  if (hasStateFilter.value) {
    return t('nutrition.page.noFilterMatch')
  }

  return t('nutrition.page.noResults')
})

const macros = computed(() => MACRO_DEFINITIONS.map(definition => {
  const percent = getPercent(
    totals[definition.key],
    store.target[definition.key]
  )

  return {
    ...definition,
    label: t(`nutrition.nutrients.${definition.key}`),
    current: totals[definition.key],
    target: store.target[definition.key],
    percent,
    progress: Math.min(100, percent),
    overflow: Math.min(100, Math.max(0, percent - 100))
  }
}))

const dayFoodIds = computed(() => collectNutritionFoodIds(entries.value))

const dayFoodErrors = computed(() => (
  dayFoodIds.value.filter(foodId => Boolean(entryFoodErrors[foodId]))
))

const totalsLoading = computed(() => (
  dayFoodIds.value.some(foodId => (entryFoodPending[foodId] ?? 0) > 0)
))

const totalsHasError = computed(() => dayFoodErrors.value.length > 0)

const totalsAvailable = computed(() => (
  !totalsLoading.value && !totalsHasError.value
))

const totalsPlaceholder = computed(() => (
  totalsLoading.value ? '…' : '–'
))

/**
 * Vorbereitete Listenzeilen inkl. Nährwerte, Zutaten und Lade-/Fehlerstatus.
 * Statt pro Template-Aufruf mehrfach Nährwerte zu berechnen, wird jede
 * Zeile einmal aus den geladenen Shards/Custom-Foods aufgebaut und reaktiv
 * aktualisiert, sobald ein Shard eintrifft (Pending/Error-Map + Revision).
 */
const entryRows = computed(() => {
  const revision = store.foodCatalogRevision

  return entries.value.map((entry, index) => (
    buildEntryRow(entry, index, revision)
  ))
})

const hasPartialMicronutrients = computed(() => (
  micronutrients.value.some(nutrient => (
    nutrient.value !== null && nutrient.missing > 0
  ))
))

// S/M/L/XL-Schnellwahl (Gramm) aus dem Tagebuch (Sync + Fullbackup).
const recipeSizes = computed(() => store.recipeSizes)

/**
 * Mikro-Zeilen plus DGE-/EU-Referenz. Die Referenzen werden erst beim
 * Öffnen des Panels geladen; bis dahin bleiben die Zellen leer (–).
 */
const micronutrientRows = computed(() => (
  micronutrients.value.map(nutrient => {
    const references = getReferencePair(
      micronutrientReferences.value,
      nutrient.code
    )

    return {
      ...nutrient,
      dge: buildReferenceCell(nutrient, references.dge),
      eu: buildReferenceCell(nutrient, references.eu)
    }
  })
))

const remainingCalories = computed(() => (
  toNumber(store.target.calories) - totals.calories
))

const hasCalorieTarget = computed(() => toNumber(store.target.calories) > 0)

const caloriePercent = computed(() => getPercent(
  totals.calories,
  store.target.calories
))

/**
 * Continuous calorie arc. We draw the full circle as a dash and use
 * the dash offset to hide the part that is not filled yet. That keeps
 * the line unbroken (no gaps between segments) and starts at the top.
 *
 * This arc only covers the first lap (0–100 % of the daily goal);
 * everything beyond that is drawn by the overflow arc below.
 */
const calorieArcOffset = computed(() => (
  CALORIE_CIRCUMFERENCE * (1 - Math.min(100, caloriePercent.value) / 100)
))

/**
 * Second lap: the surplus above the daily goal, starting at 12 o'clock
 * on the same lane. It fills from 0 to 100 % of the goal again, so 200 %
 * of the target is a completely filled second lap.
 *
 * Beyond 200 % the second lap simply stays full – no third lap, no
 * further animation.
 *
 * A surplus is not a warning by itself – some people want to gain
 * weight – so this uses the app's primary color, not an alert color.
 */
const calorieOverflowPercent = computed(() => (
  Math.min(100, Math.max(0, caloriePercent.value - 100))
))

const calorieOverflowArcOffset = computed(() => (
  CALORIE_CIRCUMFERENCE * (1 - calorieOverflowPercent.value / 100)
))

const statusText = computed(() => {
  if (totalsLoading.value) {
    return t('nutrition.page.loadingShort')
  }

  if (totalsHasError.value) {
    return t('nutrition.page.loadErrorShort')
  }

  if (!hasCalorieTarget.value) {
    return t('nutrition.page.noGoal')
  }

  if (remainingCalories.value < 0) {
    return t('nutrition.page.overGoal', {kcal: formatNumber(Math.abs(remainingCalories.value))})
  }

  if (remainingCalories.value === 0) {
    return t('nutrition.page.goalReached')
  }

  return t('nutrition.page.remaining', {kcal: formatNumber(remainingCalories.value)})
})

/**
 * Below the daily goal the chip uses the calmer secondary color. It
 * switches to primary exactly when the goal is reached (current >=
 * target), not when the rounded percentage happens to show 100 %.
 * A surplus is still not a warning (some people want to gain weight),
 * so it never turns red.
 */
const statusColor = computed(() => {
  if (!totalsAvailable.value || !hasCalorieTarget.value) {
    return 'grey-6'
  }

  return totals.calories >= toNumber(store.target.calories)
    ? 'primary'
    : 'secondary'
})

const statusIcon = computed(() => {
  if (totalsLoading.value) {
    return 'mdi-loading'
  }

  if (totalsHasError.value) {
    return 'mdi-alert-circle-outline'
  }

  if (!hasCalorieTarget.value) {
    return 'mdi-flag-outline'
  }

  if (remainingCalories.value < 0) {
    return 'mdi-arrow-up-circle-outline'
  }

  if (remainingCalories.value === 0) {
    return 'mdi-check-circle-outline'
  }

  return 'mdi-food-apple-outline'
})

/**
 * Which lap the ring is showing. The display is capped at 200 %, so
 * there is no third lap – above the cap the label just says so.
 */
const lapLabel = computed(() => {
  if (caloriePercent.value >= 200) {
    return t('nutrition.page.maximum')
  }

  return calorieOverflowPercent.value > 0
    ? t('nutrition.page.secondLap')
    : t('nutrition.page.firstLap')
})
// endregion

// region LIFECYCLE HOOKS
onMounted(async () => {
  markPerformance('nutrition:mount-start')

  // Diary first: nur lokale Nutzerdaten laden und sofort rendern. Katalog
  // (Index + Manifest) und Shards laufen danach asynchron an, ohne den
  // ersten sinnvollen Frame zu blockieren.
  await store.loadStore()
  syncGramsDraft()
  applyLoadedTotals()
  markPerformance('nutrition:diary-rendered')

  void store.loadCatalog().then(() => {
    markPerformance('nutrition:catalog-ready')
    measurePerformance(
      'nutrition:mount-to-catalog-ready',
      'nutrition:mount-start',
      'nutrition:catalog-ready'
    )
  })

  // Worker + Such-Corpus im Idle vorwärmen (läuft getrennt vom Diary-Start).
  void store.prepareSearch()

  // Setzt synchron die Pending-Marker, bevor der erste Diary-Frame mit
  // Einträgen gerendert wird (sonst wäre kurz ein falscher 0-Stand sichtbar).
  const initialTotals = refreshTotals()

  await nextTick()
  markPerformance('nutrition:diary-interactive')
  measurePerformance(
    'nutrition:mount-to-diary-interactive',
    'nutrition:mount-start',
    'nutrition:diary-interactive'
  )

  void initialTotals.then(() => {
    markPerformance('nutrition:entries-ready')
    measurePerformance(
      'nutrition:diary-to-entries-ready',
      'nutrition:diary-rendered',
      'nutrition:entries-ready'
    )
  })
})

onBeforeUnmount(() => {
  micronutrientRequestId++
  searchRequestId++
  activeSearchPromise = null
  activeSearchQuery = null
  entryHealTimers.forEach(timer => clearTimeout(timer))
  entryHealTimers.clear()
  entryHealLayers.value = []
})

/**
 * Beim Umschalten des Tages: Gramm-Eingaben auf den neuen Tag setzen und
 * die Summen für diesen Tag neu berechnen. Mikro-Werte werden verworfen und
 * nur bei geöffneter Liste neu aufgebaut (Cache verhindert Doppelarbeit).
 */
watch(selectedDateKey, async () => {
  syncGramsDraft()
  Object.keys(expandedRecipeEntries).forEach(key => delete expandedRecipeEntries[key])
  micronutrientRequestId++
  micronutrients.value = []
  micronutrientsLoading.value = false
  micronutrientsError.value = null
  applyLoadedTotals()
  await refreshTotals()
})

/**
 * Referenzwerte + Mikronährstoffe erst laden, wenn die Mikro-Liste wirklich
 * geöffnet wird. Die Makros der Seite brauchen sie nicht.
 */
watch(showMicronutrients, visible => {
  if (visible) {
    ensureMicronutrientReferences()
    void refreshMicronutrients()
  }
})

/**
 * Rezept auswählen: Menge mit der Rezept-Gesamtmenge vorbelegen und die
 * "gewogen"-Option zurücksetzen (sie gilt nur für einzelne Lebensmittel).
 */
watch(selectedFood, value => {
  if (!isRecipeId(value)) {
    return
  }

  const recipeId = recipeIdFromSearchId(value)
  const recipe = recipeId ? store.getRecipe(recipeId) : null

  if (!recipe) {
    return
  }

  weighedMode.value = false
  weighedGrams.value = 0
  edibleShare.value = 100
  newGrams.value = recipeTotalGrams(recipe)
})

/**
 * Nach dem Schließen der Bibliothek die kombinierte Suche aktualisieren,
 * damit neue/geänderte/gelöschte Rezepte sofort im Suchfeld stimmen.
 */
watch(showRecipeLibrary, open => {
  if (open) {
    return
  }

  if (selectedIsRecipe.value && !selectedRecipe.value) {
    selectedFood.value = null
  }

  runSearch(searchQuery.value)
})
// endregion

// region FUNCTIONS
/**
 * Sucht im Katalog-Index und befüllt die Auswahlliste. Eine leere
 * Eingabe zeigt die Pins; ein einzelnes Zeichen wird ignoriert.
 *
 * Eine Zahl am Ende ("Haferdrink 250", "Haferdrink 250 g") landet
 * direkt in der Mengen-Eingabe; gesucht wird nur der Text davor.
 */
function onFilter(query, update) {
  searchQuery.value = query

  const {amount} = parseNutritionSearchInput(query)

  applySearchAmount(amount)

  runSearch(query).finally(update)
}

/**
 * Übernimmt eine im Suchtext genannte Menge in das Mengenfeld.
 *
 * Die getippte Zahl meint die essbare Menge; die optionale "gewogen"-
 * Eingabe (Knochen/Schale) wird dafür verlassen, sonst bliebe die Zahl
 * unsichtbar und der Eintrag würde mit einer anderen Menge gespeichert.
 */
function applySearchAmount(amount) {
  if (amount === null) {
    return
  }

  if (weighedMode.value) {
    weighedMode.value = false
    weighedGrams.value = 0
    edibleShare.value = 100
  }

  newGrams.value = amount
}

/**
 * Führt eine Suche aus. Ältere Antworten werden verworfen, damit
 * schnelles Tippen keine veralteten Treffer anzeigt. Eine mitgegebene
 * Menge wird vorher abgetrennt.
 */
async function runSearch(query) {
  const trimmed = parseNutritionSearchInput(query).query.trim()

  if (trimmed.length === 1) {
    searchRequestId++
    searchLoading.value = false
    activeSearchPromise = null
    activeSearchQuery = null
    searchResults.value = []
    searchResultsQuery = trimmed
    searchError.value = null

    return []
  }

  const requestId = ++searchRequestId

  searchLoading.value = true
  searchResultsQuery = null
  searchError.value = null

  const run = (async () => {
    let results = []

    try {
      const options = {
        includeBuckets: includedStates.value,
        onlyRecipes: recipeOnly.value,
        onPartial: partial => {
          if (requestId !== searchRequestId || !Array.isArray(partial)) {
            return
          }

          // Lokale Rezepte/eigene Foods sofort zeigen, während der Worker
          // noch die BLS-Treffer nachliefert.
          searchResults.value = partial.slice(0, 40)
        }
      }

      // Leere Eingabe bewusst über searchEmpty: keine searchAll(''),
      // kein Corpus-Aufbau – nur Rezepte + Pins.
      results = trimmed === ''
        ? await store.searchEmpty(options)
        : await store.searchAll(trimmed, options)

      if (requestId === searchRequestId) {
        searchResults.value = results.slice(0, 40)
        searchResultsQuery = trimmed
        searchError.value = null
      }
    } catch (error) {
      if (requestId === searchRequestId) {
        searchResults.value = []
        searchResultsQuery = null
        searchError.value = error ?? true
      }
    } finally {
      if (requestId === searchRequestId) {
        searchLoading.value = false

        if (activeSearchPromise === run) {
          activeSearchPromise = null
          activeSearchQuery = null
        }
      }
    }

    return results
  })()

  activeSearchPromise = run
  activeSearchQuery = trimmed

  return run
}

/**
 * Enter im Suchfeld: den ersten Treffer direkt in den Tag übernehmen.
 *
 * Der Listener sitzt auf der Suchzeile, weil QSelect native Keyup-
 * Listener bei `use-input` nicht an das Eingabefeld weiterreicht.
 * Treffer aus dem Mengenfeld oder den Buttons werden ignoriert.
 *
 * QSelect wählt bei Enter nur dann selbst, wenn ein Eintrag markiert
 * ist. Der Keydown-Capture merkt sich die Auswahl davor; nur wenn
 * Enter sie geändert hat (Pfeiltasten), gilt sie – sonst der erste
 * Eintrag der Liste. Eine im Suchtext mitgegebene Menge hat Vorrang,
 * auch vor der Rezept-Vorbelegung.
 */
function onSearchEnterKeydown(event) {
  if (!event.target?.closest?.('.search-field')) {
    return
  }

  selectionBeforeEnter = selectedFood.value
  amountBeforeEnter = parseNutritionSearchInput(getSearchInputValue()).amount
}

function onSearchEnter(event) {
  if (!event.target?.closest?.('.search-field')) {
    return
  }

  const useSelection = selectedFood.value !== selectionBeforeEnter
  const amount = amountBeforeEnter

  selectionBeforeEnter = null
  amountBeforeEnter = null

  addFirstSearchResult(useSelection, amount)
}

async function addFirstSearchResult(useSelection, amount) {
  const rawInput = getSearchInputValue()
  const parsedInput = parseNutritionSearchInput(rawInput)
  const parsedAmount = amount === undefined ? parsedInput.amount : amount
  const term = parsedInput.query.trim()

  applySearchAmount(parsedAmount)

  if (!useSelection) {
    // Ohne Suchtext gibt es keinen "ersten Treffer" – Pins nicht
    // versehentlich über Enter übernehmen.
    if (term.length === 0) {
      return
    }

    // Enter kann schneller sein als der 200-ms-Filter: auf eine laufende
    // Suche für denselben Text warten statt doppelt zu suchen.
    if (term !== searchResultsQuery) {
      if (activeSearchPromise && activeSearchQuery === term) {
        await activeSearchPromise
      } else {
        await runSearch(rawInput)
      }
    }

    const first = searchResults.value[0]

    if (!first) {
      return
    }

    selectedFood.value = first.id
  } else if (!selectedFood.value) {
    return
  }

  // Der Rezept-Watcher belegt die Menge mit der Rezept-Gesamtmenge vor.
  // Nach dem Flush gewinnt die getippte Zahl wieder.
  await nextTick()

  applySearchAmount(parsedAmount)

  await addSelectedFood()
}

/**
 * QSelect leert sein Eingabefeld beim Verlassen, wenn noch kein
 * Lebensmittel ausgewählt wurde. Für den Ablauf "Suchbegriff eingeben ->
 * Zustandsfilter anklicken -> Suchbegriff weiterverwenden" setzen wir den
 * Text nach dem Reset wieder ein.
 */
function restoreSearchInput(query) {
  if (!searchSelectRef.value || selectedFood.value || query.trim() === '') {
    return
  }

  searchSelectRef.value.updateInputValue(query, true, true)
}

/**
 * Liest den tatsächlich getippten Text direkt aus dem Feld. QSelect
 * aktualisiert sein `filter`-Event erst nach dem Input-Debounce; beim
 * schnellen Wegklicken wäre `searchQuery` sonst noch veraltet.
 */
function getSearchInputValue() {
  const nativeInput = searchSelectRef.value?.$el?.querySelector('input')

  return typeof nativeInput?.value === 'string'
    ? nativeInput.value
    : searchQuery.value
}

/**
 * Der Reset von QSelect läuft in einem eigenen Focusout-Timer. Ein neuer
 * Timer aus dem Blur-Handler läuft danach und stellt den Suchbegriff wieder
 * her, ohne dass der Nutzer das Feld neu tippen muss.
 */
function onSearchBlur() {
  if (selectedFood.value) {
    return
  }

  const query = getSearchInputValue()

  searchQuery.value = query

  if (query.trim() === '') {
    return
  }

  setTimeout(() => {
    if (!selectedFood.value && searchQuery.value === query) {
      restoreSearchInput(query)
    }
  }, 0)
}

/**
 * Beim Fokussieren den Suchbegriff wiederherstellen und bei leerem Feld
 * die Pins anzeigen.
 */
function onSearchFocus() {
  if (searchQuery.value.trim() === '') {
    runSearch('')

    return
  }

  // QSelect öffnet beim Fokus direkt die Trefferliste. Der Text muss
  // vorher wieder im Feld stehen, damit mit demselben Begriff gefiltert
  // wird (inklusive der aktiven Zustandsfilter).
  restoreSearchInput(searchQuery.value)
}

/**
 * Blendet eine Zustandsgruppe ein/aus und sucht sofort neu.
 *
 * Einschlussfilter: Eine Auswahl zeigt NUR diese Gruppen; keine Auswahl
 * zeigt alle. "ohne Angabe" muss also aktiv sein, damit Lebensmittel
 * ohne Zustand sichtbar bleiben.
 */
function toggleStateFilter(bucket) {
  const index = includedStates.value.indexOf(bucket)

  if (index >= 0) {
    includedStates.value.splice(index, 1)
  } else {
    recipeOnly.value = false
    includedStates.value.push(bucket)
  }

  runSearch(searchQuery.value)
}

/**
 * Rezepte-Tag: schaltet auf ausschließlich Rezepte um. Beim Einschalten
 * werden Zustandsfilter geleert, weil Rezepte keinen BLS-Zustand haben.
 */
function openCustomFoodEditor(food) {
  const customFood = store.getCustomFood(food?.id)

  if (!customFood) {
    return
  }

  editingCustomFood.value = customFood
  showCustomFoodDialog.value = true
}

function onCustomFoodSaved(food) {
  if (!food?.id) {
    return
  }

  if (food.id === editingCustomFood.value?.id) {
    editingCustomFood.value = store.getCustomFood(food.id)
  }

  if (food.archived && selectedFood.value === food.id) {
    selectedFood.value = null
  }

  if (searchQuery.value.trim().length > 1) {
    runSearch(searchQuery.value)
  }

  void refreshTotals()
}

function toggleRecipeOnly() {
  recipeOnly.value = !recipeOnly.value

  if (recipeOnly.value) {
    includedStates.value = []
  }

  runSearch(searchQuery.value)
}

function clearStateFilters() {
  includedStates.value = []
  runSearch(searchQuery.value)
}

function isStateIncluded(bucket) {
  return includedStates.value.includes(bucket)
}

function stateColor(bucket) {
  return STATE_BUCKET_COLORS[bucket] ?? 'grey-6'
}

/**
 * Pinnt einen Suchtreffer an/ab und sortiert die Liste neu.
 */
function togglePin(food) {
  store.togglePin(food.id)
  runSearch(searchQuery.value)
}

/**
 * Pin aus einer Tagebuchzeile heraus setzen/entfernen.
 */
function toggleEntryPin(entry) {
  store.togglePin(entry.foodId)
  runSearch(searchQuery.value)
}

/**
 * Schaltet zwischen "essbare Menge" und "gewogen mit Knochen/Schale".
 * Beim Ausschalten wird die zuletzt berechnete essbare Menge übernommen.
 */
function setWeighedMode(value) {
  if (value) {
    weighedGrams.value = toNumber(newGrams.value) || 100
    edibleShare.value = 100
  } else {
    newGrams.value = effectiveGrams.value
  }

  weighedMode.value = value
}

/**
 * Übernimmt eine S/M/L/XL-Schnellwahl in die Mengen-Eingabe.
 * Gilt für Rezept-Einträge; der Gewogen-Modus ist dort nicht aktiv.
 */
function applyRecipeSize(grams) {
  applySearchAmount(toNumber(grams))
}

/** Ist die aktuelle Menge genau diese Schnellwahl? */
function isRecipeSizeActive(size) {
  return Math.round(toNumber(newGrams.value)) === size.grams
}

/**
 * Normalisiert die bearbeiteten Schnellwahl-Mengen und speichert sie
 * gerätespezifisch in `hgc-config`. Ungültige Werte fallen auf den
 * Standard zurück (siehe createRecipeSizes).
 */
function saveRecipeSizes() {
  store.setRecipeSizes(store.recipeSizes)
}

/**
 * Legt das gewählte Lebensmittel mit der eingegebenen Menge an.
 */
async function addSelectedFood() {
  const grams = effectiveGrams.value

  if (!selectedFood.value || grams <= 0 || addingFood.value) {
    return
  }

  const isRecipe = selectedIsRecipe.value
  const recipe = selectedRecipe.value

  if (isRecipe && !recipe) {
    return
  }

  addingFood.value = true

  try {
    // Snapshot (kcal/xp) braucht die Nährwerte: Shard des Foods bzw. der
    // Rezeptzutaten vor dem Buchen nachladen, statt still ohne Snapshot
    // oder mit 0-Werten zu buchen.
    const requiredIds = isRecipe
      ? collectNutritionFoodIds([{
          type: 'recipe',
          ingredients: recipe.ingredients ?? []
        }])
      : [selectedFood.value]
    const ensureResult = await ensureFoodsForIds(requiredIds)
    const missingFoodData = ensureResult.failedIds?.length > 0 ||
      (!isRecipe && !store.getLoadedFood(selectedFood.value))

    if (missingFoodData) {
      $q.notify({
        message: t('nutrition.page.catalogError'),
        color: 'negative',
        icon: 'mdi-alert-circle-outline',
        position: 'top'
      })

      return
    }

    const meta = weighedMode.value
      ? {
          weighedGrams: toNumber(weighedGrams.value),
          edibleShare: toNumber(edibleShare.value)
        }
      : {}
    const previousCalories = toNumber(totals.calories)

    const entry = isRecipe
      ? store.addRecipeEntry(recipe.id, grams, selectedDateKey.value)
      : store.addEntry(
        selectedFood.value,
        grams,
        selectedDateKey.value,
        meta
      )

    announceNutritionXp(entry?.xp, amountFieldPoint())

    if (Number(entry?.kcal) > 0) {
      playEntryHealFeedback(entry?.type ?? (isRecipe ? 'recipe' : 'food'))
    }

    selectedFood.value = null
    searchQuery.value = ''
    newGrams.value = 100
    weighedMode.value = false
    weighedGrams.value = 0
    edibleShare.value = 100

    await refreshTotals()
    syncNutritionHealBuff(previousCalories)
    syncGramsDraft()

    $q.notify({
      message: isRecipe ? t('nutrition.page.recipeAdded') : t('nutrition.page.foodAdded'),
      color: 'primary',
      icon: 'mdi-check',
      position: 'top'
    })
  } finally {
    addingFood.value = false
  }
}

/**
 * Spinner-/Change-Event des Mengen-Inputs (Pfeiltasten am Zahlfeld):
 * übernimmt den neuen Wert sofort, statt erst bei Blur/Enter zu buchen.
 */
async function commitGramsFromChange(index, value) {
  gramsDraft[index] = toNumber(value)
  await commitGrams(index, null)
}

/**
 * Übernimmt die getippte Grammzahl eines Eintrags in den Store.
 */
async function commitGrams(index, event = null) {
  const entry = entries.value[index]

  if (!entry) {
    return
  }

  const value = toNumber(gramsDraft[index])

  if (value === entry.grams) {
    return
  }

  if (!await ensureEntryFoodsReady(entry)) {
    gramsDraft[index] = entry.grams
    notifyCatalogLoadError()

    return
  }

  const previousXp = Number(entry?.xp) || 0
  const previousKcal = Number(entry?.kcal) || 0
  const previousCalories = toNumber(totals.calories)

  store.updateEntry(selectedDateKey.value, index, value)

  const changedEntry = entries.value[index]
  const nextXp = Number(changedEntry?.xp) || 0
  const nextKcal = Number(changedEntry?.kcal) || 0

  announceNutritionXp(
    nextXp - previousXp,
    activeInputPoint() ?? (event ? pointFromEvent(event) : null)
  )

  if (nextKcal > previousKcal && nextKcal > 0) {
    playEntryHealFeedback(changedEntry?.type)
  }

  await refreshTotals()
  syncNutritionHealBuff(previousCalories)
  syncGramsDraft()
}

/**
 * Entfernt einen Eintrag und rechnet neu.
 */
async function removeEntry(index) {
  const previousCalories = toNumber(totals.calories)

  store.removeEntry(selectedDateKey.value, index)

  await refreshTotals()
  syncNutritionHealBuff(previousCalories)
  syncGramsDraft()
}

async function resetDay() {
  const previousCalories = toNumber(totals.calories)

  store.resetDay(selectedDateKey.value)
  syncGramsDraft()
  await refreshTotals()
  syncNutritionHealBuff(previousCalories)

  $q.notify({
    message: t('nutrition.page.dayReset'),
    color: 'primary',
    icon: 'mdi-restore',
    position: 'top'
  })
}
// endregion

// region HELPER FUNCTIONS
function markPerformance(name) {
  if (typeof performance === 'undefined' || typeof performance.mark !== 'function') {
    return
  }

  try {
    performance.mark(name)
  } catch {
    // Performance-Marks sind nur Diagnose und dürfen nie stören.
  }
}

function measurePerformance(name, startMark, endMark) {
  if (
    typeof performance === 'undefined' ||
    typeof performance.measure !== 'function'
  ) {
    return
  }

  try {
    performance.measure(name, startMark, endMark)
  } catch {
    // Fehlende Marks dürfen die Seite nie stören.
  }
}

function notifyCatalogLoadError() {
  $q.notify({
    message: t('nutrition.page.catalogError'),
    color: 'negative',
    icon: 'mdi-alert-circle-outline',
    position: 'top'
  })
}

/** `totals` aus den aktuell geladenen Shards/Custom-Foods befüllen. */
function applyLoadedTotals() {
  for (const foodId of dayFoodIds.value) {
    if (entryFoodErrors[foodId] && store.getLoadedFood(foodId)) {
      delete entryFoodErrors[foodId]
    }
  }

  const result = store.getLoadedTotals(selectedDateKey.value)

  totals.calories = result.calories
  totals.carbs = result.carbs
  totals.protein = result.protein
  totals.fat = result.fat
}

/**
 * Lädt fehlende Shards für eine ID-Liste mit sichtbarem Pending-/Fehler-
 * Status pro Food. Custom-Foods sind sofort geladen und tauchen hier nicht
 * als fehlend auf.
 */
async function ensureFoodsForIds(ids) {
  const uniqueIds = [...new Set(
    (ids ?? []).filter(id => (
      typeof id === 'string' &&
      id.length > 0 &&
      !store.getLoadedFood(id)
    ))
  )]

  if (uniqueIds.length === 0) {
    return {
      foods: new Map(),
      failedIds: [],
      failedShards: [],
      errors: [],
      changed: false
    }
  }

  for (const id of uniqueIds) {
    entryFoodPending[id] = (entryFoodPending[id] ?? 0) + 1
    delete entryFoodErrors[id]
  }

  let result

  try {
    result = await store.ensureFoods(uniqueIds)
  } catch (error) {
    result = {
      foods: new Map(),
      failedIds: uniqueIds,
      failedShards: [],
      errors: [error],
      changed: false
    }
  }

  const failedSet = new Set(result.failedIds ?? [])

  for (const id of uniqueIds) {
    const remaining = (entryFoodPending[id] ?? 1) - 1

    if (remaining > 0) {
      entryFoodPending[id] = remaining
    } else {
      delete entryFoodPending[id]
    }

    if (failedSet.has(id) && !store.getLoadedFood(id)) {
      entryFoodErrors[id] = true
    } else {
      delete entryFoodErrors[id]
    }
  }

  return result
}

/**
 * Stellt sicher, dass alle Komponenten eines Eintrags geladen sind, bevor
 * eine Mutation den kcal/xp-Snapshot neu berechnet (sonst würde er bei
 * fehlendem Shard fälschlich gelöscht).
 */
async function ensureEntryFoodsReady(entry) {
  const ids = collectNutritionFoodIds([entry])

  if (ids.length === 0) {
    return true
  }

  const result = await ensureFoodsForIds(ids)
  return (result.failedIds?.length ?? 0) === 0
}

/**
 * Summiert die Einträge des angezeigten Tages in die reaktiven `totals`.
 * Lädt nur die Shards der Einträge dieses Tages; Mikros bleiben lazy und
 * werden nur bei geöffneter Mikro-Liste aktualisiert.
 */
async function refreshTotals() {
  applyLoadedTotals()

  const missingIds = collectNutritionFoodIds(entries.value)
    .filter(foodId => !store.getLoadedFood(foodId))

  if (missingIds.length > 0) {
    await ensureFoodsForIds(missingIds)
  }

  applyLoadedTotals()

  if (showMicronutrients.value) {
    await refreshMicronutrients()
  }
}

function entriesNutritionSignature(entryList) {
  const body = (entryList ?? []).map(entry => (
    entry?.type === 'recipe'
      ? `r:${entry.id}:${toNumber(entry.grams)}:${toNumber(entry.recipeGrams)}:` +
        (entry.ingredients ?? [])
          .map(ingredient => `${ingredient.foodId}@${ingredient.grams}`)
          .join(',')
      : `f:${entry?.id}:${entry?.foodId}:${toNumber(entry?.grams)}`
  )).join('|')

  return `${store.foodCatalogRevision}|${body}`
}

/**
 * Mikronährstoffe lazy: nur beim Aufklappen (bzw. bei Änderungen, während
 * die Liste offen ist) berechnen und pro Tag + Eintrags-Signatur cachen.
 */
async function refreshMicronutrients({force = false} = {}) {
  if (!showMicronutrients.value) {
    return
  }

  const dayKey = selectedDateKey.value
  const signature = entriesNutritionSignature(entries.value)

  if (!force) {
    const cached = micronutrientCache.get(dayKey)

    if (cached?.signature === signature) {
      micronutrients.value = cached.data
      micronutrientsError.value = null
      micronutrientsLoading.value = false
      return
    }
  }

  const requestId = ++micronutrientRequestId

  micronutrientsLoading.value = true
  micronutrientsError.value = null

  try {
    const data = await store.getMicronutrientTotals(dayKey)

    micronutrientCache.set(dayKey, {signature, data})

    if (requestId === micronutrientRequestId && selectedDateKey.value === dayKey) {
      micronutrients.value = data
      micronutrientsError.value = null

      // Falls der vorherige Tages-Load an einem Shard scheiterte, sind die
      // Foods jetzt trotzdem geladen: Fehler, Totals und Zeilen nachziehen.
      for (const foodId of collectNutritionFoodIds(entries.value)) {
        if (store.getLoadedFood(foodId)) {
          delete entryFoodErrors[foodId]
        }
      }

      applyLoadedTotals()
      markPerformance('nutrition:micronutrients-ready')
    }
  } catch (error) {
    if (requestId === micronutrientRequestId && selectedDateKey.value === dayKey) {
      micronutrientsError.value = error
      micronutrients.value = []
    }
  } finally {
    if (requestId === micronutrientRequestId) {
      micronutrientsLoading.value = false
    }
  }
}

async function retryMicronutrients() {
  micronutrientCache.delete(selectedDateKey.value)
  await refreshMicronutrients({force: true})
}

async function retryEntryFoods() {
  await refreshTotals()
}

async function retryFoodIds(ids) {
  await ensureFoodsForIds(ids)
  applyLoadedTotals()

  if (showMicronutrients.value) {
    await refreshMicronutrients()
  }
}

async function retryCatalog() {
  await store.loadCatalog()
  await refreshTotals()

  if (searchError.value) {
    await retrySearch()
  }
}

async function retrySearch() {
  const rawInput = getSearchInputValue()
  const query = rawInput.trim().length > 0 ? rawInput : searchQuery.value
  await runSearch(query)
}

/**
 * Lädt DGE-/EU-Referenzwerte einmalig beim Öffnen der Mikro-Liste.
 * Fehler dürfen die Liste nicht blockieren: dann bleiben die
 * Referenzspalten einfach leer.
 */
async function ensureMicronutrientReferences() {
  if (micronutrientReferences.value !== null || referencesLoading.value) {
    return
  }

  referencesLoading.value = true

  try {
    micronutrientReferences.value = await loadMicronutrientReferences(
      DEFAULT_DGE_GROUP_ID
    )
  } catch (error) {
    console.warn('Referenzwerte konnten nicht geladen werden:', error)
  } finally {
    referencesLoading.value = false
  }
}

function emptyNutrientValues() {
  return {
    calories: null,
    carbs: null,
    protein: null,
    fat: null
  }
}

function formatNutrientValues(values, status) {
  const formatted = {}

  for (const key of NUTRIENT_KEYS) {
    if (status === 'loading') {
      formatted[key] = '…'
    } else if (status === 'error' || status === 'missing') {
      formatted[key] = '–'
    } else {
      formatted[key] = values[key] === null
        ? '–'
        : formatNumber(values[key])
    }
  }

  return formatted
}

function foodStatusForId(foodId) {
  if (!foodId) {
    return 'missing'
  }

  if (store.getLoadedFood(foodId)) {
    return 'ready'
  }

  if (entryFoodErrors[foodId]) {
    return 'error'
  }

  if ((entryFoodPending[foodId] ?? 0) > 0) {
    return 'loading'
  }

  return 'missing'
}

/**
 * Nährwerte einer Komponente (Food oder Rezeptzutat) für die eingetragene
 * Grammzahl – aus geladenem Shard oder Custom-Food, nie async im Template.
 */
function buildFoodComponentRow(foodId, grams) {
  const food = store.getLoadedFood(foodId)
  const status = food ? 'ready' : foodStatusForId(foodId)
  const values = emptyNutrientValues()
  let partial = false

  if (food) {
    const factor = toNumber(grams) / 100

    for (const key of NUTRIENT_KEYS) {
      const value = food?.n?.[NUTRIENT_CODES[key]]

      if (isNumericNutrient(value)) {
        values[key] = value * factor
      } else {
        partial = true
      }
    }
  } else {
    partial = true
  }

  return {
    foodId,
    food,
    name: food?.nameDe ?? '',
    status,
    values,
    formatted: formatNutrientValues(values, status),
    partial
  }
}

function aggregateRowStatus(rows) {
  if (rows.some(row => row.status === 'error')) {
    return 'error'
  }

  if (rows.some(row => row.status === 'loading')) {
    return 'loading'
  }

  return 'ready'
}

function uniqueErrorFoodIds(rows) {
  return [...new Set(
    rows
      .filter(row => row.status === 'error' && row.foodId)
      .map(row => row.foodId)
  )]
}

/** Vorbereitete Zeilenwerte für eine Listenzeile (Food oder Rezept). */
function buildEntryRow(entry, index, revision) {
  if (entry?.type === 'recipe') {
    const ingredientRows = recipeEntryIngredients(entry).map(
      (ingredient, ingredientIndex) => ({
        key: `${entry.id}:${ingredientIndex}`,
        ingredient,
        ingredientIndex,
        ...buildFoodComponentRow(ingredient.foodId, ingredient.grams)
      })
    )
    const status = aggregateRowStatus(ingredientRows)
    const values = emptyNutrientValues()
    let partial = false

    if (status === 'ready') {
      for (const row of ingredientRows) {
        for (const key of NUTRIENT_KEYS) {
          if (row.values[key] !== null) {
            values[key] = (values[key] ?? 0) + row.values[key]
          }
        }

        if (row.partial) {
          partial = true
        }
      }
    }

    return {
      key: entry.id,
      index,
      entry,
      type: 'recipe',
      name: entry.title || t('nutrition.page.recipeBadge'),
      grams: toNumber(entry.grams),
      status,
      loading: status === 'loading',
      hasError: status === 'error',
      errorFoodIds: uniqueErrorFoodIds(ingredientRows),
      partial: status === 'ready' && partial,
      values,
      formatted: formatNutrientValues(values, status),
      ingredientRows,
      catalogRevision: revision
    }
  }

  const component = buildFoodComponentRow(entry?.foodId, entry?.grams)
  const loading = component.status === 'loading'
  const hasError = component.status === 'error'

  return {
    key: entry?.id ?? `entry-${index}`,
    index,
    entry,
    type: 'food',
    name: component.food?.nameDe ??
      (loading ? t('nutrition.page.loadingShort') : (entry?.foodId ?? '')),
    grams: toNumber(entry?.grams),
    status: component.status,
    loading,
    hasError,
    errorFoodIds: hasError && entry?.foodId ? [entry.foodId] : [],
    partial: false,
    values: component.values,
    formatted: component.formatted,
    ingredientRows: [],
    catalogRevision: revision
  }
}

function syncGramsDraft() {
  Object.keys(gramsDraft).forEach(key => delete gramsDraft[key])

  entries.value.forEach((entry, index) => {
    gramsDraft[index] = entry.grams
  })

  syncIngredientDrafts()
}

/**
 * Herkunftsangabe für gewogene Einträge, z. B.
 * "260 g gewogen · 60 % essbar". Leer, wenn keine Angabe vorliegt.
 */
function entryWeighedLabel(entry) {
  if (
    entry?.type === 'recipe' ||
    !entry?.weighedGrams ||
    !entry?.edibleShare ||
    entry.edibleShare >= 100
  ) {
    return ''
  }

  return t('nutrition.page.weighedEntry', {
    grams: formatNumber(entry.weighedGrams),
    share: formatNumber(entry.edibleShare)
  })
}

function toggleRecipeEntry(entryId) {
  expandedRecipeEntries[entryId] = !expandedRecipeEntries[entryId]
  syncIngredientDrafts()
}

function isRecipeEntryExpanded(entryId) {
  return Boolean(expandedRecipeEntries[entryId])
}

/** Stabile Eingabe-Kennung: Eintrag + Position der Zutat. */
function ingredientDraftKey(entry, ingredientIndex) {
  return `${entry.id}:${ingredientIndex}`
}

/**
 * Baut die Eingabewerte der aufgeklappten Rezept-Zutaten neu auf.
 * Wird nach jeder Änderung, beim Tageswechsel und beim Aufklappen
 * aufgerufen; zugeklappte Einträge halten keine Drafts.
 */
function syncIngredientDrafts() {
  Object.keys(ingredientDrafts).forEach(key => delete ingredientDrafts[key])

  for (const entry of entries.value) {
    if (entry.type !== 'recipe' || !isRecipeEntryExpanded(entry.id)) {
      continue
    }

    recipeEntryIngredients(entry).forEach((ingredient, ingredientIndex) => {
      ingredientDrafts[ingredientDraftKey(entry, ingredientIndex)] =
        roundOneDecimal(ingredient.grams)
    })
  }
}

/**
 * Übernimmt eine geänderte Zutaten-Menge in den Snapshot des Eintrags.
 * Der Eintrag wird dabei auf 1:1 gesetzt (Summe = Gesamtmenge), damit
 * die bearbeiteten Werte stabil bleiben.
 */
async function commitIngredientFromChange(index, ingredientIndex, value) {
  const entry = entries.value[index]

  if (!entry) {
    return
  }

  const key = ingredientDraftKey(entry, ingredientIndex)
  ingredientDrafts[key] = roundOneDecimal(value)
  await commitIngredient(index, ingredientIndex, null)
}

async function commitIngredient(index, ingredientIndex, event = null) {
  const entry = entries.value[index]

  if (entry?.type !== 'recipe') {
    return
  }

  const displayed = recipeEntryIngredients(entry)
  const current = displayed[ingredientIndex]

  if (!current) {
    return
  }

  const key = ingredientDraftKey(entry, ingredientIndex)
  const next = roundOneDecimal(ingredientDrafts[key])

  // 0/leer ist kein gültiger Zutatenwert – der Eintrag wird nur über
  // den Löschen-Button verändert.
  if (next <= 0) {
    ingredientDrafts[key] = roundOneDecimal(current.grams)

    return
  }

  if (next === roundOneDecimal(current.grams)) {
    return
  }

  const ingredients = displayed.map((ingredient, position) => ({
    foodId: ingredient.foodId,
    grams: position === ingredientIndex ? next : ingredient.grams
  }))

  if (!await ensureEntryFoodsReady({
    type: 'recipe',
    ingredients
  })) {
    ingredientDrafts[key] = roundOneDecimal(current.grams)
    notifyCatalogLoadError()

    return
  }

  const previousXp = Number(entry?.xp) || 0
  const previousKcal = Number(entry?.kcal) || 0
  const previousCalories = toNumber(totals.calories)

  store.setRecipeEntryIngredients(selectedDateKey.value, index, ingredients)

  const changedEntry = entries.value[index]
  const nextXp = Number(changedEntry?.xp) || 0
  const nextKcal = Number(changedEntry?.kcal) || 0

  announceNutritionXp(
    nextXp - previousXp,
    activeInputPoint() ?? (event ? pointFromEvent(event) : null)
  )

  if (nextKcal > previousKcal && nextKcal > 0) {
    playEntryHealFeedback('recipe')
  }

  await refreshTotals()
  syncNutritionHealBuff(previousCalories)
  syncGramsDraft()
}

/**
 * Entfernt eine Zutat aus dem Rezept-Eintrag. Die letzte Zutat entfernt
 * den ganzen Eintrag, weil ein Rezept ohne Zutaten keine Nährwerte hat.
 */
async function removeRecipeIngredient(index, ingredientIndex) {
  const entry = entries.value[index]

  if (entry?.type !== 'recipe') {
    return
  }

  const remaining = recipeEntryIngredients(entry)
    .filter((ingredient, position) => position !== ingredientIndex)
    .map(ingredient => ({
      foodId: ingredient.foodId,
      grams: ingredient.grams
    }))

  const removesEntry = remaining.length === 0
  const previousCalories = toNumber(totals.calories)

  if (
    !removesEntry &&
    !await ensureEntryFoodsReady({type: 'recipe', ingredients: remaining})
  ) {
    notifyCatalogLoadError()

    return
  }

  store.setRecipeEntryIngredients(selectedDateKey.value, index, remaining)

  if (removesEntry) {
    delete expandedRecipeEntries[entry.id]
  }

  await refreshTotals()
  syncNutritionHealBuff(previousCalories)
  syncGramsDraft()

  if (removesEntry) {
    $q.notify({
      message: t('nutrition.page.recipeEntryRemoved'),
      color: 'primary',
      icon: 'mdi-delete-outline',
      position: 'top'
    })
  }
}

function roundOneDecimal(value) {
  return Math.round(toNumber(value) * 10) / 10
}

function toNumber(value, fallback = 0) {
  const parsed = Number(value)

  return Number.isFinite(parsed)
    ? Math.max(0, parsed)
    : fallback
}

function getPercent(current, target) {
  const targetValue = toNumber(target)

  if (targetValue <= 0) {
    return 0
  }

  return Math.round((toNumber(current) / targetValue) * 100)
}

function formatNumber(value) {
  return numberFormatter.format(toNumber(value))
}

function stateFilterLabel(value) {
  return t(`nutrition.stateFilters.${value}.label`)
}

function stateFilterDescription(value) {
  return t(`nutrition.stateFilters.${value}.description`)
}

function formatMicronutrient(value) {
  if (value === 0) {
    return '0'
  }

  return Math.abs(value) < 1
    ? micronutrientPreciseFormatter.format(value)
    : micronutrientFormatter.format(value)
}

/**
 * Baut die zwei Zeilen einer Referenzzelle: Prozent + Empfehlungsmenge.
 * Fehlt eine Referenz, bleibt die Zelle bewusst leer (–), damit sie nicht
 * mit einer echten 0 verwechselt wird.
 */
const REFERENCE_STATUS_LEGEND = computed(() => [
  {key: 'very-low'},
  {key: 'low'},
  {key: 'on'},
  {key: 'high'},
  {key: 'very-high'}
])

function referenceStatusLabel(key) {
  return t(`nutrition.page.referenceStatus.${key}`)
}

function buildReferenceCell(nutrient, reference) {
  if (!reference) {
    return {
      percentText: '–',
      amountText: '–',
      status: 'none',
      title: t('nutrition.page.noReference')
    }
  }

  const percent = getReferencePercent(nutrient, reference)
  const factor = Number.isFinite(reference.unitFactor)
    ? reference.unitFactor
    : 1
  const current = Number.isFinite(nutrient.value)
    ? nutrient.value * factor
    : null
  const statusKey = getReferenceStatusKey(reference, current) ?? 'none'

  return {
    percentText: formatReferencePercent(percent, reference),
    amountText: formatReferenceAmount(reference),
    status: statusKey,
    title: referenceTitle(reference, percent, referenceStatusLabel(statusKey))
  }
}

function formatReferencePercent(percent, reference) {
  if (percent === null) {
    return '–'
  }

  const value = percent > 999 ? '>999' : String(percent)

  return `${reference.approximate ? '~' : ''}${value} %`
}

function formatReferenceAmount(reference) {
  if (reference.valueKind === 'range') {
    return `${formatNumber(reference.min)}–${formatNumber(reference.max)} ${reference.unit}`
  }

  if (reference.valueKind === 'operator') {
    return `${reference.operator} ${formatNumber(reference.value)} ${reference.unit}`
  }

  if (reference.valueKind === 'text') {
    return reference.text
  }

  if (reference.valueKind === 'number') {
    const prefix = reference.source === 'bounds' && reference.max === null
      ? t('nutrition.page.fromValue')
      : ''

    return `${prefix}${formatNumber(reference.value)} ${reference.unit}`
  }

  return '–'
}

function referenceTitle(reference, percent, statusLabel) {
  const source = reference.source === 'eu'
    ? 'EU'
    : reference.source === 'bounds'
      ? t('nutrition.page.range')
      : 'DGE'
  const parts = [`${source}: ${reference.label}`]

  if (reference.target !== null) {
    parts.push(t('nutrition.page.referenceRecommendation', {
      value: formatReferenceAmount(reference)
    }))
  }

  if (percent !== null) {
    parts.push(t('nutrition.page.referenceToday', {
      value: formatReferencePercent(percent, reference)
    }))
    parts.push(t('nutrition.page.referenceStatusLine', {label: statusLabel}))
  }

  if (reference.valueKind === 'range') {
    parts.push(t('nutrition.page.referenceRangeNote'))
  }

  if (reference.minNote) {
    parts.push(`Min: ${reference.minNote}`)
  }

  if (reference.maxNote) {
    parts.push(`Max: ${reference.maxNote}`)
  }

  if (reference.note) {
    parts.push(reference.note)
  }

  if (reference.approximate) {
    parts.push(t('nutrition.page.referenceApproximate'))
  }

  return parts.join(' · ')
}
// endregion
</script>

<style scoped lang="scss">
.calorie-hero {
  padding-top: 28px;
  padding-bottom: 24px;
}

.calorie-ring {
  position: relative;
  width: 200px;
  height: 200px;

  --ring-track: rgba(0, 0, 0, 0.14);

  .body--dark & {
    --ring-track: rgba(255, 255, 255, 0.16);
  }
}

.calorie-ring__svg {
  display: block;
  width: 100%;
  height: 100%;
}

/**
 * Continuous arc instead of separate segments: no gaps, one flowing
 * line. The dash covers the full circle, dashoffset hides the rest.
 */
.calorie-ring__track,
.calorie-ring__arc {
  fill: none;
  stroke-linecap: round;
}

.calorie-ring__track {
  stroke: var(--ring-track);
}

.calorie-ring__arc {
  stroke: var(--q-secondary);
  transition: stroke-dashoffset 400ms ease;
}

.calorie-ring__arc--overflow {
  stroke: var(--q-primary);
}

.calorie-center {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  line-height: 1;
  pointer-events: none;
}

.calorie-number {
  font-size: 2.1rem;
  font-weight: 700;
  letter-spacing: -0.02em;
}

.calorie-unit {
  margin-top: 4px;
  font-size: 0.8rem;
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  opacity: 0.55;
}

.calorie-lap {
  margin-top: 6px;
  font-size: 0.65rem;
  font-weight: 600;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--q-primary);
  opacity: 0.85;
}

.hero-label {
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  opacity: 0.55;
}

.hero-target {
  font-size: 1.7rem;
  font-weight: 600;
  line-height: 1.2;
}

.hero-status {
  font-weight: 600;
}

.hero-progress {
  opacity: 0.6;
}

.macro-card {
  height: 100%;
  padding: 14px 16px;
  border: 1px solid rgba(0, 0, 0, 0.08);
  border-top: 3px solid var(--macro-color);
  border-radius: 10px;
  background: color-mix(in srgb, var(--macro-color) 7%, transparent);

  .body--dark & {
    border-color: rgba(255, 255, 255, 0.14);
    border-top-color: var(--macro-color);
    background: color-mix(in srgb, var(--macro-color) 12%, transparent);
  }
}

.macro-icon {
  color: var(--macro-color);
}

.macro-name {
  font-size: 0.85rem;
  font-weight: 500;
}

.macro-percent {
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--macro-color);
}

.macro-values {
  margin-top: 8px;
  font-size: 0.95rem;
}

.macro-divider {
  margin: 0 4px;
  opacity: 0.4;
}

.macro-target {
  opacity: 0.6;
}

.macro-gauge {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-top: 10px;
}

.macro-gauge__lane {
  height: 6px;
  overflow: hidden;
  border-radius: 999px;
  background: color-mix(in srgb, var(--macro-color) 18%, transparent);
}

.macro-gauge__fill {
  height: 100%;
  border-radius: inherit;
  background: var(--macro-color);
  transition: width 250ms ease;
}

/**
 * Stage 2 ("2. Lauf"): the overflow starts again from zero and is
 * drawn slightly slimmer so both laps stay readable. The slightly
 * lighter hue alone marks it as the second round.
 */
.macro-gauge__lane--overflow {
  height: 4px;
  background: color-mix(in srgb, var(--macro-color) 11%, transparent);
}

.macro-gauge__lane--overflow .macro-gauge__fill {
  opacity: 0.7;
}

/*
 * Bewusst als breiter, flacher Text-Button statt als QExpansionItem:
 * Der Header soll farblos bleiben und der Chevron mittig unter den
 * Makro-Karten sitzen. Die Liste selbst ist eine kompakte Read-only-
 * Anzeige; deshalb reichen schmale Zeilen mit feinen Trennlinien.
 */
.micronutrients-toggle {
  width: 100%;
  min-height: 36px;
  margin-top: 8px;
  color: inherit;
  opacity: 0.62;
  transition: opacity 150ms ease;
}

.micronutrients-toggle:hover,
.micronutrients-toggle:focus-visible {
  opacity: 1;
}

.micronutrients-toggle__label {
  font-size: 0.8rem;
  font-weight: 500;
}

.micronutrients-toggle__chevron {
  margin-left: 6px;
  opacity: 0.8;
}

.micronutrients-panel {
  padding: 2px 4px 4px;
}

.micronutrient-row {
  display: flex;
  align-items: baseline;
  gap: 12px;
  padding: 7px 2px;
  font-size: 0.8rem;
  line-height: 1.3;

  & + & {
    border-top: 1px solid rgba(0, 0, 0, 0.07);
  }

  .body--dark & {
    border-top-color: rgba(255, 255, 255, 0.08);
  }
}

.micronutrient-row--head {
  padding-top: 3px;
  padding-bottom: 5px;
}

.micronutrient-row--head .micronutrient-label,
.micronutrient-row--head .micronutrient-value {
  font-size: 0.66rem;
  font-weight: 600;
  letter-spacing: 0.03em;
  opacity: 0.5;
}

.micronutrient-label {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  opacity: 0.72;
}

.micronutrient-value {
  flex: 0 0 auto;
  min-width: 68px;
  text-align: right;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.micronutrient-refs {
  display: grid;
  flex: 0 0 30%;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 8px;
  min-width: 132px;
  max-width: 220px;
  text-align: right;
}

.micronutrient-ref {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  min-width: 0;
  line-height: 1.2;
}

.micronutrient-refs--head .micronutrient-ref {
  font-size: 0.66rem;
  font-weight: 600;
  letter-spacing: 0.03em;
  opacity: 0.55;
}

.micronutrient-ref__percent {
  display: inline-block;
  max-width: 100%;
  padding: 0 5px;
  overflow: hidden;
  border-radius: 999px;
  background: color-mix(in srgb, currentColor 12%, transparent);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  line-height: 1.35;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.micronutrient-ref__percent--none {
  color: inherit;
  background: transparent;
  opacity: 0.55;
}

.micronutrient-ref__percent--very-low,
.micronutrients-reference-legend__item--very-low {
  color: #ef5350;
}

.micronutrient-ref__percent--low,
.micronutrients-reference-legend__item--low {
  color: #ffa726;
}

.micronutrient-ref__percent--on,
.micronutrients-reference-legend__item--on {
  color: #66bb6a;
}

.micronutrient-ref__percent--high,
.micronutrients-reference-legend__item--high {
  color: #42a5f5;
}

.micronutrient-ref__percent--very-high,
.micronutrients-reference-legend__item--very-high {
  color: #ab47bc;
}

.micronutrient-ref__amount {
  max-width: 100%;
  margin-top: 1px;
  overflow: hidden;
  font-size: 0.68rem;
  opacity: 0.55;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.micronutrient-partial {
  margin-left: 1px;
  opacity: 0.6;
}

.micronutrients-note,
.micronutrients-reference-loading,
.micronutrients-reference-note {
  padding: 8px 2px 0;
  font-size: 0.68rem;
  line-height: 1.35;
  opacity: 0.5;
}

.micronutrients-load-state {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  opacity: 0.85;
}

.micronutrients-load-state--error {
  color: var(--q-negative);
}

.micronutrients-load-state .q-btn {
  min-height: 22px;
  padding: 0 4px;
  color: inherit;
}

.micronutrients-reference-note {
  font-size: 0.66rem;
  opacity: 0.45;
}

.micronutrients-reference-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 10px;
  padding: 3px 2px 0;
  font-size: 0.64rem;
  line-height: 1.35;
}

.micronutrients-reference-legend__item {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.micronutrients-reference-legend__item::before {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
  content: '';
}

.add-section {
  padding-top: 20px;
  padding-bottom: 20px;
}

.add-section__header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 14px;
}

.add-section__icon {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 10px;
  color: var(--q-primary);
  background: color-mix(in srgb, var(--q-primary) 12%, transparent);
}

.add-section__subtitle {
  opacity: 0.55;
}

.add-panel {
  display: flex;
  flex-direction: column;
  gap: 0;
  padding: 0;
  overflow: hidden;
  border: 1px solid rgba(0, 0, 0, 0.08);
  border-radius: 12px;
  background: rgba(0, 0, 0, 0.02);

  .body--dark & {
    border-color: rgba(255, 255, 255, 0.1);
    background: rgba(255, 255, 255, 0.025);
  }
}

.add-panel__content {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 14px 14px 10px;
}

.add-panel__search {
  width: 100%;
}

.add-panel__search .search-field {
  max-width: none;
}

.add-panel__filters {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.add-panel__filters .q-chip {
  margin: 0;
}

.add-panel__filter-label {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-right: 2px;
  font-size: 0.68rem;
  font-weight: 600;
  letter-spacing: 0.07em;
  text-transform: uppercase;
  opacity: 0.5;
}

.add-panel__filter-separator {
  align-self: center;
  height: 18px;
  margin: 0 4px;
  opacity: 0.35;
}

.add-panel__filter-note {
  font-size: 0.75rem;
  opacity: 0.5;
}

.add-panel__clear-filter {
  margin-left: 2px;
  opacity: 0.7;
}

.add-panel__divider {
  margin: 0;
  opacity: 0.6;
}

.add-panel__amount {
  align-items: center;
}

.add-panel__hint {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  font-size: 0.75rem;
  line-height: 1.35;
  opacity: 0.55;
}

.recipe-size-presets {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.recipe-size-presets .q-chip {
  margin: 0;
}

.recipe-size-presets__label {
  margin-right: 2px;
  font-size: 0.68rem;
  font-weight: 600;
  letter-spacing: 0.07em;
  text-transform: uppercase;
  opacity: 0.5;
}

.recipe-size-setting__label {
  min-width: 24px;
  font-size: 0.75rem;
  font-weight: 600;
  opacity: 0.7;
}

.add-panel__hint .q-icon {
  flex: 0 0 auto;
  margin-top: 1px;
}

.add-panel__submit {
  width: 100%;
  min-height: 40px;
  border-radius: 0;
  font-weight: 600;
}

.add-panel__error {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  color: var(--q-negative);
  font-size: 0.75rem;

  .add-panel__retry {
    min-height: 24px;
    padding: 0 4px;
    color: inherit;
  }
}

.add-panel__search-error {
  margin-top: 6px;
}

.recipe-library-btn {
  min-height: 40px;
  min-width: 40px;
  background: rgba(0, 0, 0, 0.04);
  transition: background-color 150ms ease;

  .body--dark & {
    background: rgba(255, 255, 255, 0.06);
  }

  &:hover {
    background: rgba(0, 0, 0, 0.07);

    .body--dark & {
      background: rgba(255, 255, 255, 0.1);
    }
  }
}

.search-field {
  max-width: 480px;
  min-width: 0;
}

/*
 * Kompakter Hinweis in der Trefferliste: "zuletzt" eingetragen.
 * Bewusst kleiner und leiser als die Rezept-/Eigenes-Badges, damit der
 * Name die Zeile führt und die Pin-/Edit-Buttons erreichbar bleiben.
 */
.option-recent-chip {
  height: 18px;
  min-height: 18px;
  margin: 0 4px 0 0;
  padding: 0 6px;
  font-size: 0.62rem;
  letter-spacing: 0.02em;
}

/*
 * Quasar dimensioniert die Elemente standardmäßig unterschiedlich:
 * dense q-input = 40px, normaler q-btn = 2.572em (36px),
 * runder q-btn = 3em (42px). Für die Add-Zeile gleichen wir beide
 * Buttons bewusst an die 40px der Inputs an.
 */
.q-btn.add-food-btn,
.q-btn.add-food-settings-btn {
  min-height: 40px;
}

.q-btn.add-food-settings-btn {
  min-width: 40px;
}

.search-filter-label {
  opacity: 0.6;
}

.entries-empty {
  padding: 12px 0;
  opacity: 0.55;
}

.entries-load-state {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;

  padding: 2px 0 10px;

  color: var(--q-secondary);
  font-size: 0.75rem;
  opacity: 0.85;
}

.entries-load-state--error {
  color: var(--q-negative);
}

.entry-row-retry {
  min-height: 22px;
  margin-left: 4px;
  padding: 0 4px;
  font-size: 0.7rem;
  color: var(--q-negative);
}

.entries-list {
  border-radius: 10px;
  background: rgba(0, 0, 0, 0.02);

  .body--dark & {
    background: rgba(255, 255, 255, 0.03);
  }
}

.entry-grams {
  width: 110px;
}

.entry-partial {
  margin-left: 2px;
  opacity: 0.6;
}

.recipe-entry__ingredients {
  padding: 2px 16px 10px 56px;
  border-top: 1px solid rgba(0, 0, 0, 0.06);
  background: rgba(0, 0, 0, 0.015);

  .body--dark & {
    border-top-color: rgba(255, 255, 255, 0.07);
    background: rgba(255, 255, 255, 0.02);
  }
}

.recipe-ingredient-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 12px;
  padding: 6px 0;
  font-size: 0.78rem;
  line-height: 1.3;

  & + & {
    border-top: 1px solid rgba(0, 0, 0, 0.05);
  }

  .body--dark & {
    border-top-color: rgba(255, 255, 255, 0.06);
  }
}

.recipe-ingredient-row__main {
  display: flex;
  flex: 1 1 170px;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.recipe-ingredient-row__name {
  overflow: hidden;
  opacity: 0.72;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.recipe-ingredient-row__values {
  overflow: hidden;
  font-variant-numeric: tabular-nums;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.recipe-ingredient-row__actions {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 2px;
  margin-left: auto;
}

.recipe-ingredient-grams {
  width: 96px;
}

.values-field + .values-field {
  margin-top: 8px;
}

.values-hint {
  display: flex;
  align-items: center;
  gap: 4px;
  opacity: 0.55;
}
</style>
