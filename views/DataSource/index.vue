<template>
  <j-page-container :page-header-render="false">
    <FullPage transparent-background :padding="0">
      <ResponsiveSplitter ref="scopePanel" :default-size="300" :min="240" :max="420" :end-min="560" :panel-title="$t('DataSource.category.title')" collapse-on-drag>
        <template #start="{ compact, close }">
          <DataSourceCategorySidebar
            :state="state" :tree-data="treeData" :name-rules="nameRules" :permission="permission"
            @search="searchCategories" @select="category => { selectCategory(category); if (compact) close() }" @create="openEditor()"
            @edit="openEditor" @remove="removeCategory" @rename="state.editor.name = $event"
            @save="saveCategory" @cancel="closeEditor" @retry="loadCategories()"
          >
            <template #collapse>
              <PanelCollapseButton v-if="!compact" :collapsed="false" :aria-controls="scopePanel?.startId" @toggle="scopePanel?.toggle()" />
            </template>
          </DataSourceCategorySidebar>
        </template>
        <template #end="{ collapsed, compact, toggle, startId }">
          <div v-if="!state.selected.id" class="initial-state">
            <PanelCollapseButton v-if="compact || collapsed" :collapsed="true" :aria-controls="startId" @toggle="toggle" />
            <a-alert v-if="state.error" type="error" show-icon :message="$t('DataSource.category.loadFailed')">
              <template #action><a-button @click="loadCategories()">{{ $t('DataSource.list.retry') }}</a-button></template>
            </a-alert>
            <a-skeleton v-else active :paragraph="{ rows: 10 }" />
          </div>
          <DataSourceList v-else
            :click-item="state.selected" :permission="permission"
            @update:value="listLength = $event" @refresh-category-list="refreshCategories"
          >
            <template #collapse>
              <PanelCollapseButton v-if="compact || collapsed" :collapsed="true" :aria-controls="startId" @toggle="toggle" />
            </template>
          </DataSourceList>
        </template>
      </ResponsiveSplitter>
    </FullPage>
  </j-page-container>
</template>

<script setup lang="ts">
import DataSourceList from './DataSourceList.vue'
import DataSourceCategorySidebar from './components/DataSourceCategorySidebar.vue'
import { useDataSourceCategories } from './composables/useDataSourceCategories'
import { ResponsiveSplitter, PanelCollapseButton } from '@jetlinks-web-core/components'

defineOptions({ name: 'Datasource' })

const scopePanel = ref<InstanceType<typeof ResponsiveSplitter>>()
const permission = 'system/DataSource'
const {
  state, treeData, nameRules, listLength, loadCategories, searchCategories,
  refreshCategories, selectCategory, openEditor, closeEditor, saveCategory, removeCategory,
} = useDataSourceCategories()
</script>

<style scoped lang="less">
.initial-state {
  padding: var(--space-6);
}
</style>
