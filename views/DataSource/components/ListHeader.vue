<template>
  <div class="list-header">
    <div
      v-if="!isSearching"
      class="count-text"
    >
      <slot name="count" />
    </div>
    <div class="header-right">
      <div
        class="search-container"
        :class="{ expanded: isSearching }"
      >
        <a-input
          v-if="isSearching"
          ref="searchInputRef"
          v-model:value="searchQuery"
          :placeholder="resolvedPlaceholder"
          allow-clear
          @blur="handleSearchBlur"
          @input="handleSearchInput"
        >
          <template #prefix>
            <AIcon type="SearchOutlined" />
          </template>
        </a-input>
        <a-button
          v-else
          size="small"
          type="text"
          @click="handleSearchClick"
        >
          <AIcon type="SearchOutlined" />
        </a-button>
      </div>

      <a-space
        v-if="!isSearching"
        class="header-buttons"
      >
        <slot name="actions"></slot>
      </a-space>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { useI18n } from 'vue-i18n'

interface Props {
  searchPlaceholder?: string
}

const props = withDefaults(defineProps<Props>(), {
  searchPlaceholder: ''
})

const { t: $t } = useI18n()

const resolvedPlaceholder = computed(() => props.searchPlaceholder || $t('DataSource.ListHeader.100037-0'))

const emit = defineEmits<{
  search: [value: string]
}>()

const searchInputRef = ref<HTMLElement | null>(null)
const isSearching = ref(false)
const searchQuery = ref('')

const handleSearchClick = () => {
  isSearching.value = true
  nextTick(() => {
    if (searchInputRef.value) {
      ;(searchInputRef.value as any).focus?.()
    }
  })
}

const handleSearchBlur = () => {
  if (!searchQuery.value || searchQuery.value.trim() === '') {
    isSearching.value = false
    searchQuery.value = ''
  }
}

const handleSearchInput = () => {
  emit('search', searchQuery.value)
}

// 暴露搜索状态给父组件
defineExpose({
  isSearching: readonly(isSearching),
  searchQuery: readonly(searchQuery)
})
</script>

<style lang="less" scoped>
.list-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  height: 32px;
  margin-bottom: 8px;
  flex-shrink: 0;

  .count-text {
    a {
      margin: 0 4px;
      color: var(--shell-accent-sky-ink);
    }
  }

  .header-right {
    display: flex;
    align-items: center;
    flex-grow: 1;
    justify-content: flex-end;
    gap: 4px;
    margin-right: 4px;
  }

  .search-container {
    display: flex;
    align-items: center;
    width: 32px;
    transition: width var(--duration-fast), opacity var(--duration-fast), transform var(--duration-fast);

    .ant-btn {
      transition: width var(--duration-fast), opacity var(--duration-fast), transform var(--duration-fast);
    }

    &.expanded {
      flex-grow: 1;
      width: 100%;
      margin-right: 8px;

      .ant-input-affix-wrapper {
        border-radius: 6px;
      }
    }

    .ant-input-affix-wrapper {
      flex-grow: 1;
      transition: width var(--duration-fast), opacity var(--duration-fast), transform var(--duration-fast);
    }
  }

  .header-buttons {
    flex-shrink: 0;

    .ant-btn {
      transition: width var(--duration-fast), opacity var(--duration-fast), transform var(--duration-fast);
    }
  }
}
</style>
