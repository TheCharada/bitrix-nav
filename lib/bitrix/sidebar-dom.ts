import type { BitrixRecentItem } from '../../types/bitrix';

const ROOT = '.bx-im-list-base__scroll-container';
const PINNED = '[data-testid="im-recent-pinned-items"], .bx-im-list-base__pinned_container';
const GENERAL = '[data-testid="im-recent-general-items"], .bx-im-list-base__general_container';
const ITEM = '[data-testid^="im-recent-item-"][data-id], .bx-im-list-recent-item__wrap[data-id]';

function normalizeText(value: string | null | undefined) {
  return (value ?? '').replace(/\s+/g, ' ').trim();
}

export function isVisible(element: Element) {
  const rect = element.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return false;
  // aria-hidden can intentionally mark the visible avatars-only list, so
  // evaluate actual visual visibility instead of treating ARIA as CSS.
  for (let node: Element | null = element; node; node = node.parentElement) {
    const style = getComputedStyle(node);
    if (style.display === 'none' || style.visibility === 'hidden' ||
        style.visibility === 'collapse' || style.opacity === '0' ||
        node.hasAttribute('hidden')) return false;
  }
  return true;
}

export function isSelected(element: Element) {
  return element.getAttribute('aria-current') === 'true' ||
    element.classList.contains('--selected');
}

function getSection(root: Element, selector: string) {
  return Array.from(root.querySelectorAll(selector)).find(
    section => section.closest(ROOT) === root,
  );
}

function getSectionItems(root: Element, selector: string) {
  const section = getSection(root, selector);
  if (!section) return [];
  return Array.from(section.querySelectorAll(ITEM)).filter(
    element => element.closest(ROOT) === root &&
      element.closest(PINNED + ', ' + GENERAL) === section &&
      !element.parentElement?.closest(ITEM) &&
      Boolean(element.getAttribute('data-id')) &&
      isVisible(element) && !isNotesItem(element),
  );
}

function getRootItems(root: Element) {
  const seen = new Set<string>();
  return [...getSectionItems(root, PINNED), ...getSectionItems(root, GENERAL)]
    .filter(element => {
      const id = element.getAttribute('data-id')!;
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    });
}

export function findSidebarRoot() {
  const roots = Array.from(document.querySelectorAll(ROOT))
    .filter(root => isVisible(root) && (getSection(root, PINNED) || getSection(root, GENERAL)));
  // Prefer the focused list, then the list containing the active chat.
  const active = document.activeElement;
  return roots.find(root => active && root.contains(active)) ??
    roots.find(root => getRootItems(root).some(isSelected)) ??
    roots.find(root => getRootItems(root).length > 0) ??
    roots[0] ?? null;
}

function isNotesItem(element: Element) {
  return Boolean(element.querySelector(
    '.bx-im-self-chat-avatar__container, .bx-im-notes-avatar__container',
  ));
}

function getTitleFromItem(element: Element) {
  const accessible = normalizeText(element.getAttribute('aria-label'));
  if (accessible) return accessible;
  const header = element.querySelector('.bx-im-list-recent-item__content_header');
  const content = header?.querySelector('.bx-im-chat-title__content[title]');
  const text = header?.querySelector('.bx-im-chat-title__text');
  return normalizeText(text?.getAttribute('title')) ||
    normalizeText(text?.textContent) ||
    normalizeText(content?.getAttribute('title'));
}

function getAvatarUrl(element: Element) {
  const container = element.querySelector('.bx-im-list-recent-item__avatar_content');
  const img = container?.querySelector(
    'img.bx-im-legacy-avatar__content.--image, img.bx-im-avatar__content.--image',
  );
  const src = img?.getAttribute('src');
  if (src) return src;
  const svgImage = container?.querySelector('.ui-avatar svg image');
  return svgImage?.getAttributeNS('http://www.w3.org/1999/xlink', 'href') ||
    svgImage?.getAttribute('href') || undefined;
}

function inferEntityType(element: Element, id: string): 'im-user' | 'im-chat' {
  if (/^chat\d+$/i.test(id)) return 'im-chat';
  if (/^\d+$/.test(id)) return 'im-user';
  const avatar = element.querySelector(
    '.bx-im-list-recent-item__avatar_content .bx-im-avatar__container, ' +
    '.bx-im-list-recent-item__avatar_content .bx-im-legacy-avatar__container',
  );
  return ['--chat', '--open', '--general', '--special'].some(
    name => avatar?.classList.contains(name),
  ) ? 'im-chat' : 'im-user';
}

export function getSidebarChatElements(root = findSidebarRoot()): Element[] {
  return root ? getRootItems(root) : [];
}

export function extractSidebarChatItems(root = findSidebarRoot()): BitrixRecentItem[] {
  return getSidebarChatElements(root).map(element => {
    const id = element.getAttribute('data-id')!;
    return {
      id,
      title: getTitleFromItem(element) || id,
      entityType: inferEntityType(element, id),
      avatar: getAvatarUrl(element),
      customData: { source: 'dom' },
    };
  });
}

export function clickChatElement(element: Element) {
  if (!element.isConnected || !isVisible(element)) return false;
  const target = element.querySelector('.bx-im-list-recent-item__container') ?? element;
  element.scrollIntoView({ block: 'nearest' });
  target.dispatchEvent(new MouseEvent('click', {
    bubbles: true, cancelable: true, view: window,
  }));
  return true;
}
