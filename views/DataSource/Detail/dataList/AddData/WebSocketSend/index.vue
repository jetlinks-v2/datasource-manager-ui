<template>
  <div class="websocket-send-container">
    <a-form-item
      :label="$t('DataSource.WebSocketSend.100084-0')"
      :name="['configuration', 'expression', 'uri', 'url']"
      :rules="[{ required: true, validator: validateUri, trigger: 'blur' }]"
    >
      <div style="display: flex; justify-content: space-between">
        <a-input-group compact>
          <a-form-item-rest>
            <a-select
              v-model:value="protocol"
              style="width: 10%"
              @change="handleProtocolChange"
            >
              <a-select-option value="ws://">ws://</a-select-option>
              <a-select-option value="wss://">wss://</a-select-option>
            </a-select>
          </a-form-item-rest>

          <a-input
            v-model:value="expression.uri.url"
            style="width: 90%"
            :placeholder="$t('DataSource.WebSocketSend.100084-1')"
            :maxlength="65535"
            @change="handleUriChange"
          />
        </a-input-group>
      </div>
    </a-form-item>

    <RequestParams
      ref="requestParamsRef"
      v-model:data="expression"
    >
      <template #checkTest="{ params }">
        <CheckTest
          ref="checkTestRef"
          :queryParams="params"
          :historyParams="data.defaultParams"
          @update:data="handleCheckTestSave"
        >
          <template #sendOutButton>
            <a-button
              type="primary"
              @click="handleSend"
              :loading="sending"
            >
              <AIcon type="SendOutlined" />
              {{ $t('DataSource.WebSocketSend.100084-2') }}
            </a-button>
          </template>
        </CheckTest>
      </template>
    </RequestParams>

    <ResponseResult
      ref="responseResultRef"
      :data="checkTestDataSource"
      @blur="handleBlur"
    />
  </div>
</template>

<script setup lang="ts">
import RequestParams from './RequestParams/index.vue'
import CheckTest from '../components/CheckTest/index.vue'
import ResponseResult from './ResponseResult/index.vue'
import { onlyMessage } from '@jetlinks-web-core/utils'
import { Rule } from 'ant-design-vue/es/form'
import { SelectValue } from 'ant-design-vue/lib/select'
import { convertParamsToObject, transformArray, validateDynamicParams, validateUrlChars } from '../components/utils'
import { queryDataSource } from '@datasource-manager-ui/api/data/datasource'
import type { WebSocketProtocol } from '../type'
import { cloneDeep } from 'lodash-es'
import { useI18n } from 'vue-i18n'

defineOptions({ name: 'WebSocketSend' })

const { t: $t } = useI18n()

const props = defineProps({
  formRef: {
    type: Object,
    default: () => ({})
  },
  data: {
    type: Object,
    required: true
  }
})

const emit = defineEmits(['update:expression'])
const route = useRoute()
const typeId = route.query.typeId as string
const dataSourceId = route.params.id as string
const expression = ref()
const protocol = ref<WebSocketProtocol>('ws://')
const checkTestRef = ref()
const sending = ref(false)
const requestParamsRef = ref()
const responseResultRef = ref()
const checkTestDataSource = ref<any>({})
const dynamicParams = ref<any>([])

const getUrl = (value: string) => {
  return value.startsWith(protocol.value) ? value : `${protocol.value}${value}`
}

const validateUri = async (_: Rule) => {
  const value = expression.value?.uri?.url
  if (!value) {
    return Promise.reject($t('DataSource.WebSocketSend.100084-1'))
  }

  if (value.startsWith('/')) {
    return Promise.reject($t('DataSource.WebSocketSend.100084-4'))
  }
  if (value.endsWith('/')) {
    return Promise.reject($t('DataSource.WebSocketSend.100084-5'))
  }

  // 验证动态参数格式
  const validationResult = validateDynamicParams(value)
  if (!validationResult.valid) {
    const firstError = validationResult.errors[0]
    return Promise.reject($t(firstError.message))
  }

  // 验证 URL 特殊字符
  const urlCharsResult = validateUrlChars(value)
  if (!urlCharsResult.valid) {
    const firstError = urlCharsResult.errors[0]
    return Promise.reject($t(firstError.message, { char: firstError.text }))
  }

  try {
    new URL(getUrl(value))
  } catch (error) {
    return Promise.reject($t('DataSource.WebSocketSend.100084-6'))
  }

  return Promise.resolve()
}

const validate = async () => {
  if (!(await requestParamsRef.value?.validateAll())) {
    return false
  }

  requestParamsRef.value?.handleUriChange()
  return true
}

const handleCheckTestSave = (data: any) => {
  dynamicParams.value = data
}

const handleProtocolChange = (value: SelectValue) => {
  protocol.value = value as WebSocketProtocol
}

const handleUriChange = (e: Event) => {
  expression.value.uri.url = (e.target as HTMLInputElement).value
  requestParamsRef.value?.handleUriChange()
}

const handleBlur = (bodyData: any) => {
  checkTestDataSource.value = bodyData
}

const validateAll = () => {
  return props.formRef
    ?.validate([['configuration', 'expression', 'uri', 'url']])
    .then(async () => {
      if (!(await validate())) {
        return false
      }

      if (!responseResultRef.value?.isValid) {
        onlyMessage($t('DataSource.WebSocketSend.100084-7'), 'error')
        return false
      }

      expression.value.uri.url = getUrl(expression.value.uri.url)
      const latestBody = responseResultRef.value?.getCurrentBody() || checkTestDataSource.value
      const inputs = convertParamsToObject(dynamicParams.value)
      emit('update:expression', expression.value, latestBody, inputs)
      return true
    })
    .catch(() => {
      onlyMessage($t('DataSource.WebSocketSend.100084-8'), 'error')
      return false
    })
}

const handleSend = async () => {
  if (!(await checkTestRef.value?.validateAll())) {
    requestParamsRef.value?.handleCheckTest?.()
    onlyMessage($t('DataSource.WebSocketSend.100084-9'), 'error')
    return false
  }

  try {
    await props.formRef
      ?.validate([['configuration', 'expression', 'uri', 'url']])
      .then(async () => {
        sending.value = true
        const { uri, queryParams, headers, message } = expression.value

        const _expression = {
          uri: {
            url: getUrl(uri.url)
          },
          queryParams: transformArray(queryParams),
          headers: transformArray(headers),
          message: message || {}
        }
        const dynamicParamsData = convertParamsToObject(dynamicParams.value)

        const sendParams = {
          inputs: dynamicParamsData,
          expression: _expression
        }

        const res = await queryDataSource(typeId, dataSourceId, 'WebSocketExprRequest', sendParams)

        if (res.status === 200) {
          checkTestDataSource.value = res.result?.payload || {}
          onlyMessage($t('DataSource.WebSocketSend.100084-10'))
          emit('update:expression', expression.value, checkTestDataSource.value, dynamicParamsData)
        }
      })
      .catch((e: any) => {
        onlyMessage(e.errorFields[0].errors[0], 'error')
      })
  } finally {
    sending.value = false
  }
}

const initProtocol = () => {
  const url = expression.value?.uri?.url
  if (!url) return

  const match = url.match(/^(wss?:\/\/)(.*)$/)

  if (match) {
    protocol.value = match[1]
    expression.value.uri.url = match[2]
  }
}

watch(
  () => props.data?.expression,
  (newExpression) => {
    if (newExpression) {
      expression.value = cloneDeep(newExpression)
      initProtocol()
    }
  },
  { immediate: true, deep: true }
)

onMounted(() => {
  nextTick(() => {
    requestParamsRef.value?.handleUriChange()
  })
})

defineExpose({
  validateAll
})
</script>

<style scoped lang="less">
.websocket-send-container {
  height: 100%;
  width: 100%;
  padding: 15px;
  overflow-y: auto;
  overscroll-behavior: contain;
}
</style>
