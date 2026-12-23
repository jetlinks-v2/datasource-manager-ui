import { request } from '@jetlinks-web/core'

/**
 * 批量上传
 * @param data 文件列表
 * @param publicAccess 是否鉴权
 * @returns
 */
export const fileBatchUpload = (data: any, publicAccess?: boolean) => {
  const url = '/file/batch/upload'
  return request.post(publicAccess ? url : url + '?options=publicAccess', data)
}

/**
 * 获取文件url
 * @param id 文件id
 * @param thumb 压缩参数
 * @returns
 */
export { getFileUrlById } from '@jetlinks-web-core/services/file-address'
