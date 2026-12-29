import { moduleRegistry } from '@jetlinks-web-core/utils/module-registry'
import registerSetting from './register'
import { name } from './package.json'
import i18n from '@jetlinks-web-core/locales'
import { registerDataSourceHelpPoints } from './documentHelpPoints'
import DetailWorkspaceSkeleton from '@jetlinks-web-core/components/PageRouteSkeleton/DetailSkeleton.vue'

const routerModules = import.meta.glob('./views/DataSource/**/index.vue')

const getAsyncRoutesMap = () => {
  const modules: Record<string, (typeof routerModules)[string]> = {}
  Object.keys(routerModules).forEach((item) => {
    const code = item.replace('./views/', '').replace('/index.vue', '')
    const key = `system/${code}`
    modules[key] = routerModules[item]
  })
  return modules
}

const getExtraRoutesMap = () => {
  return {
    'system/DataSource': {
      children: [
        {
          code: 'Detail',
          url: '/Detail/:id',
          name: i18n.global.t('DataSource.index.100001-13'),
          meta: {
            routeLoadingComponent: DetailWorkspaceSkeleton,
            routeLoadingOnQueryChange: false,
          },
          component: () => import('./views/DataSource/Detail/index.vue')
        }
      ]
    }
  }
}

export function getContentPanelOverrides() {
  return {
    'system/DataSource': { padding: 0 },
    'system/DataSource/Detail': { padding: 0 },
  }
}

const register = () => {
  moduleRegistry.register(name, registerSetting)
  registerDataSourceHelpPoints()
}

export default {
  getAsyncRoutesMap,
  getExtraRoutesMap,
  register,
  getContentPanelOverrides,
  priority: -100
}
