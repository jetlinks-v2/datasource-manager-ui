<template>
  <div class="parameter-container">
    <CommandList
      ref="commandListRef"
      :typeId="typeId"
      :commands="commands"
      :can-import="canImport"
      :loading="groupLoading"
      @add="handleAdd"
      @edit="handleEdit"
      @delete="handleDelete"
      @importChange="handleImportChange"
      @selectCommand="handleSelectCommand"
    />

    <a-divider
      type="vertical"
      class="divider"
    />

    <div class="container">
      <a-skeleton v-if="groupLoading || commandLoading" active :paragraph="{ rows: 7 }" />
      <a-alert v-else-if="loadError" type="error" show-icon :message="$t('DataSource.workspace.loadFailed')">
        <template #action><a-button @click="loadError === 'group' ? handleQueryCommandGroup() : handleQueryCommand()">{{ $t('DataSource.list.retry') }}</a-button></template>
      </a-alert>
      <JProTable v-else
        ref="tableRef"
        :dataSource="tableData"
        mode="CARD"
        :bodyStyle="{ padding: 0 }"
        :gridColumns="[2, 3, 4]"
        noPagination
      >
        <template #card="slotProps">
          <TableCard
            :data="slotProps"
            :createTime="activeItem?.createTime || ''"
            @click="handleCardClick"
            @debug="handleDebugClick"
          />
        </template>
      </JProTable>
    </div>
  </div>

  <AddData
    v-if="addDataModal.open"
    :data="addDataModal.data"
    :info="info"
    @ok="handleSaveSuccess"
    @cancel="closeAddDataModal"
  />

  <CommandModal
    v-if="commandModal.open"
    :data="commandModal.data"
    :preview="commandModal.preview"
    @cancel="closeCommandModal"
  />

  <DebugModal
    v-if="debugModal.open"
    :data="debugModal.data"
    :activeItem="activeItem"
    :info="info"
    @cancel="closeDebugModal"
  />
</template>

<script lang="ts" setup>
import { Modal } from 'ant-design-vue'
import { onlyMessage } from '@jetlinks-web-core/utils'
import AddData from './AddData/index.vue'
import TableCard from './AddData/components/TableCard.vue'
import CommandList from './AddData/components/CommandList.vue'
import CommandModal from './AddData/components/CommandModal.vue'
import DebugModal from './AddData/components/DebugModal.vue'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@jetlinks-web-core/store'
import {
  deleteDataSourceCommand,
  importDataSource,
  getDatasource,
  getDataSourceCommands
} from '@datasource-manager-ui/api/data/datasource'

defineOptions({ name: 'DataList' })

const { t: $t } = useI18n()
const authStore = useAuthStore()
const canImport = computed(() => authStore.hasPermission('system/DataSource:import'))

interface DataSourceInfo {
  id: string
  [key: string]: any
}

interface ImportData {
  fileList: any[]
  file: {
    response: {
      result: {
        accessUrl: string
      }
    }
  }
}

const props = defineProps<{
  info: DataSourceInfo
  sourceData?: any
  sourceClassify?: any
}>()

const router = useRouter()

// 响应式数据
const tableRef = ref()
const commandListRef = ref()
const tableData = ref<any[]>([])
const activeItem = ref<any>(null)
const groupLoading = ref(true)
const commandLoading = ref(false)
const loadError = ref<'group' | 'command'>()
let commandGeneration = 0
let groupGeneration = 0
const commands = ref<any[]>([])

const typeId = computed(() => router.currentRoute.value.query.typeId?.toString() || '')

const addDataModal = ref<any>({
  open: false,
  data: {}
})

const commandModal = ref<any>({
  open: false,
  preview: false,
  data: {}
})

const debugModal = ref<any>({
  open: false,
  data: {}
})

// 模态框控制
const closeAddDataModal = () => {
  addDataModal.value.open = false
}

const closeCommandModal = () => {
  commandModal.value.open = false
}

const closeDebugModal = () => {
  debugModal.value.open = false
}

// 导入数据源处理
const handleImportChange = async (data: ImportData) => {
  // 上传完成时再次校验，避免上传期间撤销权限后仍发起导入。
  if (typeId.value !== 'api' || !canImport.value) return
  try {
    const accessUrl = data.file.response.result.accessUrl
    const res = await importDataSource(props.info.id, typeId.value, {
      fileUrl: accessUrl
    })

    if (res.status === 200) {
      onlyMessage($t('DataSource.DataList.100014-0'))
      await handleQueryCommandGroup()
    } else {
      throw new Error($t('DataSource.DataList.100014-1'))
    }
  } catch (error) {
    onlyMessage($t('DataSource.DataList.100014-1'), 'error')
    console.error('Import error:', error)
  }
}

// 选择命令处理
const handleSelectCommand = (item: any) => {
  activeItem.value = item
  handleQueryCommand()
}

// 添加数据处理
const handleAdd = () => {
  addDataModal.value = {
    open: true,
    data: {}
  }
}

// 卡片点击处理
const handleCardClick = (data: any) => {
  commandModal.value = {
    open: true,
    preview: true,
    data
  }
}

// 调试按钮点击处理
const handleDebugClick = (data: any) => {
  debugModal.value = {
    open: true,
    data
  }
}

// 查询命令组
const handleQueryCommandGroup = async (selectId?: string) => {
  const current = ++groupGeneration
  ++commandGeneration
  commandLoading.value = false
  groupLoading.value = true
  loadError.value = undefined
  try {
    const params = {
      terms: [
        {
          column: 'dataSourceId',
          termType: 'eq',
          value: props.info.id
        },
        {
          column: 'dataSourceTypeId',
          termType: 'eq',
          value: typeId.value
        }
      ],
      sorts: [
        {
          name: 'createTime',
          order: 'desc'
        }
      ]
    }

    const res = await getDatasource(params)
    if (current !== groupGeneration) return
    if (!res.success || res.status !== 200) throw new Error()
    // CommandList 会在更新列表时发出一次选中事件，同步刷新右侧命令。
    commandListRef.value?.selectOnRefresh(selectId)
    commands.value = res.result ?? []
  } catch {
    if (current === groupGeneration) loadError.value = 'group'
  } finally {
    if (current === groupGeneration) groupLoading.value = false
  }
}

// 保存成功后的处理
const handleSaveSuccess = (savedId: string) => {
  handleQueryCommandGroup(savedId)
}

// 查询命令
const handleQueryCommand = async () => {
  const current = ++commandGeneration
  commandLoading.value = !!activeItem.value
  tableData.value = []
  loadError.value = undefined
  if (!activeItem.value) return
  try {
    const res = await getDataSourceCommands(activeItem.value.dataSourceId, activeItem.value.support)
    if (!res.success) throw new Error()
    if (current === commandGeneration) tableData.value = res.result ?? []
  } catch {
    if (current === commandGeneration) loadError.value = 'command'
  } finally {
    if (current === commandGeneration) commandLoading.value = false
  }
}

// 编辑处理
const handleEdit = (item: any) => {
  addDataModal.value = {
    open: true,
    data: item
  }
}

// 删除处理
const handleDelete = (item: any) => {
  Modal.confirm({
    title: $t('DataSource.DataList.100014-2'),
    content: $t('DataSource.DataList.100014-3'),
    onOk: async () => {
      try {
        const res = await deleteDataSourceCommand(item.id)
        if (res.success) {
          onlyMessage($t('DataSource.List.100002-4'))
          await handleQueryCommandGroup()
        } else {
          throw new Error($t('DataSource.List.100002-5'))
        }
      } catch (error) {
        console.error('Delete error:', error)
        onlyMessage($t('DataSource.List.100002-5'), 'error')
      }
    }
  })
}

onMounted(() => {
  handleQueryCommandGroup()
})
</script>

<style lang="less" scoped>
.parameter-container {
  height: 100%;
  display: flex;
}

.divider {
  height: 100%;
  margin: 0;
}

.container {
  padding-left: 20px;
  width: 100%;
  height: 100%;

  :deep(.j-table-empty) {
    height: 100%;
    display: flex;
    justify-content: center;
    align-items: center;
  }
}
</style>
