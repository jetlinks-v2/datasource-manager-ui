<template>
  <a-modal
    :maskClosable="false"
    open
    :title="$t('DataSource.TypeAdd.100004-0')"
    @cancel="emit('close')"
    centered
    :width="516"
    :bodyStyle="{ maxHeight: '75vh', padding: '12px' }"
  >
    <a-row class="data-source-modal">
      <a-col :span="24">
        <div class="type-grid">
          <div
            v-for="item in dataType"
            :key="item.value"
            class="type-grid-item"
            @click="handleSelect(item)"
          >
            <div
              class="type-card"
              :class="{
                'is-disabled': item.disable,
                'is-active': item.value === activeType.value
              }"
            >
              <img
                :alt="item.value"
                :src="item.icon"
                class="type-image"
                draggable="false"
              />
              <!-- 敬请期待 -->
              <div
                class="type-image-mask"
                v-if="item.disable"
              >
                <span>{{ $t('DataSource.TypeAdd.100092-0') }}</span>
              </div>
              <!-- 选中标记 -->
              <div
                v-if="item.value === activeType.value"
                class="selected-mark"
              >
                <AIcon
                  type="CheckOutlined"
                  class="check-icon"
                />
              </div>
            </div>
          </div>
        </div>
      </a-col>
    </a-row>

    <template #footer>
      <a-space>
        <a-button
          type="primary"
          @click="handleClickNext"
        >
          {{ $t('DataSource.TypeAdd.100004-2') }}
        </a-button>
      </a-space>
    </template>
  </a-modal>
</template>

<script setup lang="ts">
import { typesData } from '../table'
import { cloneDeep } from 'lodash-es'
import { useSourceDetailStore } from '../../sourceDetail'
import { useI18n } from 'vue-i18n'

defineOptions({ name: 'TypeAdd' })

const { t: $t } = useI18n()

const emit = defineEmits(['close'])
const props = defineProps({
  active: {
    type: Object,
    default: {}
  }
})
const dataType = ref<any>(cloneDeep(typesData))
const activeType = ref(props.active)
const sourceDetailStore = useSourceDetailStore()

const handleSelect = (item: any) => {
  if (!item.disable) {
    activeType.value = {
      group: props.active.group,
      ...item
    }
  }
}

const handleClickNext = () => {
  // 缓存选择类型
  sourceDetailStore.saveType(activeType.value.name)
  emit('close', activeType.value)
}
</script>

<style lang="less" scoped>
.data-source-modal {
  .type-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 16px;
    justify-items: center;
  }

  .type-grid-item {
    cursor: pointer;
  }

  .type-card {
    position: relative;
    width: 94px;
    height: 94px;
    border-radius: 8px;
    border: 1px solid transparent;
    transition: color var(--duration-fast), background-color var(--duration-fast), border-color var(--duration-fast);
    overflow: hidden;

    &:hover:not(.is-disabled) {
      border-color: var(--shell-accent-sky-ink-hover);
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.09);
    }

    &.is-active {
      border-color: var(--shell-accent-sky-ink);
    }

    &.is-disabled {
      cursor: not-allowed;
      opacity: 0.8;
    }

    .type-image {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .type-image-mask {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      font-size: 12px;
      background-color: rgba(0, 0, 0, 0.5);
      color: var(--bg);
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .selected-mark {
      position: absolute;
      right: 0;
      bottom: 0;
      width: 0;
      height: 0;
      border: 12px solid transparent;
      border-bottom-color: var(--shell-accent-sky-ink);
      border-right-color: var(--shell-accent-sky-ink);
      border-bottom-right-radius: 6px;

      .check-icon {
        position: absolute;
        right: -10px;
        bottom: -10px;
        color: var(--shell-active-ink);
        font-size: var(--fs-12);
        font-weight: bold;
      }
    }
  }
}
</style>
