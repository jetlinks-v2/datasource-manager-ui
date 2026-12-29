<template>
  <div class="index-sidebar">
    <ListHeader
      search-placeholder="index-name-*"
      @search="handleSearch"
    >
      <template #count>
        <slot name="header">
          <span>{{ $t('DataSource.EsIndexList.100056-0') }}</span>
          <a class="index-count">&nbsp;{{ total }}&nbsp;</a>
          <span>{{ $t('DataSource.EsIndexList.100056-1') }}</span>
        </slot>
      </template>

      <template #actions>
        <a-tooltip :title="$t('DataSource.EsIndexList.100056-2')">
          <a-button
            type="text"
            @click="handleRefresh"
            size="small"
          >
            <AIcon :type="refreshLoading ? 'LoadingOutlined' : 'SyncOutlined'" />
          </a-button>
        </a-tooltip>
      </template>
    </ListHeader>

    <div
      class="index-list"
      ref="scrollContainerRef"
      @scroll="handleScroll"
    >
      <a-skeleton v-if="initialLoading" active :title="false" :paragraph="{ rows: 8 }" />
      <a-list
        v-else-if="allData.length > 0"
        size="small"
        :data-source="allData"
        :split="false"
      >
        <template #renderItem="{ item }">
          <a-list-item
            class="index-item"
            @click="handleClick(item)"
            :class="selectedIndex === item.index ? 'index-item-active' : ''"
          >
            <a-space>
              <AIcon type="DatabaseOutlined" />
              <j-ellipsis>{{ item.index }}</j-ellipsis>
            </a-space>
          </a-list-item>
        </template>
      </a-list>
      <div
        v-else-if="!loadError"
        class="empty-index"
        style="height: 100%"
      >
        <j-empty :description="$t('DataSource.List.100002-0')" />
      </div>
      <a-alert v-if="loadError" type="error" show-icon :message="$t('DataSource.workspace.loadFailed')">
        <template #action><a-button @click="loadIndexData(retryAppend)">{{ $t('DataSource.list.retry') }}</a-button></template>
      </a-alert>
    </div>
  </div>
</template>

<script setup lang="ts">
import ListHeader from '@datasource-manager-ui/views/DataSource/components/ListHeader.vue'
import { queryDataSource } from '@datasource-manager-ui/api/data/datasource'
import { onlyMessage } from '@jetlinks-web-core/utils'
import { useI18n } from 'vue-i18n'

defineOptions({ name: 'IndexList' })

const { t: $t } = useI18n()

const emit = defineEmits(['pending', 'select'])
const props = defineProps<{
  selectedIndex: string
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
const pageIndex = ref(0)
const pageSize = 50
const hasMore = ref(true)
const allData = ref<any[]>([])
const searchQuery = ref('')
const refreshLoading = ref(false)

const handleRefresh = async () => {
  if (loading.value) return
  refreshLoading.value = true

  try {
    const indexes = allData.value.map((item) => item.index) || []
    const res = await queryDataSource(typeId, dataSourceId, 'Refresh', {
      index: indexes
    })

    if (res.status === 200) {
      onlyMessage($t('DataSource.index.100001-11'))
    } else {
      onlyMessage($t('DataSource.EsIndexList.100056-3'), 'error')
    }

    await loadIndexData()
  } catch (error) {
    onlyMessage($t('DataSource.EsIndexList.100056-3'), 'error')
  } finally {
    refreshLoading.value = false
  }
}

// 加载索引数据
const loadIndexData = async (append = false) => {
  if (append && (loading.value || !hasMore.value)) return
  const current = ++generation

  loading.value = true
  loadError.value = false
  initialLoading.value = !allData.value.length
  emit('pending', initialLoading.value)

  try {
    // 构建请求参数
    const params: any = {
      pageIndex: append ? pageIndex.value + 1 : 0,
      pageSize
    }

    // 如果有搜索值，添加 indexPattern 参数
    if (searchQuery.value && searchQuery.value.trim()) {
      params.indexPattern = searchQuery.value.trim()
    }

    const res = await queryDataSource(typeId, dataSourceId, 'QueryIndexPager', params)

    if (current !== generation) return
    if (res.status !== 200 || !res.success) throw new Error()
    const { data = [], total: totalCount = 0 } = res.result
    pageIndex.value = params.pageIndex
    total.value = totalCount

    if (append) {
      allData.value = [...allData.value, ...data]
    } else {
      allData.value = data
    }

    // 判断是否还有更多数据
    hasMore.value = allData.value.length < totalCount

    // 默认选中第一个
    if (!append && data.length > 0 && !props.selectedIndex) {
      nextTick(() => {
        handleClick(data[0])
      })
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

// 滚动加载更多
const handleScroll = (e: Event) => {
  const target = e.target as HTMLElement
  const scrollTop = target.scrollTop
  const scrollHeight = target.scrollHeight
  const clientHeight = target.clientHeight

  // 滚动到距离底部 50px 时加载更多
  if (scrollHeight - scrollTop - clientHeight < 50 && hasMore.value && !loading.value && !loadError.value) {
    loadIndexData(true)
  }
}

const handleClick = (item: any) => {
  if (item.index === props.selectedIndex) return
  emit('select', item)
}

const handleSearch = (value: string) => {
  searchQuery.value = value
  // 重置分页和数据
  pageIndex.value = 0
  allData.value = []
  hasMore.value = true
  // 重新加载数据
  loadIndexData()
}

onMounted(() => {
  loadIndexData()
})
</script>

<style scoped lang="less">
.index-sidebar {
  width: 250px;
  flex: 0 0 250px;
  height: 100%;
  display: flex;
  flex-direction: column;
  border-radius: 8px 0 0 8px;
  margin-right: 4px;
}

.index-list {
  flex: 1;
  overflow: auto;
  overscroll-behavior: contain;

  :deep(.ant-list) {
    padding-right: 4px;
  }
}

.index-item {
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
}

.index-item-active {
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
  flex: 1;
}

.loading-more {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 12px;
  color: var(--text-color-secondary);
  flex: 1;
}
</style>
