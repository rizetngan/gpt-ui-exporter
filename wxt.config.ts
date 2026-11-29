import { readFileSync } from 'node:fs';
import { defineConfig } from 'wxt';

const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };

const icons = {
  16: 'icons/icon-16.png',
  32: 'icons/icon-32.png',
  48: 'icons/icon-48.png',
  128: 'icons/icon-128.png',
};

export default defineConfig({
  srcDir: 'src',
  modules: ['@wxt-dev/module-react'],
  manifest: {
    name: 'GPT UI Exporter',
    description: 'Restore ChatGPT conversations as polished, editable documents.',
    version,
    icons,
    permissions: ['activeTab', 'downloads', 'alarms', 'storage'],
    host_permissions: ['https://api.github.com/*', 'https://chatgpt.com/*', 'https://chat.openai.com/*', 'https://*.oaiusercontent.com/*', 'https://*.oaistatic.com/*'],
    content_security_policy: {
      extension_pages: "script-src 'self'; object-src 'self'; img-src 'self' data: blob: https:;",
    },
    action: {
      default_title: 'GPT UI Exporter',
      default_popup: 'popup.html',
      default_icon: icons,
    },
  },
});