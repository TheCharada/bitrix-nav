import { browser } from 'wxt/browser';

// WXT generates a union of valid locale keys in the final overload.
type MessageName = Parameters<typeof browser.i18n.getMessage>[0];
type Substitutions = string | string[];

export function t(messageName: MessageName, substitutions?: Substitutions) {
  return browser.i18n.getMessage(messageName, substitutions) || messageName;
}
