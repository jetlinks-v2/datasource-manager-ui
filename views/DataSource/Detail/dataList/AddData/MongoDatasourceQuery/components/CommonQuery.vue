<template>
  <div class="mongo-common-query-container">
    <div class="content">
      <!-- 可视化查询内容 -->
      <div class="content-item">
        <div class="visual-query-container">
          <CollectionList
            ref="collectionListRef"
            :initialSelectedCollection="selectedCollection || props.data?.collection || ''"
            @click="selectCollection"
            @loaded="handleCollectionsLoaded"
          >
            <template #header>
              <TitleComponent
                :data="$t('DataSource.MongoAggregate.100047-0')"
                :style="{ margin: 0 }"
              />
            </template>
          </CollectionList>

          <div class="filter-container">
            <div class="filter-container-header">
              <TitleComponent
                :data="$t('DataSource.MongoCommonQuery.100054-0')"
                :style="{ margin: '0' }"
              />
            </div>

            <a-skeleton v-if="initLoading" active :paragraph="{ rows: 4 }" />
            <a-alert v-else-if="fieldError" type="error" show-icon :message="$t('DataSource.workspace.loadFailed')">
              <template #action><a-button @click="loadFields(selectedCollection)">{{ $t('DataSource.list.retry') }}</a-button></template>
            </a-alert>
            <a-form
              v-else-if="filterFields.length > 0"
              layout="vertical"
            >
              <DataInputsItem
                v-model="filterFormData"
                :item="termsItem"
                :expands="{ formComponent: { fields: filterFields } }"
                :isDark="false"
              />
            </a-form>
            <CloudEmpty
              v-else
              :description="$t('DataSource.MongoCommonQuery.100054-1')"
            />
          </div>
        </div>
      </div>

      <!-- 查询结果预览 -->
      <QueryResults
        :columns="resultColumns"
        :params="resultQueryParams"
        :request="handleRequest"
        :query-key="queryKey"
        @query="handleQuery"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { cloneDeep } from 'lodash-es'
import { onlyMessage } from '@jetlinks-web-core/utils'
import { queryDataSource } from '@datasource-manager-ui/api/data/datasource'
import { moduleRegistry } from '@jetlinks-web-core/utils/module-registry'
import { convertObjectId } from '@datasource-manager-ui/views/DataSource/Detail/utils'
import CollectionList from '@datasource-manager-ui/views/DataSource/Detail/collection/components/CollectionList.vue'
import QueryResults from './QueryResults.vue'
import TitleComponent from '@jetlinks-web-core/components/TitleComponent/index.vue'
import { useI18n } from 'vue-i18n'

defineOptions({ name: 'MongoCommonQuery' })

const { DataInputsItem } = moduleRegistry.getResource('visualization-designer-ui', 'components')

interface FieldSchema {
  name: string
  type: string
  comment?: string
}

interface CollectionSchema {
  name: string
  fields: FieldSchema[]
}

interface Props {
  data?: {
    collection?: string
    [key: string]: any
  }
}

const props = withDefaults(defineProps<Props>(), {
  data: () => ({})
})

const emit = defineEmits(['update:expression'])
const route = useRoute()
const typeId = route.query.typeId as string
const datasourceId = route.params.id as string

const { t: $t } = useI18n()

const selectedCollection = ref('')
const allCollectionsData = ref<CollectionSchema[]>([])
const filterFields = ref<any[]>([])
const filterFormData = ref<any>({ terms: [] })
const resultColumns = ref<any[]>([])
const resultQueryParams = ref<any>({ pageIndex: 0, pageSize: 12 })
const queryKey = ref(0)
const initLoading = ref(false)
const fieldError = ref(false)
let fieldGeneration = 0

const termsItem = computed(() => ({
  id: 'terms',
  name: $t('DataSource.MongoCommonQuery.100054-0'),
  valueType: { type: 'object' },
  expands: {}
}))

const handleCollectionsLoaded = (collections: CollectionSchema[]) => {
  allCollectionsData.value = collections
}

const setQueryParams = () => {
  if (!selectedCollection.value || initLoading.value || fieldError.value) return
  const terms = filterFormData.value.terms?.filter((term: any) => term.column && term.termType) ?? []
  resultQueryParams.value = { collection: selectedCollection.value, terms: cloneDeep(terms) }
  queryKey.value++
}

const handleQuery = () => {
  setQueryParams()
  nextTick(() => {
    const modalBody = document.querySelector('.ant-modal-body')
    if (modalBody) {
      modalBody.scrollTop = modalBody.scrollHeight
    }
  })
}

const selectCollection = async (data: { clickItem: CollectionSchema; sourceData: CollectionSchema[] }) => {
  const { clickItem } = data
  return loadFields(clickItem.name)
}

const loadFields = async (name: string) => {
  const current = ++fieldGeneration
  selectedCollection.value = name
  resultQueryParams.value = {}
  fieldError.value = false

  // 加载集合数据以获取字段信息
  initLoading.value = true
  try {
    const resp = await queryDataSource(typeId, datasourceId, 'QueryPager', {
      collection: name,
      pageIndex: 0,
      pageSize: 12,
      paging: true
    })

    if (current !== fieldGeneration) return
    if (!resp.success || !resp.result) throw new Error()
    if (resp.result.data?.length) {
      // 从第一条数据中提取字段
      const firstRecord = resp.result.data[0]
      const fields = Object.keys(firstRecord).map((key) => {
        const value = firstRecord[key]
        let valueType = 'string'

        // 判断字段类型
        if (typeof value === 'number') {
          valueType = Number.isInteger(value) ? 'int' : 'long'
        } else if (typeof value === 'boolean') {
          valueType = 'boolean'
        } else if (value && typeof value === 'object' && value.timestamp) {
          // MongoDB 的日期对象
          valueType = 'date'
        }

        return {
          id: key,
          name: key,
          valueType: {
            type: valueType
          }
        }
      })

      filterFields.value = fields

      // 构建表格列
      resultColumns.value = fields.map((field) => ({
        title: field.name,
        dataIndex: field.name,
        key: field.name,
        width: 150,
        ellipsis: true
      }))

      // 检查是否需要回显过滤条件
      const savedTerms = props.data?.others?.terms || []
      filterFormData.value = { terms: props.data?.collection === name ? cloneDeep(savedTerms) : [] }
    } else {
      filterFields.value = []
      resultColumns.value = []
      filterFormData.value = { terms: [] }
    }
  } catch {
    if (current === fieldGeneration) fieldError.value = true
  } finally {
    if (current === fieldGeneration) {
      initLoading.value = false
      setQueryParams()
    }
  }
}

const processData = (data: any[]) => {
  return data.map((item) => {
    const processedItem: any = { ...item }

    // 转换 _id 字段
    if (item._id) {
      processedItem._id = convertObjectId(item._id)
    }

    return processedItem
  })
}

const handleRequest = async (query: Record<string, unknown>) => {
  const response = await queryDataSource(typeId, datasourceId, 'QueryPager', { ...query, paging: true })
  if (!response.success || !response.result) return response
  return { ...response, result: { ...response.result, data: processData(response.result.data ?? []) } }
}

const validateAll = async () => {
  if (!selectedCollection.value) {
    onlyMessage($t('DataSource.MongoCommonQuery.100054-1'), 'error')
    return false
  }

  emit(
    'update:expression',
    {
      collection: selectedCollection.value,
      others: {
        terms: filterFormData.value.terms?.filter((t: any) => t.column && t.termType) || []
      },
      provider: 'generalQuery'
    }
  )
  return true
}

// Refs
const collectionListRef = ref<any>()
const pendingSelectedCollection = ref('')

// 生命周期
onMounted(() => {
  if (props.data?.collection) {
    selectedCollection.value = props.data.collection
  }
})

// 对外暴露的方法
const getSelectedCollection = () => selectedCollection.value

const setSelectedCollection = (collectionName: string) => {
  if (!collectionName || collectionName === selectedCollection.value) return

  if (allCollectionsData.value.length > 0) {
    const targetCollection = allCollectionsData.value.find((item) => item.name === collectionName)
    if (targetCollection) {
      collectionListRef.value?.setSelectedCollection(collectionName)
      selectCollection({ clickItem: targetCollection, sourceData: allCollectionsData.value })
    }
  } else {
    // 集合列表还未加载，等待加载完成后再设置
    pendingSelectedCollection.value = collectionName
  }
}

// 监听集合列表加载完成，处理待选中的集合
watch(allCollectionsData, (collections) => {
  if (collections.length > 0 && pendingSelectedCollection.value) {
    const targetCollection = collections.find((item) => item.name === pendingSelectedCollection.value)
    if (targetCollection) {
      nextTick(() => {
        collectionListRef.value?.setSelectedCollection(pendingSelectedCollection.value)
        selectCollection({ clickItem: targetCollection, sourceData: collections })
        pendingSelectedCollection.value = ''
      })
    }
  }
})

defineExpose({
  validateAll,
  getSelectedCollection,
  setSelectedCollection
})
</script>

<style scoped lang="less">
.mongo-common-query-container {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 400px;

  .content {
    flex: 1;

    .content-item {
      height: 400px;
      margin-bottom: 12px;
    }

    .visual-query-container {
      display: flex;
      height: 100%;
    }

    .filter-container {
      flex: 1;
      padding-left: 12px;
      border-left: 1px solid var(--line);
      overflow-y: auto;
      overscroll-behavior: contain;

      &-header {
        display: flex;
        align-items: center;
        height: 32px;
        line-height: 32px;
        margin-bottom: 6px;
      }
    }
  }
}
</style>
