import { clickChatElement, getSidebarChatElements, isSelected } from './sidebar-dom';

function navigate(offset: number) {
  const elements = getSidebarChatElements();
  if (!elements.length) return false;
  const current = elements.findIndex(isSelected);
  const target = current < 0 ? 0 :
    Math.max(0, Math.min(current + offset, elements.length - 1));
  return clickChatElement(elements[target]);
}

export function goToNextChat() {
  return navigate(1);
}

export function goToPreviousChat() {
  return navigate(-1);
}
