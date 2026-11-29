export interface UpdateInfo { version: string; url: string; notes: string }
const repository = 'rizetngan/gpt-ui-exporter';
const versionPattern = /^v?(\d+)\.(\d+)\.(\d+)$/;
export function newer(candidate: string, installed: string): boolean {
  const a = candidate.match(versionPattern), b = installed.match(versionPattern);
  if (!a || !b) return false;
  for (let i = 1; i <= 3; i++) { const diff = Number(a[i]) - Number(b[i]); if (diff) return diff > 0; }
  return false;
}
export async function checkUpdate(): Promise<UpdateInfo | null> {
  const response = await fetch('https://api.github.com/repos/' + repository + '/releases/latest', {signal: AbortSignal.timeout(10000)});
  if (!response.ok) throw new Error('Release check failed');
  const release = await response.json();
  const version = String(release.tag_name ?? '');
  if (release.draft || release.prerelease || !newer(version, chrome.runtime.getManifest().version)) return null;
  if (!Array.isArray(release.assets) || !release.assets.some((a: {name: string}) => a.name === 'gpt-ui-exporter-' + version.replace(/^v/, '') + '-chrome.zip' || a.name === 'gpt-ui-exporter-' + version + '-chrome.zip') || !release.assets.some((a: {name: string}) => a.name === 'SHA256SUMS.txt')) return null;
  return {version, url: 'https://github.com/' + repository + '/releases/tag/' + version, notes: String(release.body ?? '').slice(0, 1200)};
}
