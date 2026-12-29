<template>
  <div class="sidebar">
    <ListHeader
      :search-placeholder="$t('DataSource.KeyList.100075-0')"
      @search="handleSearch"
    >
      <template #count>
        <div
          v-if="currentLevel === 0"
          class="count-text"
        >
          {{ $t('DataSource.KeyList.100075-1') }}
          <span class="total">{{ total }}</span>
          {{ $t('DataSource.KeyList.100075-2') }}
        </div>
        <a-button
          v-else
          type="text"
          size="small"
          class="back-icon-btn"
          @click="handleBack"
        >
          <AIcon type="ArrowLeftOutlined" />
        </a-button>
      </template>

      <template #actions>
        <a-button
          type="text"
          size="small"
          @click="handleRefreshBtn"
        >
          <AIcon :type="refreshLoading ? 'LoadingOutlined' : 'SyncOutlined'" />
        </a-button>
      </template>
    </ListHeader>

    <div
      class="list"
      ref="scrollContainerRef"
      @scroll="handleScroll"
    >
      <!-- 文件夹/键列表 -->
      <a-skeleton v-if="initialLoading" active :title="false" :paragraph="{ rows: 8 }" />
      <a-list
        v-else-if="displayData.length > 0"
        size="small"
        :data-source="displayData"
        :split="false"
      >
        <template #renderItem="{ item }">
          <a-list-item
            class="item"
            :class="{ 'item-active': selectedKey === item.name, 'item-folder': item.type === 'dir' }"
            @click="handleClick(item)"
          >
            <a-space>
              <AIcon
                v-if="item.type === 'dir'"
                type="FolderOutlined"
              />
              <AIcon
                v-else
                type="KeyOutlined"
              />
              <j-ellipsis style="max-width: 180px">{{ item.name }}</j-ellipsis>
            </a-space>
          </a-list-item>
        </template>
      </a-list>

      <div
        v-else-if="!loading && !loadError"
        class="empty-index"
      >
        <j-empty :description="$t('DataSource.KeyList.100075-3')" />
      </div>

      <a-alert v-if="loadError" type="error" show-icon :message="$t('DataSource.workspace.loadFailed')">
        <template #action><a-button @click="loadKeyData(retryAppend)">{{ $t('DataSource.list.retry') }}</a-button></template>
      </a-alert>
      <div
        v-if="loading && !initialLoading"
        class="loading-more"
      >
        <a-skeleton active :title="false" :paragraph="{ rows: 1 }" />
        <span style="margin-left: 8px">{{ $t('DataSource.KeyList.100075-4') }}</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import ListHeader from '@datasource-manager-ui/views/DataSource/components/ListHeader.vue'
import { queryDataSource } from '@datasource-manager-ui/api/data/datasource'
import { getToken, onlyMessage } from '@jetlinks-web-core/utils'
import { throttle } from 'lodash-es'

defineOptions({ name: 'KeyList' })

const { t: $t } = useI18n()

interface KeyItem {
  type: 'dir' | 'key'
  name: string
  prefix?: string
}

interface LevelData {
  prefix: string
  cursor: string
  data: KeyItem[]
}

interface DataSourceInfo {
  shareConfig: {
    delimiter?: string
    databaseIndex?: number
  }
}

const props = defineProps<{
  info: DataSourceInfo
}>()

const emit = defineEmits<{
  pending: [value: boolean]
  select: [item: KeyItem]
}>()

const route = useRoute()
const typeId = route.query.typeId as string
const dataSourceId = route.params.id as string
const scrollContainerRef = ref<HTMLElement>()
const initialLoading = ref(true)
const loadError = ref(false)
const retryAppend = ref(false)
let generation = 0
const loading = ref(false)
const total = ref(0)
const displayData = ref<KeyItem[]>([])
const selectedKey = ref('')
const searchQuery = ref('')

const currentLevel = ref(0)
const hasMore = ref(true)
const refreshLoading = ref(false)

// 创建层级数据对象
const createLevelData = (prefix: string): LevelData => ({
  prefix,
  cursor: '0',
  data: []
})

const levelStack = ref<LevelData[]>([createLevelData('')])

// 选中第一个合适的键
const selectFirstAvailableKey = (data: KeyItem[]) => {
  if (data.length === 0) return

  nextTick(() => {
    const firstKey = data.find((item: KeyItem) => item.type === 'key')
    const targetItem = firstKey || data[0]

    if (targetItem && targetItem.type === 'key') {
      handleClick(targetItem)
    }
  })
}

// 重置当前层级状态
const resetCurrentLevelState = () => {
  const currentLevelData = levelStack.value[currentLevel.value]
  currentLevelData.cursor = '0'
  currentLevelData.data = []
  hasMore.value = true
  displayData.value = []
  selectedKey.value = ''
}

// 获取键总数
const fetchKeyTotal = throttle(async (auto: boolean = true) => {
  if (!typeId) return

  try {
    refreshLoading.value = true
    const { shareConfig } = props.info
    const res = await queryDataSource(typeId, dataSourceId, 'ServerInfo', {
      index: shareConfig.databaseIndex
    })
    if (res.status === 200 && res.result?.dbSize?.keys !== undefined) {
      total.value = res.result.dbSize.keys
      if (!auto) onlyMessage($t('DataSource.KeyList.100075-5'))
    }
  } catch (error) {
    console.error($t('DataSource.KeyList.100075-6'), error)
    onlyMessage($t('DataSource.KeyList.100075-6'), 'error')
  } finally {
    refreshLoading.value = false
  }
}, 1000)

// 数据排序：目录在前，键在后
const sortData = (data: KeyItem[]): KeyItem[] => {
  return data.sort((a, b) => {
    if (a.type === 'dir' && b.type === 'key') return -1
    if (a.type === 'key' && b.type === 'dir') return 1
    return a.name.localeCompare(b.name)
  })
}

// 加载键数据
const loadKeyData = async (append = false) => {
  if (append && (loading.value || !hasMore.value)) return
  const current = ++generation

  const token = getToken()
  const currentLevelData = levelStack.value[currentLevel.value]

  loading.value = true
  loadError.value = false
  initialLoading.value = !displayData.value.length
  emit('pending', initialLoading.value)

  try {
    // 构建 pattern：如果有搜索内容，拼接 *，否则默认为 *
    const pattern = searchQuery.value ? `${searchQuery.value}*` : '*'

    const params = {
      sessionId: token,
      pattern,
      cursor: append ? currentLevelData.cursor : '0',
      prefix: currentLevelData.prefix
    }

    const res = await queryDataSource(typeId, dataSourceId, 'QueryKey', params)

    if (current !== generation) return
    if (res.status !== 200 || !res.success) throw new Error()
    const { nextCursor = '0', data = [] } = res.result

    currentLevelData.cursor = nextCursor
    hasMore.value = nextCursor !== '0'
    const sortedData = sortData(data)

    if (append) {
      currentLevelData.data = [...currentLevelData.data, ...sortedData]
      displayData.value = [...displayData.value, ...sortedData]
    } else {
      currentLevelData.data = sortedData
      displayData.value = sortedData
      selectFirstAvailableKey(sortedData)
    }
  } catch {
    if (current !== generation) return
    retryAppend.value = append
    loadError.value = true
  } finally {
    if (current === generation) {
      initialLoading.value = false
      emit('pending', false)
      loading.value = false
    }
  }
}

const handleScroll = () => {
  if (!scrollContainerRef.value || loading.value || loadError.value || !hasMore.value) return

  const { scrollTop, scrollHeight, clientHeight } = scrollContainerRef.value

  if (scrollTop + clientHeight >= scrollHeight - 100) {
    loadKeyData(true)
  }
}

const handleClick = (item: KeyItem) => {
  if (item.type === 'dir') {
    handleEnterFolder(item)
  } else {
    if (item.name === selectedKey.value) return
    selectedKey.value = item.name
    emit('select', item)
  }
}

const handleEnterFolder = (item: KeyItem) => {
  currentLevel.value++

  if (levelStack.value.length <= currentLevel.value) {
    levelStack.value.push(createLevelData(item.prefix || ''))
  } else {
    const levelData = levelStack.value[currentLevel.value]
    levelData.prefix = item.prefix || ''
    levelData.cursor = '0'
    levelData.data = []
  }

  hasMore.value = true
  displayData.value = []
  selectedKey.value = ''

  loadKeyData()
}

const handleBack = () => {
  if (currentLevel.value === 0) return

  ++generation
  loading.value = false
  initialLoading.value = false
  loadError.value = false
  emit('pending', false)
  currentLevel.value--
  const currentLevelData = levelStack.value[currentLevel.value]

  displayData.value = currentLevelData.data
  hasMore.value = currentLevelData.cursor !== '0'
  selectedKey.value = ''

  if (scrollContainerRef.value) {
    scrollContainerRef.value.scrollTop = 0
  }

  selectFirstAvailableKey(currentLevelData.data)
}

const handleRefreshBtn = () => {
  fetchKeyTotal(false)
  resetCurrentLevelState()
  loadKeyData()
}

const handleSearch = (value: string) => {
  searchQuery.value = value.trim()
  resetCurrentLevelState()
  loadKeyData()
}

const refresh = () => {
  currentLevel.value = 0
  levelStack.value = [createLevelData('')]
  hasMore.value = true
  displayData.value = []
  selectedKey.value = ''
  searchQuery.value = ''

  loadKeyData()
}

onBeforeUnmount(() => fetchKeyTotal.cancel())

onMounted(() => {
  fetchKeyTotal()
  loadKeyData()
})

defineExpose({
  refresh
})
</script>

<style scoped lang="less">
.sidebar {
  width: 250px;
  flex: 0 0 250px;
  height: 100%;
  display: flex;
  flex-direction: column;
  margin-right: 4px;
}

.count-text {
  .total {
    margin: 0 4px;
    color: var(--shell-accent-sky-ink);
  }
}

.back-icon-btn {
  color: var(--shell-accent-sky-ink);
  transition: color var(--duration-fast), background-color var(--duration-fast), border-color var(--duration-fast);

  &:hover {
    color: var(--shell-accent-sky-ink-hover);
    background-color: var(--shell-accent-sky-bg);
  }

  &:active {
    color: var(--shell-accent-sky-ink-hover);
  }
}

.list {
  flex: 1;
  overflow: auto;
  overscroll-behavior: contain;
  position: relative;

  :deep(.ant-list) {
    padding-right: 4px;
  }
}

.item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  padding: 8px 12px;
  cursor: pointer;
  border-radius: 4px;
  transition: color var(--duration-fast), background-color var(--duration-fast), border-color var(--duration-fast);
  margin: 0 0 4px 0;

  &:hover {
    background-color: var(--bg-hover);
  }

  &.item-folder {
    .anticon {
      color: var(--warning);
      font-size: 14px;
    }
  }

  .anticon {
    font-size: 12px;
  }
}

.item-active {
  background-color: var(--shell-accent-sky-bg);
  border-color: var(--shell-accent-sky-bg);

  .anticon {
    color: var(--shell-accent-sky-ink);
  }

  :deep(.j-ellipsis) {
    color: var(--shell-accent-sky-ink);
  }
}

.empty-index {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100%;
  min-height: 200px;
}

.loading-more {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 12px;
  color: var(--text-color-secondary);
  font-size: 14px;
}
</style>
