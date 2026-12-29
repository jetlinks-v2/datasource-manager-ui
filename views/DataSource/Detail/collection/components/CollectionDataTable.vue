<template>
  <QueryPage
    :key="currentCollection"
    :columns="dataColumns"
    :request="handleRequest"
    size="small"
  >
    <template #action="slotProps">
      <PreviewModal
        v-model:open="previewVisible[getRecordKey(slotProps)]"
        :raw-data="slotProps.__rawData__ || slotProps"
      >
        <a-button
          type="link"
          size="small"
          @click="handlePreview(slotProps)"
        >
          <AIcon type="EyeOutlined" />
        </a-button>
      </PreviewModal>
    </template>
  </QueryPage>
</template>

<script setup lang="ts">
import QueryPage from '../../QueryPage.vue'
import { queryDataSource } from '@datasource-manager-ui/api/data/datasource'
import PreviewModal from './PreviewModal.vue'
import { convertObjectId } from '../../utils'
import { useI18n } from 'vue-i18n'

defineOptions({ name: 'CollectionDataTable' })

const { t: $t } = useI18n()

const props = defineProps<{
  currentCollection: string
}>()

const route = useRoute()
const typeId = route.query.typeId as string
const dataSourceId = route.params.id as string

const dataColumns = ref<any[]>([])
const previewVisible = ref<Record<string, boolean>>({})

const processData = (data: any[], allKeys: string[]) => {
  return data.map((item) => {
    const processedItem: any = {
      __rawData__: item
    }

    allKeys.forEach((key) => {
      if (key === '_id' && item[key]) {
        processedItem[key] = convertObjectId(item[key])
      } else if (item.hasOwnProperty(key)) {
        processedItem[key] = item[key]
      } else {
        processedItem[key] = 'NaN'
      }
    })

    return processedItem
  })
}

const handleRequest = async (request: Record<string, unknown>, { signal }: { signal: AbortSignal }) => {
  const response = await queryDataSource(typeId, dataSourceId, 'QueryPager', {
    ...request, collection: props.currentCollection, terms: [], sorts: [], paging: true
  })
  if (signal.aborted || !response.success || !response.result) return response
  previewVisible.value = {}
  const rows = response.result.data ?? []
  const data = processData(rows, handleColumns(rows))
  return { ...response, result: { ...response.result, data } }
}

const handleColumns = (arr: any[]): string[] => {
  if (arr.length === 0) {
    dataColumns.value = []
    return []
  }

  const allKeysSet = new Set<string>()
  arr.forEach((item) => {
    Object.keys(item).forEach((key) => allKeysSet.add(key))
  })

  const allKeys = Array.from(allKeysSet)

  dataColumns.value = [
    ...allKeys.map((key) => ({
      title: key,
      dataIndex: key,
      key: key,
      ellipsis: true,
      width: 150
    })),
    {
      title: $t('DataSource.Detail.Collection.Table.DataStructure'),
      key: 'action',
      dataIndex: 'action',
      fixed: 'right',
      width: 80,
      align: 'center',
      scopedSlots: true
    }
  ]

  return allKeys
}

const getRecordKey = (record: any): string => {
  return String(record._id ?? record.key ?? record.index)
}

const handlePreview = (record: any) => {
  const key = getRecordKey(record)
  previewVisible.value = { [key]: true }
}

watch(() => props.currentCollection, () => {
  dataColumns.value = []
  previewVisible.value = {}
})
</script>
