<template>
  <main class="container py-5 text-center">
    <section aria-labelledby="google-auth-title">
      <h1 id="google-auth-title" class="h3">{{ $t('login') }}</h1>
      <p v-if="errorKey" role="alert">{{ $t(errorKey) }}</p>
      <p v-else role="status">{{ $t('googleAuth.checking') }}</p>
      <router-link
        v-if="errorKey"
        class="btn btn-success"
        :to="{ name: 'LoginPage', query: { redirect: destination } }"
      >
        {{ $t('googleAuth.retry') }}
      </router-link>
    </section>
  </main>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/authStore';
import { callbackErrorKey, GOOGLE_REDIRECT_KEY, safeLoginRedirect } from '@/services/googleSession.mjs';

const route = useRoute();
const router = useRouter();
const callbackRoute = router.currentRoute.value;
const authStore = useAuthStore();
const destination = safeLoginRedirect(sessionStorage.getItem(GOOGLE_REDIRECT_KEY));
const errorKey = ref(callbackErrorKey(route.query));

onMounted(async () => {
  if (errorKey.value) return;

  try {
    if (!(await authStore.confirmCookieSession())) {
      errorKey.value = 'googleAuth.noSession';
      return;
    }
    sessionStorage.removeItem(GOOGLE_REDIRECT_KEY);
    if (router.currentRoute.value === callbackRoute) await router.replace(destination);
  } catch {
    errorKey.value = 'googleAuth.failed';
  }
});

</script>
