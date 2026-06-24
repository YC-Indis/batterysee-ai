import { createApp } from 'vue';
import './styles/variables.scss';
import './styles/global.scss';
import App from './App.vue';
import { initLocale } from './i18n';

initLocale();
createApp(App).mount('#app');
