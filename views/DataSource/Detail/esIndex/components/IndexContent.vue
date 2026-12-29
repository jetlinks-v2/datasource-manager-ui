<template>
  <div class="index-content">
    <a-tabs
      v-if="selectedItem"
      v-model:activeKey="activeKey"
      :tabBarStyle="{ margin: '0 0 0 25px' }"
      type="card"
      @change="handleTabChange"
    >
      <!-- 基本信息 Tab -->
      <a-tab-pane
        key="basic"
        :tab="$t('DataSource.Detail.100008-4')"
      >
        <div
          class="info-section"
          v-if="Object.keys(selectedItem).length > 0"
        >
          <DescriptionItemList
            :column="2"
            :items="basicInfoItems"
          >
            <template #health>
              <a-space>
                <a-badge
                  v-if="selectedItem?.health"
                  :color="getHealthColor(selectedItem?.health)"
                />
                <span>{{ selectedItem?.health || '--' }}</span>
              </a-space>
            </template>
          </DescriptionItemList>
        </div>
        <div
          v-else
          class="empty-content custom-table"
        >
          <j-empty :description="$t('DataSource.List.100002-0')" />
        </div>
      </a-tab-pane>

      <!-- 索引字段 Tab -->
      <a-tab-pane
        key="fields"
        :tab="$t('DataSource.EsIndexContent.100057-0')"
      >
        <a-skeleton v-if="fieldsLoading" active :paragraph="{ rows: 7 }" />
        <a-alert v-else-if="fieldsError" type="error" show-icon :message="$t('DataSource.workspace.loadFailed')">
          <template #action><a-button @click="loadIndexMetadata">{{ $t('DataSource.list.retry') }}</a-button></template>
        </a-alert>
        <j-pro-table
          v-else-if="fieldData.length > 0"
          :columns="fieldColumns"
          :dataSource="fieldData"
          :noPagination="true"
          mode="TABLE"
          :scroll="{ y: 'calc(100vh - 440px)' }"
          size="small"
          style="padding: 0 0 24px 24px"
        />
        <div
          v-else
          class="empty-content custom-table"
        >
          <j-empty :description="$t('DataSource.List.100002-0')" />
        </div>
      </a-tab-pane>

      <!-- 数据列表 Tab -->
      <a-tab-pane
        key="data"
        :tab="$t('DataSource.EsIndexContent.100057-1')"
      >
        <QueryPage
          v-if="activeKey === 'data' && selectedItem.index"
          :key="selectedItem.index"
          :columns="dataColumns"
          :request="handleRequest"
          size="small"
          class="custom-table"
          style="padding: 0 0 24px 24px"
        />
      </a-tab-pane>
    </a-tabs>
    <div
      v-else
      class="empty-content"
    >
      <j-empty :description="$t('DataSource.List.100002-0')" />
    </div>
  </div>
</template>

<script setup lang="ts">
import QueryPage from '../../QueryPage.vue'
import { queryDataSource } from '@datasource-manager-ui/api/data/datasource'
import DescriptionItemList, { type DescriptionItem } from '../../info/components/DescriptionItemList.vue'
import { useI18n } from 'vue-i18n'

defineOptions({ name: 'IndexContent' })

const props = defineProps<{
  selectedItem: any
}>()

const { t: $t } = useI18n()

const route = useRoute()
const typeId = route.query.typeId as string
const dataSourceId = route.params.id as string

const activeKey = ref('basic')
const fieldData = ref<any[]>([])
const dataColumns = ref<any[]>([])

// 获取健康状态对应的颜色
const getHealthColor = (health: string) => {
  const colorMap: Record<string, string> = {
    green: 'var(--success)',
    yellow: 'var(--warning)',
    red: 'var(--danger)'
  }
  return colorMap[health?.toLowerCase()] || 'var(--line-strong)'
}

// 基本信息项配置
const basicInfoItems = computed<DescriptionItem[]>(() => [
  {
    key: 'health',
    label: $t('DataSource.EsIndexContent.100057-2')
  },
  {
    key: 'status',
    label: $t('DataSource.EsIndexContent.100057-3'),
    value: props.selectedItem?.status || '--'
  },
  {
    key: 'primaries',
    label: $t('DataSource.EsIndexContent.100057-4'),
    value: props.selectedItem?.primaries || '--'
  },
  {
    key: 'replicas',
    label: $t('DataSource.EsIndexContent.100057-5'),
    value: props.selectedItem?.replicas || '--'
  },
  {
    key: 'docsCount',
    label: $t('DataSource.EsIndexContent.100057-6'),
    value: props.selectedItem?.docsCount || '--'
  },
  {
    key: 'storeSize',
    label: $t('DataSource.EsIndexContent.100057-7'),
    value: props.selectedItem?.storeSize || '--'
  },
  {
    key: 'index',
    label: $t('DataSource.EsIndexContent.100057-8'),
    value: props.selectedItem?.index || '--'
  }
])

// 索引字段表格列配置
const fieldColumns = computed(() => [
  {
    title: $t('Detail.table.100009-0'),
    key: 'index',
    dataIndex: 'index',
    width: 80,
    scopedSlots: true
  },
  {
    title: $t('DataSource.table.100003-0'),
    dataIndex: 'id',
    key: 'id',
    ellipsis: true
  },
  {
    title: $t('Detail.table.100009-1'),
    dataIndex: 'name',
    key: 'name',
    ellipsis: true
  },
  {
    title: $t('Detail.table.100009-2'),
    dataIndex: ['valueType', 'type'],
    key: 'type',
    ellipsis: true
  },
  {
    title: $t('DataSource.EsIndexContent.100057-9'),
    dataIndex: ['valueType', 'name'],
    key: 'typeName',
    ellipsis: true
  }
])

// 加载索引元数据（字段信息）
const fieldsLoading = ref(false)
const fieldsError = ref(false)
let metadataGeneration = 0
const loadIndexMetadata = async () => {
  if (!props.selectedItem?.index) return
  const current = ++metadataGeneration
  fieldsLoading.value = true
  fieldsError.value = false
  try {
    const res = await queryDataSource(typeId, dataSourceId, 'QueryMetadata', { index: props.selectedItem.index })

    if (current !== metadataGeneration) return
    if (!res.success) throw new Error()
    if (res.status === 200 && res.result && res.result.length > 0) {
      const properties = res.result[0].properties || []
      properties.forEach((item: any, index: number) => {
        item.index = index + 1
      })
      fieldData.value = properties
    } else {
      fieldData.value = []
    }
  } catch (error) {
    if (current === metadataGeneration) fieldsError.value = true
  } finally {
    if (current === metadataGeneration) fieldsLoading.value = false
  }
}

// 处理数据列表请求
const handleRequest = async (request: Record<string, unknown>, { signal }: { signal: AbortSignal }) => {
  const response = await queryDataSource(typeId, dataSourceId, 'QueryPager', {
    ...request, index: props.selectedItem?.index, terms: []
  })
  if (signal.aborted || !response.success || !response.result) return response
  const rows = response.result.data ?? []
  handleColumns(rows)
  return response
}

const handleColumns = (arr: any) => {
  if (arr && arr.length > 0) {
    const obj = arr[0]
    dataColumns.value = Object.keys(obj).map((key) => ({
      title: key,
      dataIndex: key,
      key: key,
      ellipsis: true,
      width: 150
    }))
  } else {
    dataColumns.value = []
  }
}

// Tab 切换处理
const handleTabChange = (key: any) => {
  if (key === 'fields') {
    loadIndexMetadata()
  }
}

// 监听选中项变化
watch(
  () => props.selectedItem,
  () => {
    ++metadataGeneration
    activeKey.value = 'basic'
    fieldData.value = []
    dataColumns.value = []
  }
)
</script>

<style scoped lang="less">
.index-content {
  flex: 1;
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.info-section {
  padding: 14px 0 24px 24px;
}

.empty-content {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100%;
}

.custom-table {
  height: calc(100vh - 360px);
}


:deep(.ant-descriptions-item-label) {
  background-color: var(--bg-hover);
  font-weight: 500;
}

:deep(::-webkit-scrollbar) {
  width: 6px;
  height: 6px;
}
</style>
