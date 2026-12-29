<template>
  <div class="collection-sidebar">
    <ListHeader
      :search-placeholder="$t('DataSource.Collection.100094-3')"
      @search="handleSearch"
    >
      <template #count>
        <slot name="header">
          {{ $t('DataSource.Collection.100094-4', [listData.length]) }}
        </slot>
      </template>
    </ListHeader>

    <div class="collection-list">
      <a-skeleton v-if="initialLoading" active :title="false" :paragraph="{ rows: 8 }" />
      <a-alert v-else-if="loadError" type="error" show-icon :message="$t('DataSource.workspace.loadFailed')">
        <template #action><a-button @click="loadInitialData()">{{ $t('DataSource.list.retry') }}</a-button></template>
      </a-alert>
      <a-list
        v-else-if="filteredListData.length > 0"
        size="small"
        :data-source="filteredListData"
        :split="false"
      >
        <template #renderItem="{ item }">
          <a-list-item
            class="collection-item"
            @click="handleClick(item)"
            :class="selectedItem === item.name ? 'collection-item-active' : ''"
          >
            <div class="collection-item-content">
              <a-space>
                <AIcon type="DatabaseOutlined" />
                <j-ellipsis>{{ item.name }}</j-ellipsis>
              </a-space>
              <span
                v-if="item.fields?.length > 0"
                class="collection-count"
              >
                {{ item.fields.length }}{{ $t('DataSource.Collection.100094-5') }}
              </span>
            </div>
          </a-list-item>
        </template>
      </a-list>
      <div
        v-else
        class="empty-collection"
      >
        <j-empty />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import ListHeader from '@datasource-manager-ui/views/DataSource/components/ListHeader.vue'
import { queryDataSource } from '@datasource-manager-ui/api/data/datasource'
import { useI18n } from 'vue-i18n'

defineOptions({ name: 'CollectionList' })

const { t: $t } = useI18n()

interface CollectionSchema {
  name: string
  fields: any[]
}

interface Props {
  initialSelectedCollection?: string
}

const props = withDefaults(defineProps<Props>(), {
  initialSelectedCollection: ''
})

const emit = defineEmits(['pending', 'click', 'loaded'])

const route = useRoute()
const typeId = route.query.typeId as string
const dataSourceId = route.params.id as string

const searchQuery = ref('')
const sourceData = ref<CollectionSchema[]>([])
const listData = ref<CollectionSchema[]>([])
const selectedItem = ref('')
const initialLoading = ref(true)
const loadError = ref(false)
const loading = ref(false)

// 过滤后的数据
const filteredListData = computed(() => {
  if (!searchQuery.value || searchQuery.value.trim() === '') {
    return listData.value
  }
  const lowerCaseQuery = searchQuery.value.toLowerCase().trim()

  return listData.value.filter((item) => {
    return item.name.toLowerCase().includes(lowerCaseQuery)
  })
})

const handleSearch = (value: string) => {
  searchQuery.value = value
  if (filteredListData.value.length > 0) {
    handleClick(filteredListData.value[0])
  }
}

const handleClick = (clickItem: CollectionSchema) => {
  selectedItem.value = clickItem.name
  emit('click', {
    clickItem,
    sourceData: sourceData.value
  })
}

// 初始加载数据
const loadInitialData = async () => {
  loading.value = true
  loadError.value = false
  initialLoading.value = !listData.value.length
  emit('pending', initialLoading.value)
  try {
    const resp = await queryDataSource(typeId, dataSourceId, 'GetCollectionNames', {})
    if (!resp.success || !resp.result) throw new Error()
    // 将集合名称数组转换为 CollectionSchema 格式
    const collections = Array.isArray(resp.result) ? resp.result : []
    sourceData.value = collections.map((name: string) => ({
      name,
      fields: []
    }))
    listData.value = sourceData.value

    // 通知父组件集合已加载
    emit('loaded', listData.value)

    if (listData.value.length > 0) {
      // 如果有初始选中的集合，选中它；否则选中第一个
      if (props.initialSelectedCollection) {
        const targetCollection = listData.value.find((item) => item.name === props.initialSelectedCollection)
        if (targetCollection) {
          handleClick(targetCollection)
        } else {
          handleClick(listData.value[0])
        }
      } else {
        handleClick(listData.value[0])
      }
    }
  } catch (error) {
    loadError.value = true
    emit('loaded', [])
  } finally {
    initialLoading.value = false
    emit('pending', false)
    loading.value = false
  }
}

// 对外暴露的方法
const setSelectedCollection = (collectionName: string) => {
  if (!collectionName || selectedItem.value === collectionName) return

  const targetCollection = listData.value.find((item) => item.name === collectionName)
  if (targetCollection) {
    selectedItem.value = collectionName
  }
}

onMounted(() => {
  loadInitialData()
})

defineExpose({
  setSelectedCollection
})
</script>

<style scoped lang="less">
.collection-sidebar {
  width: 250px !important;
  flex: 0 0 250px;
  height: 100%;
  display: flex;
  flex-direction: column;
  border-radius: 8px 0 0 8px;
  margin-right: 4px;
}

.collection-list {
  flex: 1;
  overflow: auto;
  overscroll-behavior: contain;
  display: flex;
  flex-direction: column;
  scrollbar-gutter: stable;
  min-height: 0;

  :deep(.ant-list) {
    padding-right: 4px;
  }
}

.collection-item {
  width: 100%;
  padding: 8px 12px;
  cursor: pointer;
  border-radius: 4px;
  transition: color var(--duration-fast), background-color var(--duration-fast), border-color var(--duration-fast);
  margin: 0 0 4px 0;

  &:hover {
    background-color: var(--bg-hover);
  }

  .collection-item-content {
    display: flex;
    justify-content: space-between;
    align-items: center;
    width: 100%;

    .collection-count {
      color: var(--text-color-secondary);
      font-size: 12px;
      white-space: nowrap;
      margin-left: 8px;
    }
  }
}

.collection-item-active {
  background-color: var(--shell-accent-sky-bg);
  border-color: var(--shell-accent-sky-bg);

  .anticon {
    color: var(--shell-accent-sky-ink);
  }

  :deep(.j-ellipsis) {
    color: var(--shell-accent-sky-ink);
  }
}

.empty-collection {
  display: flex;
  justify-content: center;
  align-items: center;
  flex: 1;
  min-height: 300px;
}
</style>
