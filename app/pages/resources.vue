<script setup lang="ts">
  useHead({ title: 'Emergency Resources | Stronger Women' })

  const hotlines = [
    { name: 'National Domestic Violence Hotline', number: '1-800-799-7233', href: 'tel:+18007997233' },
    { name: '988 Suicide & Crisis Lifeline', number: '988', href: 'tel:988?oai_link_source=model_response_hotline' },
    { name: 'National Sexual Assault Hotline', number: '1-800-656-4673', href: 'tel:+18006564673' },
    { name: 'National Human Trafficking Hotline', number: '1-888-373-7888', href: 'tel:+18883737888' },
    {
      name: 'Love Is Respect (Teen Dating Abuse Helpline)',
      number: '1-866-331-9474',
      href: 'tel:+18663319474',
      text: { keyword: 'LOVEIS', number: '22522' },
    },
  ]
</script>

<template>
  <section aria-labelledby="resources-heading">
    <header class="bg-brand-600 py-12 text-white sm:py-16">
      <UContainer class="max-w-5xl">
        <h1 id="resources-heading" class="text-4xl font-bold sm:text-5xl">Emergency Resources</h1>
        <p class="mt-4 max-w-xl text-lg">Find a hotline, locate an emergency shelter, or connect with a local advocate.</p>
      </UContainer>
    </header>

    <UContainer class="max-w-5xl py-8 sm:py-12">
      <div class="rounded-xl border border-brand-200 bg-brand-50 px-5 py-4 sm:px-6">
        <p class="text-lg font-semibold text-brand-900">
          If you are in immediate danger in the U.S.,
          <a href="tel:911" class="whitespace-nowrap underline underline-offset-4">call 911</a>.
        </p>
      </div>

      <h2 class="mt-8 text-2xl font-bold text-gray-900">U.S. support hotlines</h2>
      <ul class="mt-4 grid gap-4 sm:grid-cols-2">
        <li
          v-for="hotline in hotlines"
          :key="hotline.name"
          class="flex items-start gap-4 rounded-xl border border-gray-200 bg-white p-5 shadow-sm last:sm:col-span-2"
        >
          <span class="grid size-10 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-600">
            <UIcon name="i-lucide-phone" class="size-5" aria-hidden="true" />
          </span>
          <div>
            <h3 class="font-semibold text-gray-900">{{ hotline.name }}</h3>
            <p class="mt-1 text-brand-700">
              Call <a :href="hotline.href" class="font-semibold underline underline-offset-4">{{ hotline.number }}</a>
            </p>
            <p v-if="hotline.text" class="mt-1 text-brand-700">
              <a :href="`sms:${hotline.text.number}`" class="underline underline-offset-4">
                Text {{ hotline.text.keyword }} to {{ hotline.text.number }}
              </a>
            </p>
          </div>
        </li>
      </ul>
    </UContainer>

    <section id="shelter" aria-labelledby="shelter-heading" class="scroll-mt-24 bg-brand-50 py-12 sm:py-16">
      <UContainer class="grid max-w-5xl gap-6 md:grid-cols-[2fr_3fr] md:items-center md:gap-12">
        <div>
          <h2 id="shelter-heading" class="text-3xl font-bold text-brand-900 sm:text-4xl">Need a safe place?</h2>
          <p class="mt-3 text-gray-700">
            Find emergency shelter and domestic violence services near you. Local programs can also help with
            safety planning, counseling, and legal advocacy.
          </p>
        </div>

        <div class="rounded-3xl border border-brand-100 bg-white p-6 shadow-sm sm:p-8">
          <h3 class="text-lg font-semibold text-gray-900">Find a shelter in your area</h3>
          <p class="mt-2 text-gray-700">Search the National Domestic Violence Hotline’s directory and select Shelter to narrow your results.</p>
          <a
            href="https://www.thehotline.org/get-help/directory-of-local-providers/"
            class="mt-4 inline-flex items-center gap-2 rounded-full bg-brand-700 px-5 py-2.5 font-semibold text-white hover:bg-brand-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700"
          >
            Find a shelter
            <UIcon name="i-lucide-arrow-up-right" class="size-4" aria-hidden="true" />
          </a>
          <div class="mt-6 border-t border-brand-100 pt-5">
            <h3 class="font-semibold text-gray-900">Connect with your state or territorial coalition</h3>
            <p class="mt-2 text-gray-700">
              The National Network to End Domestic Violence lists coalitions that can help you find local programs and support.
            </p>
            <a
              href="https://nnedv.org/content/state-u-s-territory-coalitions/"
              class="mt-3 inline-block font-semibold text-brand-700 underline underline-offset-4"
            >
              Browse the NNEDV coalition directory
            </a>
          </div>
        </div>
      </UContainer>
    </section>
  </section>
</template>
