<template>
  <div class="table-sidebar">
    <ListHeader
      :search-placeholder="$t('DataSource.Table.100013-0')"
      @search="handleSearch"
    >
      <template #count>
        <slot name="header">
          <span>{{ $t('DataSource.Table.100013-1') }}</span>
          <a class="table-count">&nbsp;{{ listData.length }}&nbsp;</a>
          <span>{{ $t('DataSource.Table.100013-2') }}</span>
        </slot>
      </template>

      <template #actions>
        <a-tooltip :title="$t('DataSource.Table.100013-3')">
          <a-button
            type="text"
            @click="loadInitialData(true)"
            size="small"
          >
            <AIcon :type="refreshLoading ? 'LoadingOutlined' : 'SyncOutlined'" />
          </a-button>
        </a-tooltip>
      </template>
    </ListHeader>

    <div class="table-list">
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
            class="table-item"
            @click="handelClick(item)"
            :class="selectedItem === item.name ? 'table-item-active' : ''"
          >
            <div class="table-item-content">
              <a-space>
                <AIcon type="TableOutlined" />
                <j-ellipsis>{{ item.name }}</j-ellipsis>
              </a-space>
              <span
                v-if="showFieldCount"
                class="table-col"
              >
                {{ $t('DataSource.TableSelector.100043-2', { count: item.columns?.length || 0 }) }}
              </span>
            </div>
          </a-list-item>
        </template>
      </a-list>
      <div
        v-else
        class="empty-table"
      >
        <j-empty />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import ListHeader from '@datasource-manager-ui/views/DataSource/components/ListHeader.vue'
import { onlyMessage } from '@jetlinks-web-core/utils'
import { queryDataSource, getDataSourceTables } from '@datasource-manager-ui/api/data/datasource'
import { useI18n } from 'vue-i18n'

defineOptions({ name: 'TableList' })

interface TableSchema {
  name: string
  columns: any[]
}

interface Props {
  showFieldCount?: boolean // 是否显示字段数量
  initialSelectedTable?: string // 初始选中的表名（用于数据回显）
}

const props = withDefaults(defineProps<Props>(), {
  showFieldCount: false,
  initialSelectedTable: ''
})

const { t: $t } = useI18n()

const emit = defineEmits(['pending', 'click', 'loaded'])

const route = useRoute()
const typeId = route.query.typeId as string
const dataSourceId = route.params.id as string
const initialLoading = ref(true)
const loadError = ref(false)
const refreshLoading = ref(false)
const searchQuery = ref('')
const sourceData = ref<TableSchema[]>([])
const listData = ref<TableSchema[]>([])
const selectedItem = ref('')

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
    handelClick(filteredListData.value[0])
  }
}

const handelClick = (clickItem: TableSchema) => {
  selectedItem.value = clickItem.name
  emit('click', {
    clickItem,
    sourceData: sourceData.value
  })
}

const loadInitialData = async (refresh = false) => {
  if (refreshLoading.value) return
  refreshLoading.value = true
  loadError.value = false
  initialLoading.value = !listData.value.length
  emit('pending', initialLoading.value)
  try {
    const resp = await queryDataSource(typeId, dataSourceId, 'Refresh', {})
    if (!resp.success) throw new Error()
    const res = await getDataSourceTables(dataSourceId)
    if (!res.success) throw new Error()
    sourceData.value = res.result || []
    listData.value = sourceData.value
    emit('loaded', sourceData.value)
    const first = listData.value.find(item => item.name === props.initialSelectedTable) ?? listData.value[0]
    if (first) handelClick(first)
    if (refresh) onlyMessage($t('DataSource.Table.100013-6'), 'success')
  } catch {
    loadError.value = !listData.value.length
    if (!loadError.value) onlyMessage($t('DataSource.Table.100013-7'), 'error')
  } finally {
    initialLoading.value = false
    emit('pending', false)
    refreshLoading.value = false
  }
}

onMounted(() => loadInitialData())
</script>

<style scoped lang="less">
.table-sidebar {
  width: 250px !important;
  flex: 0 0 250px;
  height: 100%;
  display: flex;
  flex-direction: column;
  border-radius: 8px 0 0 8px;
  margin-right: 4px;
}

.table-list {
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

.table-item {
  width: 100%;
  padding: 8px 12px;
  cursor: pointer;
  border-radius: 4px;
  transition: color var(--duration-fast), background-color var(--duration-fast), border-color var(--duration-fast);
  margin: 0 0 4px 0;

  &:hover {
    background-color: var(--bg-hover);
  }

  .table-item-content {
    display: flex;
    justify-content: space-between;
    align-items: center;
    width: 100%;

    .table-col {
      color: var(--text-color-secondary);
      font-size: 12px;
      white-space: nowrap;
      margin-left: 8px;
    }
  }
}

.table-item-active {
  background-color: var(--shell-accent-sky-bg);
  border-color: var(--shell-accent-sky-bg);

  .anticon {
    color: var(--shell-accent-sky-ink);
  }

  :deep(.j-ellipsis) {
    color: var(--shell-accent-sky-ink);
  }
}

.empty-table {
  display: flex;
  justify-content: center;
  align-items: center;
  flex: 1;
  min-height: 300px;
}
</style>
