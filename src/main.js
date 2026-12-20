// src/main.js
import { createApp } from 'vue';
import api from './services/api';
import { installApiSession } from './services/apiSession.mjs';
import { useAuthStore } from './stores/authStore';
import App from './App.vue';
import router from './router';
import 'bootstrap/dist/css/bootstrap.min.css';
import './assets/styles/variables.css';
import 'bootstrap/dist/js/bootstrap.bundle.min.js';
import { createPinia } from 'pinia';
import { createHead } from '@vueuse/head';
import 'bootstrap-icons/font/bootstrap-icons.css';
import "./firebase.ts";

import i18n from '@/i18n' // 👈 ahora sí

const app = createApp(App);
const pinia = createPinia();
const head = createHead();

app.use(pinia);
installApiSession(api, useAuthStore(pinia), process.env.VUE_APP_API_KEY, () => {
  const route = router.currentRoute.value;
  if (route.meta.requiresAuth) {
    router.replace({ path: '/login', query: { redirect: route.fullPath } });
  }
});
app.use(router);
app.use(i18n);
app.use(head);

//app.component("font-awesome-icon", FontAwesomeIcon);

// Avoid mounting the authenticated layout while the public snapshot loads.
if (router.resolve(router.options.history.location).meta.standalone) {
  router.isReady().then(() => app.mount('#app'));
} else {
  app.mount('#app');
}

//para usar local
//npm run serve


//subir a google
//npm run build
//firebase deploy


//firebaseinit