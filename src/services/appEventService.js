import api from '@/services/api';

export async function trackAppEvent(datos) {
  if (process.env.NODE_ENV !== 'production' ||
      ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname)) return;

  const params = {
    eventType: datos.type ? datos.type : null,
    teamName: datos.teamName ? datos.teamName : null,
    actionType: datos.description ? datos.description : null,
    language: datos.language ? datos.language : null,
    userAgent: datos.userAgent ? datos.userAgent : null,
  };

  try {
    await api.post('app-events', params);
  } catch (error) {
    console.error('Error registrando evento:', error);
  }
}
