<template>
  <div class="key-detail">
    <template v-if="selectedKey">
      <!-- 键信息头部 -->
      <div class="detail-header">
        <div class="header-title">
          <AIcon
            type="KeyOutlined"
            class="title-icon"
          />
          <j-ellipsis style="font-size: 16px; font-weight: 500">
            {{ selectedKey.name }}
          </j-ellipsis>
        </div>
        <div class="header-actions">
          <a-tooltip :title="$t('DataSource.RedisKeyDetail.100058-0')">
            <a-button
              danger
              type="text"
              :loading="deleteLoading"
              @click="handleDelete"
            >
              <template #icon>
                <AIcon type="DeleteOutlined" />
              </template>
            </a-button>
          </a-tooltip>
        </div>
      </div>

      <!-- 键基本信息 -->
      <div class="info-section">
        <a-row :gutter="16">
          <a-col :span="12">
            <a-space>
              {{ $t('DataSource.RedisKeyDetail.100058-1') }}：
              <a-tag
                v-if="keyType"
                :color="getTypeColor(keyType)"
              >
                {{ keyType.toUpperCase() }}
              </a-tag>
              <a-skeleton-input v-else-if="loading" active size="small" />
              <span v-else>—</span>
            </a-space>
          </a-col>
          <a-col :span="12">
            <a-space>
              {{ $t('DataSource.RedisKeyDetail.100058-2') }}：
              <span>{{ formatExpiration(expiration) }}</span>
            </a-space>
          </a-col>
        </a-row>
      </div>

      <!-- 数据内容 -->
      <div class="content-section">
        <div class="section-header">
          <TitleComponent
            :data="$t('DataSource.RedisKeyDetail.100058-3')"
            class="section-title"
          />
          <div
            v-if="dataCount !== null"
            class="section-count"
          >
            {{ dataCount }}
          </div>
        </div>

        <!-- 加载状态 -->
        <div
          v-if="loading"
          class="loading-container"
        >
          <a-skeleton active :paragraph="{ rows: 6 }" />
        </div>

        <!-- 数据展示 -->
        <a-alert v-else-if="loadError" type="error" show-icon :message="$t('DataSource.workspace.loadFailed')">
          <template #action><a-button @click="loadKeyDetail">{{ $t('DataSource.list.retry') }}</a-button></template>
        </a-alert>
        <template v-else-if="keyData != null">
          <component
            :is="currentTypeComponent"
            :data="keyData"
            show-total
            showAction
            :scroll="{ y: 'calc(100vh - 560px)' }"
            @count-updated="handleCountUpdate"
          />
        </template>

        <!-- 空状态 -->
        <div
          v-else
          class="empty-content"
        >
          <j-empty :description="$t('DataSource.List.100002-0')" />
        </div>
      </div>
    </template>

    <!-- 未选中状态 -->
    <div
      v-else
      class="empty-state"
    >
      <j-empty :description="$t('DataSource.List.100002-0')" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { queryDataSource } from '@datasource-manager-ui/api/data/datasource'
import { onlyMessage } from '@jetlinks-web-core/utils'
import { Modal } from 'ant-design-vue'
import { formatExpiration } from '../../utils'
import StringType from './dataTypes/StringType.vue'
import HashType from './dataTypes/HashType.vue'
import ListType from './dataTypes/ListType.vue'
import SetType from './dataTypes/SetType.vue'
import ZsetType from './dataTypes/ZsetType.vue'
import { useI18n } from 'vue-i18n'

interface KeyItem {
  type: 'dir' | 'key'
  name: string
  prefix?: string
}

const { t: $t } = useI18n()

const props = defineProps<{
  selectedKey: KeyItem | null
  datasourceId: string
  typeId: string
}>()

const emit = defineEmits<{
  deleted: []
  refresh: []
}>()

const loading = ref(false)
const loadError = ref(false)
const deleteLoading = ref(false)
const keyType = ref('')
const expiration = ref('')
const keyData = ref<any>(null)
const dataCount = ref<string | null>(null)

// 类型组件映射
const typeComponents: Record<string, any> = {
  string: StringType,
  hash: HashType,
  list: ListType,
  set: SetType,
  zset: ZsetType
}

// 当前使用的类型组件
const currentTypeComponent = computed(() => {
  const type = keyType.value?.toLowerCase()
  return typeComponents[type] || null
})

// 类型颜色映射
const typeColorMap: Record<string, string> = {
  string: 'blue',
  hash: 'green',
  list: 'orange',
  set: 'purple',
  zset: 'cyan'
}

const getTypeColor = (type: string) => {
  return typeColorMap[type?.toLowerCase()] || 'default'
}

// 处理数量更新
const handleCountUpdate = (count: string) => {
  dataCount.value = count
}

// 查询键类型
const fetchKeyType = async () => {
  try {
    const res = await queryDataSource(props.typeId, props.datasourceId, 'DataType', {
      key: props.selectedKey?.name
    })
    if (!res.success) throw new Error()
    if (res.status === 200) {
      keyType.value = res.result?.toLowerCase() || ''
    }
  } catch (error) {
    loadError.value = true
    keyType.value = ''
  }
}

// 查询过期时间
const fetchExpiration = async () => {
  try {
    const res = await queryDataSource(props.typeId, props.datasourceId, 'ExpirationTime', {
      key: props.selectedKey?.name
    })
    if (!res.success) throw new Error()
    if (res.status === 200) {
      expiration.value = res.result
    }
  } catch (error) {
    loadError.value = true
    expiration.value = '-1'
  }
}

// 查询键数据
const fetchKeyData = async () => {
  if (!keyType.value) return

  try {
    const res = await queryDataSource(props.typeId, props.datasourceId, 'GeneralQuery', {
      key: props.selectedKey?.name
    })
    if (!res.success) throw new Error()
    if (res.status === 200) {
      keyData.value = res.result
    }
  } catch (error) {
    loadError.value = true
    keyData.value = null
  }
}

// 加载键详情
const loadKeyDetail = async () => {
  if (!props.selectedKey) return

  // 重置状态
  loading.value = true
  loadError.value = false
  keyType.value = ''
  expiration.value = ''
  keyData.value = null
  dataCount.value = null

  try {
    // 并行查询类型和过期时间
    await Promise.all([fetchKeyType(), fetchExpiration()])

    // 等待类型查询完成后再查询数据
    if (keyType.value) {
      await fetchKeyData()
    }
  } finally {
    loading.value = false
  }
}

// 删除键
const handleDelete = () => {
  Modal.confirm({
    title: $t('DataSource.RedisKeyDetail.100058-5'),
    content: $t('DataSource.RedisKeyDetail.100058-6', { name: props.selectedKey?.name || '' }),
    okText: $t('DataSource.SourceAdd.100005-13'),
    cancelText: $t('DataSource.SourceAdd.100005-12'),
    okType: 'danger',
    onOk: async () => {
      deleteLoading.value = true
      try {
        const res = await queryDataSource(props.typeId, props.datasourceId, 'DelKey', {
          key: props.selectedKey?.name
        })
        if (res.success && res.status === 200) {
          onlyMessage($t('DataSource.List.100002-4'), 'success')
          emit('deleted')
          emit('refresh')
        } else {
          onlyMessage($t('DataSource.List.100002-5'), 'error')
        }
      } catch (error) {
        console.error(error)
        onlyMessage($t('DataSource.List.100002-5'), 'error')
      } finally {
        deleteLoading.value = false
      }
    }
  })
}

// 监听选中的键变化
watch(
  () => props.selectedKey,
  (newKey) => {
    if (newKey) {
      loadKeyDetail()
    }
  },
  { immediate: true }
)
</script>

<style scoped lang="less">
.key-detail {
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.detail-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 0 14px 0;
  border-bottom: 1px solid var(--line);
  margin-bottom: 20px;

  .header-title {
    display: flex;
    align-items: center;
    gap: 12px;
    flex: 1;
    min-width: 0;

    .title-icon {
      color: var(--shell-accent-sky-ink);
      flex-shrink: 0;
    }
  }
}

.info-section {
  padding: 14px;
  background: linear-gradient(135deg, var(--bg-hover) 0%, var(--bg-hover) 100%);
  border-radius: 4px;
  margin-bottom: 20px;
  border: 1px solid var(--line);

  .info-item {
    display: flex;
    align-items: center;
    gap: 8px;
  }
}

.content-section {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;

  .section-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 20px;

    .section-title {
      height: 20px;
      font-weight: 500;
      color: rgba(0, 0, 0, 0.85);
      margin: 0;
    }

    .section-count {
      margin-right: 12px;
      color: rgba(0, 0, 0, 0.65);
      font-weight: 500;
      white-space: nowrap;
    }
  }

  .loading-container {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    min-height: 300px;
    gap: 16px;
  }

  .empty-content {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 300px;
    border-radius: 8px;
  }
}

.empty-state {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 400px;
  border-radius: 8px;
}
</style>
