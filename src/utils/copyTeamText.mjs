export async function copyTeamText(text) {
  if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(text);

  const textarea = document.createElement('textarea');

  try {
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';

    document.body.appendChild(textarea);
    textarea.select();

    if (!document.execCommand('copy')) {
      throw new Error('Fallback copy failed');
    }
  } finally {
    textarea.remove();
  }
}
