<script setup lang="ts">
  useHead({ title: 'Contact | Stronger Women' })
</script>

<template>
  <section aria-labelledby="contact-heading">
    <header class="bg-brand-600 py-12 text-white sm:py-16">
      <UContainer class="max-w-5xl">
        <h1 id="contact-heading" class="text-4xl font-bold sm:text-5xl">Contact Us</h1>
      </UContainer>
    </header>

    <UContainer class="max-w-5xl py-8 sm:py-12">
      <h2 class="mb-4 text-2xl font-bold text-gray-900">Reach Stronger Women</h2>
      <address class="grid gap-4 not-italic md:grid-cols-3">
        <a
          href="tel:+14693078488"
          class="group flex items-start gap-4 rounded-xl border border-gray-200 bg-white p-5 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 md:flex-col"
        >
          <span class="bg-brand-50 text-brand-600 grid size-10 shrink-0 place-items-center rounded-full">
            <UIcon name="i-lucide-phone" class="size-5" aria-hidden="true" />
          </span>
          <span class="min-w-0">
            <span class="block text-sm text-gray-600">Phone</span>
            <span class="text-brand-700 block font-semibold group-hover:underline sm:text-lg">
              (469) 307-8488
            </span>
          </span>
        </a>
        <a
          href="mailto:help@strongerwomen.com"
          class="group flex items-start gap-4 rounded-xl border border-gray-200 bg-white p-5 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 md:flex-col"
        >
          <span class="bg-brand-50 text-brand-600 grid size-10 shrink-0 place-items-center rounded-full">
            <UIcon name="i-lucide-mail" class="size-5" aria-hidden="true" />
          </span>
          <span class="min-w-0">
            <span class="block text-sm text-gray-600">Email</span>
            <span class="text-brand-700 block font-semibold wrap-anywhere group-hover:underline sm:text-lg">
              help@strongerwomen.com
            </span>
          </span>
        </a>
        <div class="flex items-start gap-4 rounded-xl border border-gray-200 bg-white p-5 shadow-sm md:flex-col">
          <span class="bg-brand-50 text-brand-600 grid size-10 shrink-0 place-items-center rounded-full">
            <UIcon name="i-lucide-mailbox" class="size-5" aria-hidden="true" />
          </span>
          <div>
            <p class="text-sm text-gray-600">Mailing address</p>
            <p class="font-semibold text-gray-900 sm:text-lg">
              PO Box 6512<br />
              McKinney, TX 75071
            </p>
          </div>
        </div>
      </address>
    </UContainer>
  </section>
</template>
