import { installApiResponse } from './apiResponse.mjs';
import axios from 'axios';
import { API_URL } from '@/config/config';

const api = axios.create({ baseURL: API_URL });

installApiResponse(api);
export default api;

export const googleLoginUrl = () => api.getUri({ url: 'auth/google' });
