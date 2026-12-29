<template>
  <a-modal
    :title="isEditor ? $t('DataSource.Modal.100070-0') : $t('DataSource.Modal.100070-1')"
    :open="true"
    :width="700"
    @cancel="cancelModal"
    :maskClosable="false"
    centered
    :bodyStyle="{ maxHeight: '75vh', overflow: 'auto', padding: '8px' }"
  >
    <a-skeleton v-if="initializing" active :paragraph="{ rows: 8 }" />
    <a-alert v-else-if="loadError" type="error" show-icon :message="$t('DataSource.category.loadFailed')">
      <template #action><a-button @click="initialize">{{ $t('DataSource.list.retry') }}</a-button></template>
    </a-alert>
    <template v-else>
      <BaseFormInfo
        ref="baseFormRef"
        v-model="baseFormData"
        :datasourceName="datasourceName"
        :isEditor="isEditor"
        :permission="permission"
        :categoryList="categoryList"
        @refreshCategoryList="handleRefreshCategoryList"
      />

      <a-divider style="height: 1px; background-color: var(--line)" />

      <component
        :is="registry[formType]?.component"
        v-if="registry[formType]"
        :ref="registry[formType].ref"
        v-model="formData[registry[formType].formKey]"
        :active="activeType"
      />
    </template>
    <template #footer>
      <div
        :class="isEditor ? (showTestConnection ? 'add-footer' : 'editor-footer') : 'add-footer'"
        style="display: flex; margin: 0 8px"
      >
        <a-space>
          <a-button
            v-if="!isEditor && !initializing && !loadError"
            @click="handleClick"
          >
            {{ $t('DataSource.Modal.100070-2') }}
          </a-button>
          <j-permission-button
            v-if="showTestConnection"
            :disabled="!canTestConnection"
            :hasPermission="`${permission}:state`"
            @click="handleTestConnection()"
            :loading="testLoading"
            type="primary"
            ghost
          >
            {{ $t('DataSource.Modal.100070-3') }}
          </j-permission-button>
        </a-space>

        <a-space>
          <a-button @click="cancelModal">{{ $t('DataSource.Modal.100070-4') }}</a-button>
          <a-button
            type="primary"
            :loading="requestFlag"
            :disabled="initializing || loadError"
            @click="handleSubmit"
          >
            {{ $t('DataSource.Modal.100070-5') }}
          </a-button>
        </a-space>
      </div>
    </template>
  </a-modal>
</template>

<script lang="ts" setup>
import { inject, type Ref } from 'vue'
import { useI18n } from 'vue-i18n'
import {
  BaseFormInfo,
  FormItemApi,
  FormItemRdb,
  FormItemWebSocket,
  FormItemEs,
  FormItemRedis,
  FormItemMongo
} from './FormItem'

const { t: $t } = useI18n()
import {
  RelationData,
  WebSocketData,
  BaseFormData,
  UniversalData,
  ElasticsearchData,
  RedisData,
  MongoData
} from '../type'
import { DATASOURCE_NAME, getTypesDataDetail, DATASOURCE_TYPE, DATA_TYPE_ITEM } from '../table'
import { useSourceDetailStore } from '../../sourceDetail'
import { useTestConnection } from '../../composables/useTestConnection'
import { useDataSource, type EmitFn } from '../../composables/useDataSource'
import { DEFAULT_CATEGORY_ID } from '@datasource-manager-ui/utils/const'
import { getDataSourceGroup } from '@datasource-manager-ui/api/data'
import { onlyMessage } from '@jetlinks-web-core/utils'
import { cloneDeep } from 'lodash-es'

defineOptions({ name: 'SourceDetailsAdd' })

const props = defineProps({
  active: {
    type: Object,
    default: {
      value: DATASOURCE_TYPE.API
    }
  },
  editData: {
    type: Object,
    default: {}
  },
  permission: {
    type: String,
    default: ''
  }
})
// 详情数据
const { active, editData } = toRefs(props)
const emit = defineEmits(['close', 'openType', 'update', 'refreshCategoryList', 'success']) as EmitFn

const activeType = ref<any>(active.value)
const baseFormRef = ref<any>()
const FormItemApiRef = ref<any>()
const FormItemRdbRef = ref<any>()
const formItemWebSocketRef = ref<any>()
const formItemEsRef = ref<any>()
const formItemRedisRef = ref<any>()
const formItemMongoRef = ref<any>()

const sourceDetailStore = useSourceDetailStore()
const { loading: testLoading, testConnection } = useTestConnection()

// 基础表单数据
const baseFormData = ref<BaseFormData>({
  name: '',
  id: '',
  group: undefined,
  description: ''
})

const formData = ref<any>({
  relationData: {} as RelationData,
  universalData: {} as UniversalData,
  websocketData: {
    payloadType: 'JSON'
  } as WebSocketData,
  elasticsearchData: {
    uri: '',
    pathPrefix: '',
    username: '',
    password: ''
  } as ElasticsearchData,
  redisData: {
    host: '',
    port: undefined,
    userName: '',
    password: '',
    databaseIndex: undefined,
    delimiter: ':'
  } as unknown as RedisData,
  mongoData: {
    connectionMode: 'basic'
  } as MongoData
})

const registry = {
  [DATA_TYPE_ITEM.API_SEND]: {
    component: FormItemApi,
    ref: FormItemApiRef,
    formKey: 'universalData'
  },
  [DATA_TYPE_ITEM.RDB_DATASOURCE]: {
    component: FormItemRdb,
    ref: FormItemRdbRef,
    formKey: 'relationData'
  },
  [DATA_TYPE_ITEM.WEBSOCKET_DATASOURCE]: {
    component: FormItemWebSocket,
    ref: formItemWebSocketRef,
    formKey: 'websocketData'
  },
  [DATA_TYPE_ITEM.ELASTICSEARCH_DATASOURCE]: {
    component: FormItemEs,
    ref: formItemEsRef,
    formKey: 'elasticsearchData'
  },
  [DATA_TYPE_ITEM.REDIS_DATASOURCE]: {
    component: FormItemRedis,
    ref: formItemRedisRef,
    formKey: 'redisData'
  },
  [DATA_TYPE_ITEM.MONGODB_DATASOURCE]: {
    component: FormItemMongo,
    ref: formItemMongoRef,
    formKey: 'mongoData'
  }
} as Record<string, { component: any; ref: any; formKey: string }>

const formType = ref<string>(DATA_TYPE_ITEM.API_SEND)
const datasourceName = ref('')
const isEditor = ref(!!editData.value?.id)
const requestFlag = ref(false)
const showTestConnection = computed(() => {
  return (
    formType.value === DATA_TYPE_ITEM.RDB_DATASOURCE ||
    formType.value === DATA_TYPE_ITEM.ELASTICSEARCH_DATASOURCE ||
    formType.value === DATA_TYPE_ITEM.REDIS_DATASOURCE ||
    formType.value === DATA_TYPE_ITEM.MONGODB_DATASOURCE
  )
})

const categoryList = ref<any>([])
const selectedCategory = inject<Ref<{ id?: string }> | null>('CLICK_ITEM', null)
const activeGroup = computed(() => {
  const id = selectedCategory?.value.id
  return id === DEFAULT_CATEGORY_ID ? undefined : id
})

const canTestConnection = computed(() => {
  if (!showTestConnection.value) return false
  const formItemRef = registry[formType.value]?.ref?.value
  return formItemRef?.canTestConnection
})

// 处理分类列表刷新
const handleRefreshCategoryList = async () => {
  try {
    await getCategoryList()
    emit('refreshCategoryList')
  } catch {
    onlyMessage($t('DataSource.category.loadFailed'), 'error')
  }
}

const getDataSourceName = (value: string) => {
  for (let key in DATASOURCE_NAME) {
    if (key === value) {
      datasourceName.value = DATASOURCE_NAME[key]
    }
  }
}

// 关闭弹窗
const cancelModal = () => {
  sourceDetailStore.clearCache()
  emit('close')
}

//获取分类
const getCategoryList = async () => {
  let res = await getDataSourceGroup({
    sorts: [
      {
        name: 'ordinal',
        order: 'desc'
      }
    ],
    paging: false
  })
  if (!res.success || !Array.isArray(res.result)) throw new Error('Invalid category response')
  categoryList.value = res.result
}

// 通用测试连接
const handleTestConnection = async () => {
  const entry = registry[formType.value]
  const formItemRef = entry?.ref?.value

  //表单验证
  await formItemRef?.validate?.()
  const { name } = baseFormData.value
  await testConnection(formType.value, name, {
    ...formData.value[entry?.formKey],
    type: activeType.value.type
  })
}

const handleClick = () => {
  sourceDetailStore.saveCache({
    ...baseFormData.value,
    ...formData.value,
    type: datasourceName.value
  })
  emit('openType', {
    ...activeType.value,
    group: baseFormData.value.group
  })
}

// 下沉提交/解析逻辑到 composable
const { getDataHandlerByType, parseDataSourceConfig, withDisableDuringEdit } = useDataSource({
  baseFormData,
  formData,
  activeType,
  formType,
  isEditor,
  emit
})

const handleSubmit = async () => {
  if (requestFlag.value || initializing.value || loadError.value) return
  requestFlag.value = true
  let validated = false
  try {
    await baseFormRef.value.validate()
    const entry = registry[formType.value]
    const dataHandler = getDataHandlerByType(formType.value)
    await entry?.ref?.value?.validate?.()
    validated = true
    if (!dataHandler) throw new Error('Unsupported data source type')
    await withDisableDuringEdit(() => dataHandler())
  } catch {
    onlyMessage($t(validated ? 'DataSource.workspace.failed' : 'DataSource.Modal.100070-6'), 'error')
  } finally {
    requestFlag.value = false
  }
}

const initializing = ref(true)
const loadError = ref(false)

const initialize = async () => {
  initializing.value = true
  loadError.value = false
  try {
    await getCategoryList()
  } catch {
    loadError.value = true
    return
  } finally {
    initializing.value = false
  }

  if (editData.value?.id) {
    // 编辑模式初始化
    isEditor.value = true
    const { name, id, group, description, shareConfig, searchCode } = cloneDeep(editData.value)

    activeType.value = getTypesDataDetail(searchCode)
    datasourceName.value = DATASOURCE_NAME[searchCode]
    formType.value = activeType.value.formType

    // 设置基础数据
    Object.assign(baseFormData.value, {
      name,
      id,
      description,
      group: group === DEFAULT_CATEGORY_ID ? undefined : group
    })

    // 设置扩展数据
    const configData = parseDataSourceConfig(searchCode, shareConfig)
    Object.assign(formData.value, configData)
  } else {
    // 新增模式初始化
    getDataSourceName(activeType.value.value)
    formType.value = activeType.value.formType

    // 从缓存恢复数据
    const cache = sourceDetailStore.cachedData
    if (cache?.type === sourceDetailStore.checkType && sourceDetailStore.checkType) {
      const { name, id, description, group, ...otherData } = cloneDeep(cache)
      Object.assign(baseFormData.value, { name, id, description, group })
      Object.assign(formData.value, otherData)
    } else {
      baseFormData.value.group = activeGroup.value
    }
  }
}

onMounted(initialize)
</script>

<style lang="less" scoped>
.editor-footer {
  justify-content: flex-end;
}

.add-footer {
  justify-content: space-between;
}
</style>
