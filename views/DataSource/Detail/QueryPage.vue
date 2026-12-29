<template>
  <a-alert v-if="loadError" type="error" show-icon :message="$t('DataSource.workspace.loadFailed')">
    <template #action>
      <a-button @click="retry">{{ $t('DataSource.list.retry') }}</a-button>
    </template>
  </a-alert>
  <j-pro-table
    ref="tableRef"
    v-bind="$attrs"
    :request="loadPage"
    :body-style="{ padding: 0, background: 'transparent' }"
    mode="TABLE"
    @request-error="loadError = true"
  >
    <template #emptyText>
      <div>
        <CloudEmpty v-if="loadedSuccessfully && !loadError" :description="$t('DataSource.List.100002-0')" />
      </div>
    </template>
    <template v-if="$slots.action" #action="row">
      <slot name="action" v-bind="row" />
    </template>
  </j-pro-table>
</template>

<script setup lang="ts">
import { ref } from 'vue'

defineOptions({ name: 'DataSourceQueryPage', inheritAttrs: false })

interface PageQuery extends Record<string, unknown> {
  pageIndex?: number
  pageSize?: number
}
const props = defineProps<{
  request: (query: PageQuery, context: { signal: AbortSignal }) => Promise<{
    success: boolean
    result?: { data?: unknown[]; pageIndex?: number; pageSize?: number; total?: number }
  }>
}>()

const tableRef = ref<{ reload: () => void }>()
const loadedSuccessfully = ref(false)
const loadError = ref(false)
let lastPage: PageQuery = {}
let retryPage: PageQuery | undefined

function retry() {
  // ProTable.reload 默认回到上次成功页，重试时需保留失败的页码和每页条数。
  retryPage = lastPage
  tableRef.value?.reload()
}

async function loadPage(query: PageQuery, context: { signal: AbortSignal }) {
  const page = retryPage ?? { pageIndex: query.pageIndex, pageSize: query.pageSize }
  retryPage = undefined
  lastPage = page
  loadedSuccessfully.value = false
  loadError.value = false
  const response = await props.request({ ...query, ...page }, context)
  if (context.signal.aborted) return response
  if (!response.success || !response.result) throw new Error('QueryPager failed')
  loadedSuccessfully.value = true
  return { ...response, result: { ...page, ...response.result } }
}
</script>
