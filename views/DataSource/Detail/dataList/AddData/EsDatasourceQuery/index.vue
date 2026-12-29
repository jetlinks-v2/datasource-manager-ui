<template>
  <div class="es-datasource-query-container">
    <div class="content">
      <!-- 可视化查询内容 -->
      <div class="visual-query-container">
        <IndexList
          :selectedIndex="selectedIndex"
          @select="selectIndex"
        >
          <template #header>
            <TitleComponent
              :data="$t('DataSource.EsDatasourceQuery.100061-0')"
              :style="{ margin: 0 }"
            />
          </template>
        </IndexList>

        <a-alert v-if="fieldError" type="error" show-icon :message="$t('DataSource.workspace.loadFailed')">
          <template #action><a-button @click="selectIndex({ index: selectedIndex })">{{ $t('DataSource.list.retry') }}</a-button></template>
        </a-alert>
        <EsFieldSelector v-else
          :fields="fieldsData"
          :loading="fieldLoading"
        />
      </div>

      <!-- 条件过滤组件 -->
      <div
        v-if="resultColumns.length > 0"
        :key="selectedIndex"
      >
        <ProSearch
          :columns="resultColumns"
          type="simple"
          target="es-datasource-query"
          @search="handleSearch"
          style="padding: 24px 0 8px 0"
        />
      </div>

      <!-- 查询结果预览 -->
      <QueryResults
        :columns="resultColumns"
        :params="resultQueryParams"
        :request="handleRequest"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { message } from 'ant-design-vue'
import { queryDataSource } from '@datasource-manager-ui/api/data/datasource'
import { EsField } from './type'
import IndexList from '@datasource-manager-ui/views/DataSource/Detail/esIndex/components/IndexList.vue'
import EsFieldSelector from './components/EsFieldSelector.vue'
import QueryResults from '../RdbDatasourceQuery/components/QueryResults.vue'
import { useI18n } from 'vue-i18n'

defineOptions({ name: 'EsDatasourceQuery' })

const props = defineProps({
  data: {
    type: Object,
    required: true
  }
})

const emit = defineEmits(['update:configuration'])
const route = useRoute()
const typeId = route.query.typeId as string
const dataSourceId = route.params.id as string
const { t: $t } = useI18n()
const selectedIndex = ref('')
const fieldLoading = ref(false)
const resultColumns = ref<any[]>([])
const selectedFields = ref<string[]>([])
const fieldsData = ref<EsField[]>([])

const fieldError = ref(false)
let fieldGeneration = 0

const updateResultColumns = () => {
  resultColumns.value = fieldsData.value.map((field: EsField) => ({
    title: field.name || field.id,
    dataIndex: field.id,
    key: field.id,
    width: 100,
    ellipsis: true,
    search: {
      type: 'string'
    }
  }))
}

const updateConfiguration = () => {
  const config = {
    index: [selectedIndex.value]
  }
  emit('update:configuration', config)
}

const resultQueryParams = ref<any>({
  pageIndex: 0,
  pageSize: 12,
  terms: []
})

// 选择索引
const selectIndex = async ({ index }: { index: string }) => {
  const current = ++fieldGeneration
  selectedIndex.value = index
  fieldLoading.value = true
  fieldError.value = false
  resultQueryParams.value = {}
  resultColumns.value = []
  selectedFields.value = []
  fieldsData.value = []
  try {
    const res = await queryDataSource(typeId, dataSourceId, 'QueryMetadata', { index })
    if (current !== fieldGeneration) return
    if (!res.success || !res.result) throw new Error()
    fieldsData.value = res.result[0]?.properties ?? []
    selectedFields.value = fieldsData.value.map((field: EsField) => field.id)
    updateResultColumns()
    updateConfiguration()
    resultQueryParams.value = { index, pageIndex: 0, pageSize: 12, terms: [] }
  } catch {
    if (current === fieldGeneration) fieldError.value = true
  } finally {
    if (current === fieldGeneration) fieldLoading.value = false
  }
}

const handleSearch = (e: any) => {
  resultQueryParams.value.terms = e.terms || []
}

const handleRequest = (query: Record<string, unknown>) =>
  queryDataSource(typeId, dataSourceId, 'QueryPager', query)

const validateAll = async () => {
  if (!selectedIndex.value) {
    message.error($t('DataSource.EsDatasourceQuery.100061-1'))
    return false
  }

  if (selectedFields.value.length === 0) {
    message.error($t('DataSource.EsDatasourceQuery.100061-2'))
    return false
  }

  return true
}

onMounted(() => {
  nextTick(async () => {
    try {
      if (props.data?.elasticsearchConfig) {
        await selectIndex({
          index: props.data.elasticsearchConfig.index[0]
        })
      }
    } catch (error) {
      console.error(error)
    }
  })
})

defineExpose({
  validateAll
})
</script>

<style scoped lang="less">
.es-datasource-query-container {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 500px;
  margin: 8px;

  .content {
    flex: 1;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  .visual-query-container {
    display: flex;
    gap: 0;
    height: 350px;
    margin-bottom: 16px;
    border-radius: 4px;
    overflow: hidden;
  }
}
</style>
