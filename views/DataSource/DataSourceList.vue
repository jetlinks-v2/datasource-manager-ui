<template>
  <DefineCreateButton>
    <j-permission-button
      class="datasource-list__create" type="primary"
      :hasPermission="`${permission}:add`" @click="handleAdd"
    >
      <template #icon><AIcon type="PlusOutlined" /></template>
      {{ t('DataSource.index.100001-1') }}
    </j-permission-button>
  </DefineCreateButton>
  <div class="datasource-list">
    <ResponsiveToolbar>
      <template #search>
        <ConditionFilter v-model="filterModel" noMargin :columns="dataSourceColumns" target="datasource-manager" @search="onSearch" />
      </template>
      <template #actions>
        <slot name="collapse" />
        <a-button type="text" :aria-label="t('DataSource.Table.100013-3')" @click="updateSourceList">
          <AIcon type="ReloadOutlined" />
        </a-button>
        <CreateButton />
      </template>
    </ResponsiveToolbar>
    <a-alert v-if="loadError" type="error" show-icon :message="t('DataSource.list.loadFailed')">
      <template #action><a-button size="small" @click="retrySourceList">{{ t('DataSource.list.retry') }}</a-button></template>
    </a-alert>
    <div class="datasource-list__results">
      <j-pro-table
        ref="tableRef" class="pro-table__no-padding"
        :columns="dataSourceColumns" :params="queryParams" :request="handleSearch"
        :pagination="{ defaultPageSize: 12 }" :scroll="{ x: 800 }" mode="TABLE"
        :body-style="{ padding: 0, background: 'transparent' }"
        @request-error="loadError = true"
      >
        <template #name="row">
          <a class="datasource-list__name" @click="handleDetail(row)">
            <AIcon :type="iconMaps[row.searchCode]" />
            <j-ellipsis>{{ row.name }}</j-ellipsis>
          </a>
        </template>
        <template #searchCode="{ searchCode }">{{ DATASOURCE_NAME[searchCode] }}</template>
        <template #id="{ id }"><j-ellipsis>{{ id }}</j-ellipsis></template>
        <template #description="{ description }"><j-ellipsis>{{ description || t('comm.table.empty') }}</j-ellipsis></template>
        <template #action="row">
          <TableActions>
            <TableActionsItem v-for="(action, index) in getActions(row)" :key="action.key" :common="index === 0" :separated="action.key === 'delete'" v-slot="{ placement }">
              <j-permission-button
                type="link" size="small" :danger="action.key === 'delete'"
                :hasPermission="`${permission}:${action.permission}`" :tooltip="{ title: action.text }"
                :popConfirm="action.popConfirm" @click="action.onClick?.()"
              >
                <template #icon><AIcon :type="action.icon" /></template>
                <template v-if="placement === 'more'">{{ action.text }}</template>
              </j-permission-button>
            </TableActionsItem>
          </TableActions>
        </template>
        <template #emptyText>
          <div>
            <CloudEmpty v-if="loadedSuccessfully && !loadError" :search="searchTerms" :search-name="t('DataSource.index.100001-0')">
              <template #description>
                <div>{{ t('DataSource.List.100002-0') }}</div>
                <div>{{ t('DataSource.List.100002-1') }}</div>
              </template>
              <CreateButton v-if="!searchTerms.length" />
            </CloudEmpty>
          </div>
        </template>
      </j-pro-table>
    </div>
  </div>

  <TypeAdd v-if="showTypeAdd" :active="activeKey" @close="handleClickNext" />
  <SourceDetailsAdd
    v-if="showSourceAdd" :active="activeKey" :editData="editData" :permission="permission"
    @close="handleClose" @openType="handleShowTypeAdd" @update="updateSourceList"
    @refreshCategoryList="emit('refreshCategoryList')" @success="handleCreateSuccess"
  />
  <DialogTips ref="dialogTipsRef" />
</template>

<script setup lang="ts">
import { toRef } from 'vue'
import { useI18n } from 'vue-i18n'
import { createReusableTemplate } from '@vueuse/core'
import { dataSourceColumns, iconMaps } from './table'
import { DATASOURCE_NAME } from './components/table'
import TypeAdd from './components/dataSourceModal/TypeAdd.vue'
import SourceDetailsAdd from './components/dataSourceModal/SourceDetailsAdd.vue'
import DialogTips from './components/dataSourceModal/DialogTips.vue'
import { useDataSourceList } from './composables/useDataSourceList'
import ResponsiveToolbar from '@jetlinks-web-core/components/ResponsiveToolbar'
import type { DataSourceCategory } from './types'

defineOptions({ name: 'DataSourceList' })
const props = defineProps<{ clickItem: Partial<DataSourceCategory>; permission: string }>()
const emit = defineEmits<{ 'update:value': [count: number]; refreshCategoryList: [] }>()
const { t } = useI18n()
const [DefineCreateButton, CreateButton] = createReusableTemplate()
const {
  tableRef, dialogTipsRef, showTypeAdd, showSourceAdd, editData, activeKey, filterModel,
  searchTerms, loadError, queryParams, onSearch, handleSearch, handleAdd, handleClickNext,
  handleClose, handleShowTypeAdd, handleDetail, getActions, updateSourceList, retrySourceList, handleCreateSuccess,
  loadedSuccessfully,
} = useDataSourceList(toRef(props, 'clickItem'), count => emit('update:value', count))
</script>

<style scoped lang="less">
.datasource-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  height: 100%;
  min-width: 0;
  min-height: 0;

  padding: var(--space-4) var(--space-6) var(--space-3);

  &__results {
    flex: 1 1 0;
    min-height: 0;
    min-width: 0;
    overflow: hidden;
  }

  &__create { flex: none; }
  &__name { display: flex; align-items: center; gap: var(--space-2); min-width: 0; }
  &__name > :last-child { flex: 1; min-width: 0; }

}
</style>
