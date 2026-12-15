import {videoCategories} from '@/data/workout/videoCategories'

export const VIDEO_FILTER_DEFAULTS = {
  types: ['short', 'video'],
  durationRange: {min: 0, max: 180},
  category: 'ALL',
  sort: 'Category',
  sortDirection: 'desc',
  localOnly: false
}

export const videoFilterSortOptions = [
  {label: 'Name', value: 'Name'},
  {label: 'Duration', value: 'Duration'},
  {label: 'Recently added', value: 'Recently added'},
  {label: 'Last used', value: 'Last used'},
  {label: 'Category', value: 'Category'},
  {label: 'Type', value: 'Type'}
]

export function normalizeConfiguredDefaultCategory(value) {
  if (!value || value === 'auto' || value === 'ALL') {
    return VIDEO_FILTER_DEFAULTS.category
  }

  return videoCategories.includes(value) ? value : VIDEO_FILTER_DEFAULTS.category
}

export function resetVideoLibraryFilterState(storeVideoLibrary, configuredCategory) {
  storeVideoLibrary.setSelectedType([...VIDEO_FILTER_DEFAULTS.types])
  storeVideoLibrary.setDurationRange({...VIDEO_FILTER_DEFAULTS.durationRange})
  storeVideoLibrary.setSelectedCategory(
    normalizeConfiguredDefaultCategory(configuredCategory)
  )
  storeVideoLibrary.setSelectedSort(VIDEO_FILTER_DEFAULTS.sort)
  storeVideoLibrary.setSortDirection(VIDEO_FILTER_DEFAULTS.sortDirection)
  storeVideoLibrary.setLocalVideosOnly(VIDEO_FILTER_DEFAULTS.localOnly)
}
