import type { BitrixRecentItem } from '../../types/bitrix';
import { clickChatElement, getSidebarChatElements } from './sidebar-dom';

export function openBitrixChatByItem(item: BitrixRecentItem) {
  // A numeric user ID and a chat-prefixed ID are distinct entities.
  const element = getSidebarChatElements().find(
    candidate => candidate.getAttribute('data-id') === String(item.id),
  );
  return element ? clickChatElement(element) : false;
}
