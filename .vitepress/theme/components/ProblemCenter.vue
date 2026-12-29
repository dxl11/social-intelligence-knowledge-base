<script setup lang="ts">
import { computed, ref } from 'vue'
import { withBase } from 'vitepress'
import lifeStagesFile from '../../../knowledge/life-stages.json'
import modulesFile from '../../../knowledge/modules.json'
import problemTypesFile from '../../../knowledge/scenario-categories.json'
import scenariosFile from '../../../knowledge/scenarios.json'

const STATUS_LABELS: Record<string, string> = {
  planned: '规划中',
  research: '研究中',
  draft: '草稿',
  review: '审核中',
  published: '正式发布',
  archived: '归档'
}

const keyword = ref('')
const stageFilter = ref('')
const problemTypeFilter = ref('')
const statusFilter = ref('')

const lifeStages = lifeStagesFile.lifeStages
const problemTypes = problemTypesFile.problemTypes
const modules = modulesFile.modules
const scenarios = scenariosFile.scenarios

const stageMap = new Map(lifeStages.map((item) => [item.id, item]))
const problemTypeMap = new Map(problemTypes.map((item) => [item.id, item]))
const moduleMap = new Map(modules.map((item) => [item.id, item]))

/**
 * 按关键词、人生阶段、问题方向和状态筛选场景目录。
 */
const filteredScenarios = computed(() => {
  const query = keyword.value.trim().toLowerCase()

  return scenarios.filter((item) => {
    if (stageFilter.value && !item.life_stage.includes(stageFilter.value)) {
      return false
    }
    if (problemTypeFilter.value && item.problem_type !== problemTypeFilter.value) {
      return false
    }
    if (statusFilter.value && item.status !== statusFilter.value) {
      return false
    }
    if (!query) {
      return true
    }

    const haystack = [
      item.id,
      item.title,
      item.tags.join(' '),
      item.life_stage.map((stageId) => stageMap.get(stageId)?.title ?? stageId).join(' '),
      problemTypeMap.get(item.problem_type)?.title ?? item.problem_type
    ]
      .join(' ')
      .toLowerCase()

    return haystack.includes(query)
  })
})

/**
 * 生成模块阅读链接。
 *
 * @param moduleId 模块编号
 * @returns 模块介绍页路径；模块不存在时返回空字符串
 */
function moduleLink(moduleId: string): string {
  const moduleItem = moduleMap.get(moduleId)
  return moduleItem ? withBase(`/modules/${moduleItem.slug}/`) : ''
}
</script>

<template>
  <section class="kb-problem-center">
    <div class="kb-filter-bar">
      <label>
        关键词
        <input v-model="keyword" type="search" placeholder="搜索标题、编号或标签" />
      </label>
      <label>
        人生阶段
        <select v-model="stageFilter">
          <option value="">全部阶段</option>
          <option v-for="stage in lifeStages" :key="stage.id" :value="stage.id">
            {{ stage.id }} {{ stage.title }}
          </option>
        </select>
      </label>
      <label>
        问题类型
        <select v-model="problemTypeFilter">
          <option value="">全部类型</option>
          <option v-for="problemType in problemTypes" :key="problemType.id" :value="problemType.id">
            {{ problemType.id }} {{ problemType.title }}
          </option>
        </select>
      </label>
      <label>
        文章状态
        <select v-model="statusFilter">
          <option value="">全部状态</option>
          <option value="planned">规划中</option>
          <option value="draft">草稿</option>
          <option value="review">审核中</option>
          <option value="published">正式发布</option>
        </select>
      </label>
    </div>

    <p class="kb-filter-count">当前显示 {{ filteredScenarios.length }} 条目录。</p>

    <article v-for="item in filteredScenarios" :key="item.id" class="kb-scenario-card">
      <header>
        <a :href="withBase(`/scenarios/generated/${item.id}`)">{{ item.title }}</a>
        <span class="kb-status">{{ STATUS_LABELS[item.status] ?? item.status }}</span>
      </header>
      <p class="kb-scenario-card__meta">
        {{ item.id }}
        ·
        {{ item.life_stage.map((stageId) => stageMap.get(stageId)?.title ?? stageId).join('、') }}
        ·
        {{ problemTypeMap.get(item.problem_type)?.title ?? item.problem_type }}
      </p>
      <p>
        关联理论：
        <template v-if="item.related_modules.length === 0">暂无</template>
        <template v-else>
          <a
            v-for="moduleId in item.related_modules"
            :key="moduleId"
            class="kb-inline-link"
            :href="moduleLink(moduleId)"
          >
            {{ moduleMap.get(moduleId)?.title ?? moduleId }}
          </a>
        </template>
      </p>
      <p>
        关联案例：
        <span v-if="item.related_cases.length === 0">当前没有入库案例</span>
        <span v-else>{{ item.related_cases.join('、') }}</span>
      </p>
    </article>
  </section>
</template>
