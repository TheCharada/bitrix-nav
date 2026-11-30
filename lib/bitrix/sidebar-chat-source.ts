import { saveChatCache } from './chat-cache';
import { extractSidebarChatItems, findSidebarRoot } from './sidebar-dom';
import { setRecentItemsFromDom } from '../state/chat-store';

export function startSidebarChatSource() {
  let disposed = false;
  let timeoutId: number | undefined;
  let lastFingerprint: string | undefined;

  const run = () => {
    if (disposed) return;
    const root = findSidebarRoot();
    // Before the first authoritative snapshot, cached entries may be displayed.
    // After that, an absent sidebar must not leave stale live entries visible.
    if (!root && lastFingerprint === undefined) return;
    const items = root ? extractSidebarChatItems(root) : [];
    const fingerprint = JSON.stringify(items);
    if (fingerprint === lastFingerprint) return;
    lastFingerprint = fingerprint;
    setRecentItemsFromDom(items);
    if (root) void saveChatCache(items).catch(() => {});
  };

  // Coalesce changes without resetting the timer: continuous mutations
  // cannot indefinitely postpone refreshing the list.
  const schedule = () => {
    if (disposed || timeoutId !== undefined) return;
    timeoutId = window.setTimeout(() => {
      timeoutId = undefined;
      run();
    }, 120);
  };

  run();
  const observer = new MutationObserver(schedule);
  if (document.body) {
    observer.observe(document.body, {
      childList: true, subtree: true, characterData: true, attributes: true,
      attributeFilter: ['class', 'style', 'hidden', 'aria-hidden', 'aria-label',
        'aria-current', 'data-id', 'data-testid', 'title', 'src', 'href', 'xlink:href'],
    });
  }

  const onVisibility = () => {
    if (document.visibilityState === 'visible') schedule();
  };
  window.addEventListener('focus', schedule);
  window.addEventListener('resize', schedule);
  document.addEventListener('visibilitychange', onVisibility);

  return () => {
    disposed = true;
    if (timeoutId !== undefined) window.clearTimeout(timeoutId);
    observer.disconnect();
    window.removeEventListener('focus', schedule);
    window.removeEventListener('resize', schedule);
    document.removeEventListener('visibilitychange', onVisibility);
  };
}
