<template>
  <div class="table-content">
    <a-tabs
      v-model:activeKey="activeKey"
      :tabBarStyle="{ margin: '0 0 0 25px' }"
      type="card"
    >
      <a-tab-pane
        key="fields"
        :tab="$t('DataSource.TableContent.100087-0')"
      >
        <j-pro-table
          v-if="fieldData.length > 0"
          :columns="fieldColumns"
          :dataSource="fieldData"
          :noPagination="true"
          mode="TABLE"
          :scroll="{ y: 'calc(100vh - 440px)' }"
          size="small"
          style="padding: 0 0 24px 24px"
        >
          <template #primaryKey="slotProps">
            <AIcon
              type="KeyOutlined"
              v-if="slotProps.primaryKey"
            />
          </template>
          <template #index="{ index }">
            {{ index + 1 }}
          </template>
          <template #precision="{ precision }">
            {{ precision ?? $t('comm.table.empty-2') }}
          </template>
          <template #scale="{ scale }">
            {{ scale ?? $t('comm.table.empty-2') }}
          </template>
          <template #notnull="slotProps">
            <AIcon
              type="CheckOutlined"
              v-if="slotProps?.notnull"
            />
            <AIcon
              type="CloseOutlined"
              v-else
            />
          </template>
        </j-pro-table>
        <div
          v-else
          class="empty-table"
        >
          <j-empty />
        </div>
      </a-tab-pane>
      <a-tab-pane
        key="data"
        :tab="$t('DataSource.TableContent.100087-1')"
      >
        <QueryPage
          v-if="activeKey === 'data' && currentTable"
          :key="currentTable"
          :columns="dataColumns"
          :request="handleRequest"
          size="small"
          class="custom-table"
          style="padding: 0 0 24px 24px"
        />
      </a-tab-pane>
    </a-tabs>
  </div>
</template>

<script setup lang="ts">
import QueryPage from '../../QueryPage.vue'
import { queryDataSource } from '@datasource-manager-ui/api/data/datasource'
import { useI18n } from 'vue-i18n'

defineOptions({ name: 'TableContent' })

const { t: $t } = useI18n()

const props = defineProps<{
  fieldData: any[]
  currentTable: string
}>()

const route = useRoute()
const typeId = route.query.typeId as string
const dataSourceId = route.params.id as string
const activeKey = ref('fields')
const dataColumns = ref<any>([])

const fieldColumns = [
  {
    dataIndex: 'primaryKey',
    key: 'primaryKey',
    width: 50,
    scopedSlots: true,
    fixed: 'center',
    align: 'center'
  },
  {
    title: $t('DataSource.TableContent.100087-2'),
    dataIndex: 'index',
    key: 'index',
    width: 80,
    scopedSlots: true
  },
  {
    title: $t('DataSource.TableContent.100087-3'),
    dataIndex: 'name',
    key: 'name',
    width: 150,
    ellipsis: true
  },
  {
    title: $t('DataSource.TableContent.100087-4'),
    dataIndex: 'previousName',
    key: 'previousName',
    width: 150,
    ellipsis: true
  },
  {
    title: $t('DataSource.TableContent.100087-5'),
    dataIndex: 'comment',
    key: 'comment',
    width: 200,
    ellipsis: true
  },
  {
    title: $t('DataSource.TableContent.100087-6'),
    dataIndex: 'type',
    key: 'type',
    width: 150
  },
  {
    title: $t('DataSource.TableContent.100087-7'),
    dataIndex: 'length',
    key: 'length',
    width: 100
  },
  {
    title: $t('DataSource.TableContent.100087-8'),
    dataIndex: 'precision',
    key: 'precision',
    width: 100,
    scopedSlots: true
  },
  {
    title: $t('DataSource.TableContent.100087-9'),
    dataIndex: 'scale',
    key: 'scale',
    width: 100,
    scopedSlots: true
  },
  {
    title: $t('DataSource.TableContent.100087-10'),
    dataIndex: 'notnull',
    key: 'notnull',
    width: 100,
    scopedSlots: true,
    align: 'center'
  }
]

const handleRequest = async (request: Record<string, unknown>, { signal }: { signal: AbortSignal }) => {
  const response = await queryDataSource(typeId, dataSourceId, 'QueryPager', {
    ...request, table: props.currentTable
  })
  if (signal.aborted || !response.success || !response.result) return response
  const rows = response.result.data ?? []
  handleColumns(rows)
  return response
}

const handleColumns = (arr: any) => {
  if (arr[arr.length - 1]) {
    const obj = arr[0]
    dataColumns.value = Object.keys(obj).map((key) => ({
      title: key,
      dataIndex: key,
      key: key,
      ellipsis: true,
      width: 80
    }))
  } else {
    dataColumns.value = []
  }
}

watch(() => props.currentTable, () => { dataColumns.value = [] })
</script>

<style scoped lang="less">
.table-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.custom-table {
  height: calc(100vh - 360px);
}

.empty-table {
  display: flex;
  justify-content: center;
  align-items: center;
  height: calc(100vh - 360px);
}
</style>
