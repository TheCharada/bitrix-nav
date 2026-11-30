import { isVisible } from './sidebar-dom';

export function focusMessageInput() {
  const selectors = [
    'textarea[data-testid="im-textarea-input"]',
    'textarea.bx-im-textarea__element',
    'textarea[placeholder*="Digite @ ou +"]',
  ];

  for (const selector of selectors) {
    const input = Array.from(document.querySelectorAll<HTMLTextAreaElement>(selector))
      .find(element => !element.matches(':disabled') && !element.readOnly && isVisible(element));
    if (!input) continue;
    input.focus();
    if (document.activeElement !== input) continue;
    try {
      input.setSelectionRange(input.value.length, input.value.length);
    } catch {}
    return true;
  }

  return false;
}
