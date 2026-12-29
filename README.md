# 数据源管理

运行时数据源管理前端模块，菜单配置入口为 `baseMenu.json` 的 `system/DataSource`。

## 页面与请求行为

`/system/ps/data-sources` 由 `index.ts` 注册列表和详情的零内边距覆盖。详情路由预加载 `DetailWorkspaceSkeleton`，仅切换查询参数时保留当前工作区。

- `views/DataSource/index.vue` 通过 `ResponsiveSplitter` 组织分类和表格。分类加载期间两侧显示骨架，选中默认分类后才挂载列表。分类搜索仅过滤左侧树，点击分类时清空右侧筛选。侧栏默认宽 300px，支持拖动、收起和在窄窗口打开。
- `DataSourceList.vue` 使用 `ResponsiveToolbar`、`ConditionFilter` 和 `TableActions`。编辑常驻，命令配置与删除收进更多菜单，删除单独分隔并确认。分类、列表和编辑表单各自处理加载失败及重试。
- `Detail/index.vue` 以路由 ID 隔离详情、子页和回填请求。加载失败可重试，资源不存在时可返回列表。表、索引、集合、Redis 键和命令分别管理加载状态。
- `Detail/QueryPage.vue` 复用公共 `ProTable` 骨架及请求取消机制，供表数据、索引数据、集合数据和查询预览使用。请求失败保留重试入口，重试沿用失败页码和条数。只有成功返回零行才显示空态。索引与 Redis 追加失败时保留已显示的记录。
- `components/dataSourceModal/SourceDetailsAdd.vue` 等待分类就绪后回填表单，校验开始时锁定提交。命令导入通过 `system/DataSource:import` 控制，上传完成后再次校验权限。

<details>
<summary>页面实现、资源与测试文件索引</summary>

- 模块根目录　[index.ts](index.ts)
- `locales/lang`　[en.json](locales/lang/en.json)、[ja.json](locales/lang/ja.json)、[zh.json](locales/lang/zh.json)
- `tests`　[dataSourcePage.test.mjs](tests/dataSourcePage.test.mjs)
- `views/DataSource`　[DataSourceList.vue](views/DataSource/DataSourceList.vue)、[index.vue](views/DataSource/index.vue)
- `views/DataSource/Detail`　[QueryPage.vue](views/DataSource/Detail/QueryPage.vue)、[index.vue](views/DataSource/Detail/index.vue)
- `views/DataSource/Detail/collection`　[index.vue](views/DataSource/Detail/collection/index.vue)
- `views/DataSource/Detail/collection/components`　[CollectionDataTable.vue](views/DataSource/Detail/collection/components/CollectionDataTable.vue)、[CollectionList.vue](views/DataSource/Detail/collection/components/CollectionList.vue)、[CollectionStats.vue](views/DataSource/Detail/collection/components/CollectionStats.vue)、[IndexKeysPreview.vue](views/DataSource/Detail/collection/components/IndexKeysPreview.vue)、[PreviewModal.vue](views/DataSource/Detail/collection/components/PreviewModal.vue)
- `views/DataSource/Detail/dataList`　[index.vue](views/DataSource/Detail/dataList/index.vue)
- `views/DataSource/Detail/dataList/AddData`　[index.vue](views/DataSource/Detail/dataList/AddData/index.vue)、[utils.ts](views/DataSource/Detail/dataList/AddData/utils.ts)
- `views/DataSource/Detail/dataList/AddData/ApiSend`　[index.vue](views/DataSource/Detail/dataList/AddData/ApiSend/index.vue)
- `views/DataSource/Detail/dataList/AddData/ApiSend/RequestParams`　[index.vue](views/DataSource/Detail/dataList/AddData/ApiSend/RequestParams/index.vue)
- `views/DataSource/Detail/dataList/AddData/ApiSend/ResponseResult`　[index.vue](views/DataSource/Detail/dataList/AddData/ApiSend/ResponseResult/index.vue)
- `views/DataSource/Detail/dataList/AddData/EsDatasourceQuery`　[index.vue](views/DataSource/Detail/dataList/AddData/EsDatasourceQuery/index.vue)
- `views/DataSource/Detail/dataList/AddData/EsDatasourceQuery/components`　[EsFieldSelector.vue](views/DataSource/Detail/dataList/AddData/EsDatasourceQuery/components/EsFieldSelector.vue)
- `views/DataSource/Detail/dataList/AddData/MongoDatasourceQuery/components`　[CommonQuery.vue](views/DataSource/Detail/dataList/AddData/MongoDatasourceQuery/components/CommonQuery.vue)、[FieldSelector.vue](views/DataSource/Detail/dataList/AddData/MongoDatasourceQuery/components/FieldSelector.vue)、[QueryResults.vue](views/DataSource/Detail/dataList/AddData/MongoDatasourceQuery/components/QueryResults.vue)
- `views/DataSource/Detail/dataList/AddData/MongoDatasourceQuery/components/AggregateQuery`　[HelpDocument.vue](views/DataSource/Detail/dataList/AddData/MongoDatasourceQuery/components/AggregateQuery/HelpDocument.vue)、[PipelineStages.vue](views/DataSource/Detail/dataList/AddData/MongoDatasourceQuery/components/AggregateQuery/PipelineStages.vue)、[StageEditor.vue](views/DataSource/Detail/dataList/AddData/MongoDatasourceQuery/components/AggregateQuery/StageEditor.vue)、[index.vue](views/DataSource/Detail/dataList/AddData/MongoDatasourceQuery/components/AggregateQuery/index.vue)
- `views/DataSource/Detail/dataList/AddData/MongoDatasourceQuery/utils`　[pipelineParser.ts](views/DataSource/Detail/dataList/AddData/MongoDatasourceQuery/utils/pipelineParser.ts)
- `views/DataSource/Detail/dataList/AddData/RdbDatasourceQuery`　[index.vue](views/DataSource/Detail/dataList/AddData/RdbDatasourceQuery/index.vue)
- `views/DataSource/Detail/dataList/AddData/RdbDatasourceQuery/components`　[FieldSelector.vue](views/DataSource/Detail/dataList/AddData/RdbDatasourceQuery/components/FieldSelector.vue)、[QueryResults.vue](views/DataSource/Detail/dataList/AddData/RdbDatasourceQuery/components/QueryResults.vue)
- `views/DataSource/Detail/dataList/AddData/RedisDatasourceQuery/components`　[CommonQuery.vue](views/DataSource/Detail/dataList/AddData/RedisDatasourceQuery/components/CommonQuery.vue)、[LuaScriptEditor.vue](views/DataSource/Detail/dataList/AddData/RedisDatasourceQuery/components/LuaScriptEditor.vue)、[ScriptQuery.vue](views/DataSource/Detail/dataList/AddData/RedisDatasourceQuery/components/ScriptQuery.vue)
- `views/DataSource/Detail/dataList/AddData/WebSocketSend`　[index.vue](views/DataSource/Detail/dataList/AddData/WebSocketSend/index.vue)
- `views/DataSource/Detail/dataList/AddData/WebSocketSend/RequestParams`　[index.vue](views/DataSource/Detail/dataList/AddData/WebSocketSend/RequestParams/index.vue)
- `views/DataSource/Detail/dataList/AddData/WebSocketSend/ResponseResult`　[index.vue](views/DataSource/Detail/dataList/AddData/WebSocketSend/ResponseResult/index.vue)
- `views/DataSource/Detail/dataList/AddData/components`　[CommandList.vue](views/DataSource/Detail/dataList/AddData/components/CommandList.vue)、[CommandModal.vue](views/DataSource/Detail/dataList/AddData/components/CommandModal.vue)、[DebugModal.vue](views/DataSource/Detail/dataList/AddData/components/DebugModal.vue)、[JsonEditor.vue](views/DataSource/Detail/dataList/AddData/components/JsonEditor.vue)、[TableCard.vue](views/DataSource/Detail/dataList/AddData/components/TableCard.vue)、[utils.ts](views/DataSource/Detail/dataList/AddData/components/utils.ts)
- `views/DataSource/Detail/dataList/AddData/components/CheckTest`　[index.vue](views/DataSource/Detail/dataList/AddData/components/CheckTest/index.vue)
- `views/DataSource/Detail/dataList/AddData/components/CommandParams`　[CommandTable.vue](views/DataSource/Detail/dataList/AddData/components/CommandParams/CommandTable.vue)、[DataTypeCell.vue](views/DataSource/Detail/dataList/AddData/components/CommandParams/DataTypeCell.vue)、[DataTypeEditor.vue](views/DataSource/Detail/dataList/AddData/components/CommandParams/DataTypeEditor.vue)、[index.vue](views/DataSource/Detail/dataList/AddData/components/CommandParams/index.vue)
- `views/DataSource/Detail/dataList/AddData/components/CommandParams/DataType`　[Boolean.vue](views/DataSource/Detail/dataList/AddData/components/CommandParams/DataType/Boolean.vue)、[Enum.vue](views/DataSource/Detail/dataList/AddData/components/CommandParams/DataType/Enum.vue)、[Object.vue](views/DataSource/Detail/dataList/AddData/components/CommandParams/DataType/Object.vue)
- `views/DataSource/Detail/esIndex`　[index.vue](views/DataSource/Detail/esIndex/index.vue)
- `views/DataSource/Detail/esIndex/components`　[IndexContent.vue](views/DataSource/Detail/esIndex/components/IndexContent.vue)、[IndexList.vue](views/DataSource/Detail/esIndex/components/IndexList.vue)
- `views/DataSource/Detail/info`　[RedisConnection.vue](views/DataSource/Detail/info/RedisConnection.vue)
- `views/DataSource/Detail/info/components`　[DescriptionItemList.vue](views/DataSource/Detail/info/components/DescriptionItemList.vue)、[InfoCard.vue](views/DataSource/Detail/info/components/InfoCard.vue)
- `views/DataSource/Detail/query`　[index.vue](views/DataSource/Detail/query/index.vue)
- `views/DataSource/Detail/redisKey`　[index.vue](views/DataSource/Detail/redisKey/index.vue)
- `views/DataSource/Detail/redisKey/components`　[KeyDetail.vue](views/DataSource/Detail/redisKey/components/KeyDetail.vue)、[KeyList.vue](views/DataSource/Detail/redisKey/components/KeyList.vue)
- `views/DataSource/Detail/redisKey/components/dataTypes`　[PreviewPopover.vue](views/DataSource/Detail/redisKey/components/dataTypes/PreviewPopover.vue)、[StringType.vue](views/DataSource/Detail/redisKey/components/dataTypes/StringType.vue)
- `views/DataSource/Detail/table`　[index.vue](views/DataSource/Detail/table/index.vue)
- `views/DataSource/Detail/table/components`　[TableContent.vue](views/DataSource/Detail/table/components/TableContent.vue)、[TableList.vue](views/DataSource/Detail/table/components/TableList.vue)
- `views/DataSource/components`　[DataSourceCategorySidebar.vue](views/DataSource/components/DataSourceCategorySidebar.vue)、[FormItem.vue](views/DataSource/components/FormItem.vue)、[ListHeader.vue](views/DataSource/components/ListHeader.vue)、[table.ts](views/DataSource/components/table.ts)
- `views/DataSource/components/dataSourceModal`　[DialogTips.vue](views/DataSource/components/dataSourceModal/DialogTips.vue)、[SourceDetailsAdd.vue](views/DataSource/components/dataSourceModal/SourceDetailsAdd.vue)、[TypeAdd.vue](views/DataSource/components/dataSourceModal/TypeAdd.vue)
- `views/DataSource/components/dataSourceModal/FormItem`　[BaseFormInfo.vue](views/DataSource/components/dataSourceModal/FormItem/BaseFormInfo.vue)、[FormItemMongo.vue](views/DataSource/components/dataSourceModal/FormItem/FormItemMongo.vue)、[FormItemRedis.vue](views/DataSource/components/dataSourceModal/FormItem/FormItemRedis.vue)、[FormItemWebSocket.vue](views/DataSource/components/dataSourceModal/FormItem/FormItemWebSocket.vue)
- `views/DataSource/components/dataSourceModal/FormItem/FormItemApi`　[HeaderParamsTable.vue](views/DataSource/components/dataSourceModal/FormItem/FormItemApi/HeaderParamsTable.vue)、[index.vue](views/DataSource/components/dataSourceModal/FormItem/FormItemApi/index.vue)
- `views/DataSource/composables`　[useDataSource.ts](views/DataSource/composables/useDataSource.ts)、[useDataSourceCategories.ts](views/DataSource/composables/useDataSourceCategories.ts)、[useDataSourceList.ts](views/DataSource/composables/useDataSourceList.ts)、[useTestConnection.ts](views/DataSource/composables/useTestConnection.ts)

</details>

## 验证范围

- 在模块目录执行 `node --test tests/*.test.mjs`，30 项通过。覆盖分类并发刷新、组合筛选、分页重试、迟到响应、弹窗流程、数据能力和帮助入口。
- Vue 定向编译通过，覆盖 98 个组件和 80 个样式块。中英日文各 913 个文案键，包含集合预览和 Redis 的 14 个补全键。键名、占位符、旧包导入、CSS 变量、可见中文和废弃弹窗绑定检查通过。
- 在 `runtime-ui` 下执行 `pnpm exec vue-tsc --noEmit --pretty false -p modules/datasource-manager-ui/tsconfig.json` 可复核类型检查。当前仍有 153 条诊断，其中共享代码 152 条，本模块 1 条为 `index.ts` 注册资源与 `ModuleResource` 的既有类型不匹配。
- 工作区和模块未提供独立 lint 脚本。本次未运行构建、浏览器或真实后端联调。可在 `runtime-ui` 执行 `pnpm dev` 后复核分类回填、连接测试、导入权限、分页失败及不同 ID 间快速切换。

## 菜单数据权限

菜单使用 `assetTypes` 同时声明 `datasource`（数据源配置）和 `datasource_group`（数据源分类），使两类资产均可配置“自己创建”等数据范围。保留 `assetType: "datasource"`，支持多资产配置的权限解析优先使用 `assetTypes`。

分类查询入口为 `api/data/index.ts#getDataSourceGroup`，调用 `/datasource/config/group/_query/no-paging`，对应资产类型为 `datasource_group`。

菜单配置变更后需同步服务端菜单，并检查、重新保存已有授权中两种资产类型的数据范围；静态配置不会自动迁移服务端已有授权。验收时应使用不同创建人的数据源及分类，确认“自己创建”分别限制两类资产的查询结果。
