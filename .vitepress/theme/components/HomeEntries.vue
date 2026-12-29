<script setup lang="ts">
import { withBase } from 'vitepress'

/**
 * 首页三大知识入口。
 * 理论知识、人生阶段和现实问题解决中心分别进入独立体系，并保持互相引用。
 */
const entries = [
  {
    id: 'theory',
    title: '理论知识',
    summary: '从十二大模块进入概念、机制、判断方法和证据标准。',
    link: '/modules/'
  },
  {
    id: 'stages',
    title: '人生阶段',
    summary: '按八个人生阶段浏览真实生活场景。年龄只作为参考。',
    link: '/life-stages/'
  },
  {
    id: 'problems',
    title: '现实问题解决中心',
    summary: '按问题方向、关键词和人生阶段检索具体现实问题。',
    link: '/problems/'
  }
]
</script>

<template>
  <section class="kb-home-entries">
    <h2>从三个入口开始</h2>
    <p>理论、人生阶段和现实问题是三套可互相引用的分类体系，不互相替代。</p>
    <div class="kb-entry-grid">
      <a
        v-for="entry in entries"
        :key="entry.id"
        class="kb-module-card"
        :href="withBase(entry.link)"
      >
        <span class="kb-module-card__id">{{ entry.title }}</span>
        <span class="kb-module-card__summary">{{ entry.summary }}</span>
      </a>
    </div>
  </section>
</template>
