<template>
  <div class="command-config-container">
    <div class="config-section">
      <TitleComponent :data="$t('DataSource.CommandParams.100024-0')" />
      <CommandTable
        ref="CommandTableInputRef"
        class="config-table"
        :scroll="{ y: 372 }"
        :columns="inputColumns"
        :dataSource="inputDataSource"
        :preview="preview"
        @update="handleInputSelectedChange"
      />
    </div>

    <div class="config-section">
      <TitleComponent :data="$t('DataSource.CommandParams.100024-1')" />
      <CommandTable
        ref="CommandTableOutputRef"
        class="config-table"
        :scroll="{ y: 372 }"
        :columns="outputColumns"
        :dataSource="outputDataSource"
        :preview="preview"
        :multiple="!preview"
        @update="handleOutputExpandChange"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import CommandTable from './CommandTable.vue'
import { onlyMessage } from '@jetlinks-web-core/utils'
import { cloneDeep, isArray } from 'lodash-es'
import { useI18n } from 'vue-i18n'

defineOptions({ name: 'CommandParams' })

const { t: $t } = useI18n()

const props = defineProps({
  preview: {
    type: Boolean,
    default: false
  },
  modelValue: {
    type: Object,
    required: true
  }
})

const CommandTableInputRef = ref()
const CommandTableOutputRef = ref()

const columns = computed(() => [
  {
    title: $t('DataSource.CommandParams.100024-2'),
    dataIndex: 'id',
    key: 'id'
  },
  {
    title: $t('DataSource.table.100003-4'),
    dataIndex: 'dataType',
    key: 'dataType',
    className: props.preview ? 'small-padding-cell' : ''
  },
  {
    title: $t('DataSource.CommandParams.100024-3'),
    dataIndex: 'name',
    key: 'name'
  },
  {
    title: $t('DataSource.table.100003-6'),
    dataIndex: 'description',
    key: 'description'
  }
])

const inputColumns = computed(() => columns.value.filter((item) => item.dataIndex !== 'select'))
const outputColumns = computed(() => (props.preview ? inputColumns.value : columns.value))

const inputDataSource = ref<any[]>([])
const outputDataSource = ref<any[]>([])

const handleInputSelectedChange = (data: any[]) => {
  inputDataSource.value = cloneDeep(data)
}

const handleOutputExpandChange = (data: any[]) => {
  outputDataSource.value = cloneDeep(data)
}

const validateCommandParams = async () => {
  let hasError
  hasError = CommandTableInputRef.value.validateAllData()
  if (hasError) {
    onlyMessage($t('DataSource.CommandParams.100024-4'), 'error')
    return false
  }

  hasError = CommandTableOutputRef.value.validateAllData()
  if (hasError) {
    onlyMessage($t('DataSource.CommandParams.100024-5'), 'error')
    return false
  }

  return {
    input: CommandTableInputRef.value.tableData,
    output: CommandTableOutputRef.value.selectedOutputTreeData
  }
}

watch(
  () => props.modelValue,
  (newVal) => {
    if (newVal) {
      inputDataSource.value = isArray(newVal.input) ? newVal.input : []
      outputDataSource.value = isArray(newVal.output) ? newVal.output : []

      // 只在初始化时全选
      nextTick(() => {
        CommandTableOutputRef.value?.selectAll()
      })
    }
  },
  { deep: true, immediate: true }
)

defineExpose({
  validateCommandParams
})
</script>

<style scoped lang="less">
.command-config-container {
  padding: 16px;
  background-color: var(--bg-hover);
  border-radius: 4px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.config-section {
  background-color: var(--bg);
  border-radius: 4px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  padding: 16px;
}

.config-table {
  border-radius: 4px;
  margin-top: 16px;
}
</style>
