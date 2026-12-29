<template>
  <div class="query-result">
    <div class="result-header">
      <TitleComponent
        :data="$t('DataSource.QueryResults.100041-0')"
        :style="{ margin: 0 }"
      />
      <a-button
        type="primary"
        @click="handleQuery"
      >
        <template #icon>
          <AIcon type="SearchOutlined" />
        </template>
        {{ $t('DataSource.Detail.100008-6') }}
      </a-button>
    </div>
    <QueryPage
      v-if="params.collection"
      :key="queryKey"
      :columns="columns"
      :params="params"
      :request="request"
      :scroll="{ y: 300 }"
    />
  </div>
</template>

<script setup lang="ts">
import TitleComponent from '@jetlinks-web-core/components/TitleComponent/index.vue'
import type { PropType } from 'vue'
import QueryPage from '../../../../QueryPage.vue'
import { useI18n } from 'vue-i18n'

defineOptions({ name: 'MongoQueryResults' })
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
  },
  queryKey: {
    type: Number,
    default: 0
  }
})

const { t: $t } = useI18n()

const emit = defineEmits(['query'])

const handleQuery = () => {
  emit('query')
}
</script>

<style scoped lang="less">
.result-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

:deep(::-webkit-scrollbar) {
  width: 7px;
  height: 7px;
}
</style>
