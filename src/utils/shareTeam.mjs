import { teamsService } from '@/services/modules';

export async function shareTeam() {
  if (this.sharing) return;
  this.sharing = true;
  let tab;
  try {
    tab = window.open('about:blank', '_blank');
    if (tab) tab.opener = null;
    const { data } = await teamsService.share(this.id);
    if (!/^[\w-]{16}$/.test(data?.code)) throw new Error('Invalid share code');
    const target = { name: 'SharedTeam', params: { code: data.code } };
    if (tab && !tab.closed) tab.location.replace(this.$router.resolve(target).href);
    else await this.$router.push(target);
  } catch {
    if (tab && !tab.closed) tab.close();
    this.setCopyFeedback(this.$t('teamSheetSection.shareError'), 'error');
  } finally {
    this.sharing = false;
  }
}
