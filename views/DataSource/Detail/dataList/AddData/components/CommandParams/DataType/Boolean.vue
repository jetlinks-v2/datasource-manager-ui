<template>
  <div class="content-warp">
    <a-form
      :model="formData"
      layout="vertical"
      ref="formRef"
    >
      <a-form-item
        :label="$t('DataSource.Boolean.100028-0')"
        name="trueFalse"
        :rules="[{ required: true, validator: validateInputs, trigger: 'blur' }]"
        :auto-link="false"
      >
        <div class="input-wrapper">
          <a-input
            v-model:value="formData.trueText"
            :placeholder="$t('DataSource.Boolean.100028-1')"
            :disabled="readonly"
            :maxlength="64"
          />
          <span>-</span>
          <a-input
            v-model:value="formData.trueValue"
            :placeholder="$t('DataSource.Boolean.100028-2')"
            :disabled="readonly"
            :maxlength="64"
          />
        </div>
        <div class="input-wrapper">
          <a-input
            v-model:value="formData.falseText"
            :placeholder="$t('DataSource.Boolean.100028-1')"
            :disabled="readonly"
            :maxlength="64"
          />
          <span>-</span>
          <a-input
            v-model:value="formData.falseValue"
            :placeholder="$t('DataSource.Boolean.100028-2')"
            :disabled="readonly"
            :maxlength="64"
          />
        </div>
      </a-form-item>
    </a-form>
  </div>
</template>

<script setup lang="ts">
import { cloneDeep } from 'lodash-es'
import { useI18n } from 'vue-i18n'

const { t: $t } = useI18n()

const props = defineProps({
  data: {
    type: Object,
    default: {}
  },
  readonly: {
    type: Boolean,
    default: false
  }
})

const { data, readonly } = toRefs(props)

const formRef = ref()
const formData = reactive({
  trueValue: 'true',
  trueText: $t('DataSource.workspace.yes'),
  falseValue: 'false',
  falseText: $t('DataSource.workspace.no'),
  type: 'boolean'
})

const validateInputs = (_: any, value: string, callback: Function) => {
  const { trueValue, trueText, falseValue, falseText } = formData
  if (!trueValue || !trueText || !falseValue || !falseText) {
    callback(new Error($t('DataSource.Boolean.100028-3')))
  } else {
    callback()
  }
}

const getData = async () => {
  const valid = await formRef.value.validate()
  if (valid) return formData
}

const setData = (data: object) => {
  Object.assign(formData, cloneDeep(data))
}

watch(
  data,
  () => {
    setData(data.value)
  },
  { immediate: true }
)

defineExpose({
  getData,
  setData
})
</script>

<style scoped lang="less">
.content-warp {
  width: 400px;

  .input-wrapper {
    display: flex;
    align-items: center;
    margin-top: 12px;

    span {
      margin: 0 5px;
    }
  }
}
</style>
