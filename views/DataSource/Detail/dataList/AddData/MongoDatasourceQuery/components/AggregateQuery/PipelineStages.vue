<template>
  <div class="pipeline-stages">
    <div class="stages-header">
      <TitleComponent
        :data="$t('DataSource.MongoAggregateStages.100048-0')"
        :style="{ margin: 0 }"
      />
      <a-button
        size="small"
        type="text"
        @click="handleAddStage"
      >
        <template #icon>
          <AIcon type="PlusOutlined" />
        </template>
      </a-button>
    </div>

    <div
      ref="stagesListRef"
      class="stages-list"
    >
      <div
        v-for="(stage, index) in stages"
        :key="stage.id"
        :ref="(el) => setStageRef(el, index)"
        class="stage-item"
        :class="{ active: currentIndex === index, dragging: dragIndex === index }"
        draggable="true"
        @click="$emit('select', index)"
        @dragstart="handleDragStart(index, $event)"
        @dragover="handleDragOver($event)"
        @dragend="handleDragEnd"
        @drop="handleDrop(index)"
      >
        <div class="stage-content">
          <AIcon
            type="HolderOutlined"
            class="drag-handle"
          />
          <span class="stage-number">{{ index + 1 }}</span>
          <span class="stage-type">{{ stage.type }}</span>
        </div>
        <a-button
          type="text"
          size="small"
          danger
          @click.stop="$emit('remove', index)"
        >
          <template #icon>
            <AIcon
              type="DeleteOutlined"
              style="font-size: 12px"
            />
          </template>
        </a-button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onlyMessage } from '@jetlinks-web-core/utils'
import TitleComponent from '@jetlinks-web-core/components/TitleComponent/index.vue'
import { useI18n } from 'vue-i18n'

interface PipelineStage {
  id: string
  type: string
  body: string
}

const { t: $t } = useI18n()

const props = defineProps<{
  stages: PipelineStage[]
  currentIndex: number | null
  maxStagesReached?: boolean
}>()

const emit = defineEmits(['add', 'remove', 'select', 'reorder'])

const dragIndex = ref<number | null>(null)
const stagesListRef = ref<HTMLElement | null>(null)
const stageRefs = ref<Map<number, HTMLElement>>(new Map())

// 设置阶段元素的 ref
const setStageRef = (el: any, index: number) => {
  if (el) {
    stageRefs.value.set(index, el)
  } else {
    stageRefs.value.delete(index)
  }
}

const handleAddStage = () => {
  // 检查是否超过 20 个阶段
  if (props.stages.length >= 20) {
    onlyMessage($t('DataSource.MongoAggregateStages.100048-1'), 'warning')
    return
  }
  emit('add')
}

const handleDragStart = (index: number, event: DragEvent) => {
  dragIndex.value = index
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', String(index))
  }
}

const handleDragOver = (event: DragEvent) => {
  event.preventDefault()
  if (event.dataTransfer) {
    event.dataTransfer.dropEffect = 'move'
  }
}

const handleDragEnd = () => {
  dragIndex.value = null
}

const handleDrop = (toIndex: number) => {
  const fromIndex = dragIndex.value
  if (fromIndex !== null && fromIndex !== toIndex) {
    emit('reorder', fromIndex, toIndex)
  }
  handleDragEnd()
}

// 滚动到指定的阶段
const scrollToStage = (index: number) => {
  const stageElement = stageRefs.value.get(index)
  if (stageElement) {
    stageElement.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest'
    })
  }
}

defineExpose({
  scrollToStage
})
</script>

<style scoped lang="less">
.pipeline-stages {
  height: 100%;
  display: flex;
  flex-direction: column;

  .stages-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    height: 32px;
    margin: 0 8px 8px 0;
  }

  .stages-list {
    flex: 1;
    overflow-y: auto;
    overscroll-behavior: contain;
    overflow-x: hidden;
    padding: 4px;
    min-height: 0;
    scrollbar-gutter: stable;

    .stage-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 6px 8px;
      margin-bottom: 8px;
      background: var(--bg-hover);
      border: 1px solid var(--line);
      border-radius: 4px;
      cursor: move;
      user-select: none;
      transition: color var(--duration-fast), background-color var(--duration-fast), border-color var(--duration-fast);

      &:last-child {
        margin-bottom: 0;
      }

      &:hover:not(.dragging) {
        background: var(--bg);
        border-color: var(--shell-accent-sky-ink-hover);
        box-shadow: 0 2px 4px rgba(0, 0, 0, 0.08);
      }

      &.active {
        background: var(--shell-accent-sky-bg);
        border-color: var(--shell-accent-sky-ink);
      }

      &.dragging {
        opacity: 0.4;
      }

      .stage-content {
        display: flex;
        align-items: center;
        gap: 8px;
        flex: 1;
        min-width: 0;

        .drag-handle {
          flex-shrink: 0;
          cursor: move;
          color: var(--text-color-secondary);
          font-size: 12px;
          transition: color 0.2s;

          &:hover {
            color: var(--shell-accent-sky-ink);
          }
        }

        .stage-number {
          flex-shrink: 0;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-width: 16px;
          height: 16px;
          background: var(--shell-accent-sky-ink);
          color: var(--shell-active-ink);
          border-radius: 50%;
          font-size: var(--fs-12);
        }

        .stage-type {
          flex: 1;
          font-weight: 500;
          color: var(--text-color);
          font-size: 14px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
      }
    }
  }
}
</style>
