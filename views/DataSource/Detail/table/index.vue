<template>
  <div class="table-container">
    <TableList @pending="pending = $event" @click="handelClick" />

    <a-divider
      type="vertical"
      class="divider"
    />

    <a-skeleton v-if="pending" active :paragraph="{ rows: 8 }" />
    <TableContent v-else
      :field-data="fieldData"
      :current-table="currentTable"
    />
  </div>
</template>

<script setup lang="ts">
import { SourceDataInfo } from '../type'
import TableList from './components/TableList.vue'
import TableContent from './components/TableContent.vue'

const pending = ref(true)

defineOptions({ name: 'Table' })

interface TableSchema {
  name: string
  columns: any[]
}

const props = defineProps<{ info: SourceDataInfo }>()
const fieldData = ref<any[]>([])
const currentTable = ref('')

const handelClick = (data: { clickItem: TableSchema; sourceData: TableSchema[] }) => {
  const { clickItem } = data

  if (currentTable.value === clickItem.name) return
  currentTable.value = clickItem.name

  fieldData.value = clickItem.columns
  fieldData.value.forEach((item, index) => {
    item.index = index + 1
  })
}
</script>

<style scoped lang="less">
.table-container {
  display: flex;
  height: 100%;
  border-radius: 8px;
}

.divider {
  height: 100%;
  margin: 0;
}
</style>
