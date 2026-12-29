<template>
  <div
    class="card"
    @click.stop="handlePreview"
  >
    <header>
      <a-space>
        <AIcon type="CodeOutlined" />
        <j-ellipsis>
          <div class="title">{{ data.name }}</div>
        </j-ellipsis>
      </a-space>
      <!-- 操作按钮 -->
      <a-button
        type="text"
        size="small"
        class="action-btn"
        @click.stop="handleDebug"
      >
        <AIcon type="BugOutlined" />
      </a-button>
    </header>

    <div class="badge-wrapper">
      <span class="badge">{{ $t('DataSource.TableCard.100088-0') }}：</span>
      <j-ellipsis>{{ data.id }}</j-ellipsis>
    </div>

    <section>
      <p>
        <a-space>
          <span>{{ $t('DataSource.TableCard.100088-1') }}：</span>
          <j-ellipsis>{{ data.description || $t('comm.table.empty') }}</j-ellipsis>
        </a-space>
      </p>
      <p>
        <span>{{ $t('DataSource.TableCard.100088-2') }}：</span>
        {{ formatTime }}
      </p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import dayjs from 'dayjs'
import { useI18n } from 'vue-i18n'

const { t: $t } = useI18n()

const props = defineProps({
  data: {
    type: Object,
    required: true,
    default: () => ({
      name: '',
      id: '',
      description: '',
      createTime: ''
    })
  },
  createTime: {
    type: [String, Number],
    default: ''
  }
})

const emit = defineEmits(['click', 'debug'])

const formatTime = computed(() => dayjs(props.createTime).format('YYYY-MM-DD HH:mm:ss'))

const handlePreview = () => emit('click', props.data)

const handleDebug = () => emit('debug', props.data)
</script>

<style lang="less" scoped>
.card {
  margin: 8px;
  padding: 20px;
  background: var(--bg);
  border-radius: 8px;
  border: 1px solid var(--line);
  cursor: pointer;
  transition: color var(--duration-fast), background-color var(--duration-fast), border-color var(--duration-fast);
  width: 100%;

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
  }

  header {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 8px;
    justify-content: space-between;

    .anticon {
      font-size: 16px;
      color: var(--shell-accent-sky-ink);
    }

    .title {
      font-size: 16px;
      font-weight: 500;
      flex: 1;
    }

    .action-btn {
      flex-shrink: 0;
      color: var(--text-color-secondary);
      border: none;
      padding: 4px 8px;
      height: auto;
      transition: color var(--duration-fast), background-color var(--duration-fast), border-color var(--duration-fast);

      &:hover {
        color: var(--shell-accent-sky-ink);
        background-color: var(--shell-accent-sky-bg);
      }

      .anticon {
        font-size: 14px;
      }
    }
  }

  .badge-wrapper {
    display: flex;
    align-items: center;
    gap: 8px;
    padding-bottom: 12px;
    border-bottom: 1px solid var(--line);
    color: var(--text-color-secondary);

    .badge {
      white-space: nowrap;
    }
  }

  section {
    margin-top: 12px;

    p {
      margin: 8px 0;
      color: var(--text-color-secondary);

      span {
        color: var(--text-color);
        margin-right: 4px;
        white-space: nowrap;
      }
    }
  }
}
</style>
