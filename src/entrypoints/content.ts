import { captureConversation } from '../lib/capture/capture';

export default defineContentScript({
  matches: ['https://chatgpt.com/*', 'https://chat.openai.com/*'],
  runAt: 'document_idle',
  main() {
    chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
      if (message?.type !== 'GPT_UI_CAPTURE') return;
      captureConversation(message.includeImages !== false, message.includeInteractive !== false)
        .then((document) => sendResponse({ ok: true, document }))
        .catch((error: unknown) => sendResponse({
          ok: false,
          error: error instanceof Error ? error.message : '采集失败，请刷新 ChatGPT 页面后重试。',
        }));
      return true;
    });
  },
});
