<script setup lang="ts">
  definePageMeta({ alias: '/dashboard' })

  const { data: progress } = await useFetch('/api/userlessons', { key: 'course-progress' })
  const badges = computed(() => {
    const chapters = progress.value?.chapters ?? []
    const earned = new Set(chapters.filter((chapter) => chapter.badgeEarned).map((chapter) => chapter.slug))
    const introduction = chapters.find((chapter) => chapter.slug === 'introduction')
    const chapterBadges = Array.from({ length: 15 }, (_, index) => {
      const number = index + 1
      const slug = `chapter-${number}`
      return { title: `Chapter ${number}`, slug, earned: earned.has(slug) }
    })
    return [
      { title: 'Introduction', slug: 'introduction', earned: introduction?.completed ?? false },
      ...chapterBadges,
    ]
  })
</script>

<template>
  <main class="mx-auto my-2 w-full max-w-lg p-4 sm:max-w-xl md:max-w-2xl lg:max-w-3xl">
    <div aria-label="Badges Dashboard">
      <h2 class="mb-2 px-2 text-lg font-bold text-gray-900">Badge Dashboard</h2>
      <div
        class="grid grid-cols-4 justify-items-center gap-3 rounded-xl border border-[#e5e7eb] bg-white p-4 shadow-lg shadow-black/10 sm:gap-4 sm:p-5"
      >
        <NuxtLink
          v-for="badge in badges"
          :key="badge.slug"
          :to="`/chapters/${badge.slug}`"
          :aria-label="`${badge.title} coffee mug badge, ${badge.earned ? 'earned' : 'locked'}`"
          :title="badge.title"
          class="relative block aspect-square w-full max-w-18 overflow-hidden rounded-full border focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
          :class="badge.earned
            ? 'border-brand-500 bg-brand-500/10'
            : 'border-gray-200 bg-gray-100'"
        >
          <img
            src="/pink_heart_mug_updated.png"
            alt=""
            class="absolute inset-0 size-full scale-120 object-cover"
            :class="{ 'opacity-50 grayscale': !badge.earned }"
          />
        </NuxtLink>
      </div>
    </div>

    <TableOfContents class="my-10 shadow-lg shadow-black/10" />
  </main>
</template>
