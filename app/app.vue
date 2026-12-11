<script setup lang="ts">
  import { authClient } from './utils/auth-client'

  const toast = useToast()
  const isSigningOut = ref(false)
  const { data: session } = await authClient.useSession((url: string, { ref: sessionSignal }: { ref: Ref<boolean> }) =>
    useFetch(url, { watch: [sessionSignal] }),
  )

  interface CurrentUser {
    id: string
    name: string
    email: string
    admin: boolean
    blocked: boolean
  }

  const { data: currentUser } =
    await useAsyncData<CurrentUser | null>( 'current-user',
      async () => {
        if (!session.value?.user) { return null }
        return useRequestFetch()<CurrentUser>('/api/users/currentUser')
      },
      { watch: [session], default: () => null, }
    )

  const isAdmin = computed(() =>
    !!session.value?.user && currentUser.value?.admin === true && currentUser.value?.blocked === false
  )

  async function logout() {
    if (isSigningOut.value) return
    isSigningOut.value = true

    try {
      await authClient.signOut({ fetchOptions: { throw: true } })
      await navigateTo('/auth', { external: true, replace: true })
    } catch {
      toast.add({ title: 'Could not log out', description: 'Please try again.', color: 'error' })
    } finally {
      isSigningOut.value = false
    }
  }
</script>

<template>
  <VitePwaManifest/>
    <UApp>
      <div class="bg-surface flex min-h-screen flex-col text-gray-900">
        <header class="sticky top-0 z-50 border-b border-gray-200 bg-white/75 backdrop-blur-md">
          <UContainer
            class="relative grid h-16 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 px-4 sm:px-6 lg:px-8"
          >
            <HamburgerMenu
              :is-admin="isAdmin"
              :is-signed-in="!!session?.user"
              :is-signing-out="isSigningOut"
              class="-ml-3 lg:hidden"
              @logout="logout"
            />

            <div class="hidden min-w-0 items-center gap-1 justify-self-start lg:flex">
              <nav class="flex min-w-0 items-center gap-1" aria-label="Main navigation">
                <NuxtLink
                  to="/"
                  class="rounded-md px-4 py-2 font-bold whitespace-nowrap text-[#e0004d] hover:bg-gray-100"
                >
                  Dashboard
                </NuxtLink>
                <NuxtLink
                  to="/contact"
                  class="rounded-md px-4 py-2 font-bold whitespace-nowrap text-[#e0004d] hover:bg-gray-100"
                >
                  Contact
                </NuxtLink>
                <NuxtLink
                  to="/resources"
                  class="rounded-md px-4 py-2 font-bold whitespace-nowrap text-[#e0004d] hover:bg-gray-100"
                >
                  Resources
                </NuxtLink>
              </nav>
              <InstallInstructions />
            </div>

            <NuxtLink to="/" class="relative h-16 w-48 justify-self-center overflow-hidden">
              <img
                src="/logo.png"
                alt="Stronger Women"
                class="absolute top-1/2 left-1/2 h-52 w-52 max-w-none -translate-x-1/2 -translate-y-1/2"
              />
            </NuxtLink>

            <nav
              class="flex min-w-0 items-center gap-1 justify-self-end"
              aria-label="Account navigation"
            >
              <NuxtLink
                to="/prayer-request"
                class="hidden rounded-md px-4 py-2 font-bold whitespace-nowrap text-[#e0004d] hover:bg-gray-100 lg:inline-flex"
              >
                Prayer Request
              </NuxtLink>
              
              <NuxtLink
                v-if="isAdmin"
                to="/adminDashboard"
                class="hidden rounded-md px-4 py-2 font-bold whitespace-nowrap text-[#e0004d] hover:bg-gray-100 lg:inline-flex"
              >
                Admin
              </NuxtLink>
              <NuxtLink
                to="/profile"
                class="hidden rounded-md px-4 py-2 font-bold whitespace-nowrap text-[#e0004d] hover:bg-gray-100 lg:inline-flex"
              >
                Profile
              </NuxtLink>
              <button
                v-if="session?.user"
                type="button"
                :disabled="isSigningOut"
                class="hidden rounded-md px-4 py-2 font-bold whitespace-nowrap text-[#e0004d] hover:bg-gray-100 lg:inline-flex"
                @click="logout"
              >
                Logout
              </button>
            </nav>
          </UContainer>
        </header>

      <main class="flex-1">
        <NuxtPage />
      </main>
    </div>
  </UApp>
</template>
