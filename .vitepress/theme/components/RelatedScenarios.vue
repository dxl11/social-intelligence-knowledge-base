<script setup lang="ts">
import { computed } from 'vue'
import { withBase } from 'vitepress'
import scenariosFile from '../../../knowledge/scenarios.json'

const STATUS_LABELS: Record<string, string> = {
  planned: '规划中',
  research: '研究中',
  draft: '草稿',
  review: '审核中',
  published: '正式发布',
  archived: '归档'
}

const props = defineProps<{
  moduleId?: string
  articleId?: string
}>()

/**
 * 按模块或理论文章筛选反向关联的场景目录。
 */
const relatedScenarios = computed(() => {
  return scenariosFile.scenarios.filter((item) => {
    if (props.moduleId && item.related_modules.includes(props.moduleId)) {
      return true
    }
    if (props.articleId && item.related_articles.includes(props.articleId)) {
      return true
    }
    return false
  })
})
</script>

<template>
  <section class="kb-related-scenarios">
    <p v-if="relatedScenarios.length === 0">当前没有关联的现实场景条目。</p>
    <ul v-else>
      <li v-for="item in relatedScenarios" :key="item.id">
        <a :href="withBase(`/scenarios/generated/${item.id}`)">{{ item.title }}</a>
        · {{ item.id }} · {{ STATUS_LABELS[item.status] ?? item.status }}
      </li>
    </ul>
  </section>
</template>
