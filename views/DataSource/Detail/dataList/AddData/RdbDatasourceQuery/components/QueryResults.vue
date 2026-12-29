<template>
  <div class="query-result">
    <TitleComponent
      :data="$t('DataSource.QueryResults.100041-0')"
      :style="{ marginBottom: '0' }"
    />
    <QueryPage
      v-if="params.table || params.sql || params.index"
      :columns="columns"
      :params="params"
      :request="request"
      :scroll="{ y: 300 }"
    />
  </div>
</template>

<script setup lang="ts">
import type { PropType } from 'vue'
import QueryPage from '../../../../QueryPage.vue'
import { useI18n } from 'vue-i18n'

defineOptions({ name: 'RdbQueryResults' })
defineProps({
  columns: {
    type: Array,
    default: () => []
  },
  params: {
    type: Object,
    default: () => ({})
  },
  request: {
    type: Function as PropType<InstanceType<typeof QueryPage>['$props']['request']>,
    required: true
  }
})

const { t: $t } = useI18n()
</script>

<style scoped lang="less">
:deep(::-webkit-scrollbar) {
  width: 7px;
  height: 7px;
}
</style>
