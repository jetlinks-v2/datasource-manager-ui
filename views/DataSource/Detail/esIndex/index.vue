<template>
  <div class="es-index-container">
    <IndexList @pending="pending = $event"
      :selected-index="selectedItem.index"
      @select="handleIndexSelect"
    />

    <a-divider
      type="vertical"
      class="divider"
    />

    <a-skeleton v-if="pending" active :paragraph="{ rows: 8 }" />
    <IndexContent v-else :selectedItem="selectedItem" />
  </div>
</template>

<script setup lang="ts">
import IndexList from './components/IndexList.vue'
import IndexContent from './components/IndexContent.vue'

const pending = ref(true)

defineOptions({ name: 'EsIndex' })

const selectedItem = ref({} as any)

const handleIndexSelect = (item: any) => {
  selectedItem.value = item
}
</script>

<style scoped lang="less">
.es-index-container {
  display: flex;
  height: 100%;
  border-radius: 8px;
}

.divider {
  height: 100%;
  margin: 0;
}
</style>
