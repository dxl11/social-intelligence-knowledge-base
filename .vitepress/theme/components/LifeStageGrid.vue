<script setup lang="ts">
import { withBase } from 'vitepress'
import lifeStagesFile from '../../../knowledge/life-stages.json'

/**
 * 人生阶段网格。
 * 数据直接读取 knowledge/life-stages.json，避免在页面中再维护一套阶段名单。
 */
const lifeStages = lifeStagesFile.lifeStages
</script>

<template>
  <section class="kb-home-modules">
    <h2>八个人生阶段</h2>
    <p>按常见生活处境进入阶段介绍和场景目录。年龄范围只作为参考，同一问题可以关联多个阶段。</p>
    <div class="kb-module-grid">
      <a
        v-for="stage in lifeStages"
        :key="stage.id"
        class="kb-module-card"
        :href="withBase(`/life-stages/${stage.slug}/`)"
      >
        <span class="kb-module-card__id">{{ stage.id }}</span>
        <span class="kb-module-card__title">{{ stage.title }}</span>
        <span class="kb-module-card__summary">{{ stage.summary }}</span>
      </a>
    </div>
  </section>
</template>
