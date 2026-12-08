export function isAccountCreationSuccessful(data) {
  return data?.salida?.[0]?.status === 'success' ||
    data?.status === 'success' || data?.success === true || Number(data?.code) === 200 || Number(data?.code) === 201;
}

export function getVerifiedSession(responseData) {
  const result = responseData?.salida?.[0] || responseData;
  const successful = result?.status === 'success' || result?.success === true || Number(result?.code) === 200;
  const data = result?.data;
  const user = data?.user && typeof data.user === 'object' ? data.user : data;
  const token = typeof data?.token === 'string' ? data.token.trim() : '';
  const userId = data?.id ?? user?.id ?? user?.userId ?? user?.user_id;

  if (!successful || !user || !token || userId == null) {
    throw new Error('INVALID_VERIFICATION_RESPONSE');
  }

  return { user, token, userId };
}

export function saveVerifiedSession(session, authStore, storage) {
  storage.setItem('token', session.token);
  authStore.login(session.user, session.token, session.userId);
}

export function verificationError(error) {
  const data = error?.response?.data;
  const code = data?.errorCode || data?.salida?.[0]?.code || data?.code;
  const message = data?.message || data?.error || data?.salida?.[0]?.message;

  if (code === 'VERIFICATION_TOKEN_EXPIRED') {
    return { canResend: true, detail: 'El enlace de verificación ha vencido.' };
  }
  if (code === 'VERIFICATION_TOKEN_INVALID') {
    return { canResend: true, detail: message || 'El enlace de verificación es inválido.' };
  }
  if (error?.response && [400, 404, 410, 422].includes(error.response.status)) {
    return { canResend: true, detail: message || 'El enlace de verificación es inválido o ha vencido.' };
  }
  return {
    canResend: false,
    detail: message || (error?.response
      ? 'No fue posible verificar la cuenta. Inténtalo nuevamente.'
      : 'No fue posible conectarse con el servidor. Revisa tu conexión e inténtalo nuevamente.')
  };
}

export async function resendVerification(api, url, email) {
  const response = await api.post(url, { email: email.trim().toLowerCase() });
  const result = response?.data?.salida?.[0];
  if (result?.status !== 'success') throw new Error('RESEND_FAILED');
  return result.message || 'Si tu cuenta está pendiente de activación, recibirás un nuevo enlace.';
}
