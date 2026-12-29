import DefaultTheme from 'vitepress/theme'
import type { Theme } from 'vitepress'
import HomeEntries from './components/HomeEntries.vue'
import LifeStageGrid from './components/LifeStageGrid.vue'
import ModuleGrid from './components/ModuleGrid.vue'
import ProblemCenter from './components/ProblemCenter.vue'
import RelatedScenarios from './components/RelatedScenarios.vue'
import './custom.css'

/**
 * 自定义主题入口。
 * 在默认主题之上注册首页入口、人生阶段、问题中心和反向关联组件。
 */
const theme: Theme = {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.component('HomeEntries', HomeEntries)
    app.component('LifeStageGrid', LifeStageGrid)
    app.component('ModuleGrid', ModuleGrid)
    app.component('ProblemCenter', ProblemCenter)
    app.component('RelatedScenarios', RelatedScenarios)
  }
}

export default theme
