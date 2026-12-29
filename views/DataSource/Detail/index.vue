<template>
  <j-page-container :page-header-render="false">
    <DetailWorkspace
      :key="sourceId"
      :entity-id="sourceId"
      :status="status"
      :back-label="$t('DataSource.Detail.100008-0')"
      :tabs="list"
      :active-tab="tabActiveKey"
      skeleton-preset="split"
      :skeleton-tab-count="4"
      :guard-route-leave="false"
      :body-scroll="tabActiveKey === 'Info' ? 'auto' : 'none'"
      @back="handleBack"
      @retry="getDetailInfo"
      @tab-change="onTabChange"
    >
      <template #header>
        <DetailHeader :title="info.name" variant="summary" compact>
          <template #identifier><DetailIdentifier :value="info.id" :label="$t('DataSource.Detail.100008-1')" /></template>
          <template #meta><j-ellipsis>{{ info.description || $t('comm.table.empty') }}</j-ellipsis></template>
          <template #actions>
            <j-permission-button :hasPermission="`${permission}:delete`" danger @click="handleDeleteOk">
              <template #icon><DeleteOutlined /></template>
              {{ $t('DataSource.index.100001-10') }}
            </j-permission-button>
            <j-permission-button :hasPermission="`${permission}:update`" @click="showSourceAdd = true">
              <template #icon><EditOutlined /></template>
              {{ $t('DataSource.List.100002-2') }}
            </j-permission-button>
            <j-permission-button
              v-if="showTestConnection"
              :hasPermission="`${permission}:state`"
              type="primary"
              :loading="testLoading"
              @click="handleTestDataSource"
            >
              <template #icon><CheckCircleOutlined /></template>
              {{ $t('DataSource.Detail.100008-3') }}
            </j-permission-button>
          </template>
        </DetailHeader>
      </template>

      <component
        :is="tabs[tabActiveKey]"
        v-if="tabs[tabActiveKey] && info?.id"
        :key="`${sourceId}-${tabActiveKey}`"
        :info="info"
        :source-classify="sourceClassify"
      />

      <template #overlays>
        <SourceDetailsAdd
          v-if="showSourceAdd"
          :editData="info"
          :permission="permission"
          @close="showSourceAdd = false"
          @update="getDetailInfo"
        />
      </template>
    </DetailWorkspace>
  </j-page-container>
</template>

<script lang="ts" setup>
import { computed, onBeforeUnmount, provide, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { Modal } from 'ant-design-vue'
import { DeleteOutlined, EditOutlined, CheckCircleOutlined } from '@ant-design/icons-vue'
import { DetailIdentifier } from '@jetlinks-web-core/components/DetailHeader'
import { DetailHeader, DetailWorkspace } from '@jetlinks-web-core/components'
import { onlyMessage } from '@jetlinks-web-core/utils'
import { useMenuStore } from '@jetlinks-web-core/store'
import Info from './info/index.vue'
import Query from './query/index.vue'
import Table from './table/index.vue'
import DataList from './dataList/index.vue'
import EsIndex from './esIndex/index.vue'
import RedisKey from './redisKey/index.vue'
import Collection from './collection/index.vue'
import SourceDetailsAdd from '../components/dataSourceModal/SourceDetailsAdd.vue'
import { deleteDataSource, disableDataSource, getDataSourceDetail } from '@datasource-manager-ui/api/data/datasource'
import { DATA_TYPE_ITEM, getTypesDataDetail } from '../components/table'
import type { SourceDataInfo } from './type'
import { useTestConnection } from '../composables/useTestConnection'

defineOptions({ name: 'DataSourceDetail' })

const { t: $t } = useI18n()
const route = useRoute()
const menuStore = useMenuStore()
const permission = 'system/DataSource'
const sourceId = computed(() => String(route.params.id || ''))
const status = ref<'loading' | 'ready' | 'not-found' | 'error'>('loading')
const info = ref<SourceDataInfo>({} as SourceDataInfo)
const list = ref<{ key: string; label: string }[]>([])
const tabActiveKey = ref('Info')
const sourceClassify = ref<DATA_TYPE_ITEM>()
const showSourceAdd = ref(false)
const requestGeneration = ref(0)
const { loading: testLoading, testConnection } = useTestConnection()
const tabs = { Info, Table, Query, DataList, EsIndex, RedisKey, Collection } as Record<string, any>

const getDataSourceTabs = (type?: DATA_TYPE_ITEM) => {
  const map: Record<DATA_TYPE_ITEM, { key: string; label: string }[]> = {
    [DATA_TYPE_ITEM.RDB_DATASOURCE]: [
      { key: 'Table', label: $t('DataSource.Detail.100008-5') },
      { key: 'Query', label: $t('DataSource.Detail.100008-6') },
    ],
    [DATA_TYPE_ITEM.API_SEND]: [],
    [DATA_TYPE_ITEM.WEBSOCKET_DATASOURCE]: [],
    [DATA_TYPE_ITEM.ELASTICSEARCH_DATASOURCE]: [{ key: 'EsIndex', label: $t('DataSource.DetailTabs.100062-0') }],
    [DATA_TYPE_ITEM.REDIS_DATASOURCE]: [{ key: 'RedisKey', label: $t('DataSource.DetailTabs.100062-1') }],
    [DATA_TYPE_ITEM.MONGODB_DATASOURCE]: [{ key: 'Collection', label: $t('DataSource.DetailTabs.100062-2') }],
  }
  return (type && map[type]) || []
}

const handleBack = () => menuStore.jumpPage('system/DataSource', {})
const onTabChange = (key: string) => { tabActiveKey.value = key }
const showTestConnection = computed(() => [
  DATA_TYPE_ITEM.RDB_DATASOURCE,
  DATA_TYPE_ITEM.ELASTICSEARCH_DATASOURCE,
  DATA_TYPE_ITEM.REDIS_DATASOURCE,
  DATA_TYPE_ITEM.MONGODB_DATASOURCE,
].includes(sourceClassify.value as DATA_TYPE_ITEM))

const getDetailInfo = async () => {
  const current = ++requestGeneration.value
  status.value = 'loading'
  showSourceAdd.value = false
  try {
    const response = await getDataSourceDetail(sourceId.value)
    if (current !== requestGeneration.value) return
    if (response.status === 404 || (response.success && !response.result)) {
      status.value = 'not-found'
      return
    }
    if (response.status !== 200 || response.success === false || response.result?.id !== sourceId.value) throw new Error('Unable to load data source')
    info.value = response.result as SourceDataInfo
    sourceClassify.value = getTypesDataDetail(info.value.searchCode)?.formType as DATA_TYPE_ITEM
    list.value = [
      { key: 'Info', label: $t('DataSource.Detail.100008-4') },
      ...getDataSourceTabs(sourceClassify.value),
      { key: 'DataList', label: $t('DataSource.Detail.100008-7') },
    ]
    tabActiveKey.value = 'Info'
    status.value = 'ready'
  } catch (error) {
    const failure = error as { status?: number; response?: { status?: number } }
    if (current === requestGeneration.value) {
      status.value = (failure.response?.status ?? failure.status) === 404 ? 'not-found' : 'error'
    }
  }
}

const handleTestDataSource = async () => {
  const { typeId, name, shareConfig } = info.value
  await testConnection(typeId, name, shareConfig)
}

const handleDeleteOk = () => {
  const id = sourceId.value
  const generation = requestGeneration.value
  Modal.confirm({
    title: $t('DataSource.index.100001-10'),
    content: $t('DataSource.List.100002-3'),
    maskClosable: false,
    onOk: async () => {
      if (generation !== requestGeneration.value) return
      const disabled = await disableDataSource(id)
      if (!disabled.success) return
      const removed = await deleteDataSource(id)
      if (removed.success && generation === requestGeneration.value) {
        onlyMessage($t('DataSource.List.100002-4'))
        handleBack()
      }
    },
  })
}

watch(sourceId, id => {
  if (id) void getDetailInfo()
  else ++requestGeneration.value
}, { immediate: true, flush: 'sync' })
onBeforeUnmount(() => { ++requestGeneration.value })
provide('INFO', info)
</script>
