import api from '@/services/api';
import { createAuthStore } from './createAuthStore.mjs';

export const useAuthStore = createAuthStore(api);
