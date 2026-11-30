(async () => {
  const result = document.getElementById('result');
  let count = 0;
  function equal(actual, expected, label) {
    if (JSON.stringify(actual) !== JSON.stringify(expected)) {
      throw Error(label + ': expected ' + JSON.stringify(expected) + ', got ' + JSON.stringify(actual));
    }
    count++;
  }
  try {
    const dom = load('lib/bitrix/sidebar-dom');
    const nav = load('lib/bitrix/chat-navigation');
    const open = load('lib/bitrix/open-chat');
    const focus = load('lib/bitrix/focus-input');
    const store = load('lib/state/chat-store');
    const cache = load('lib/bitrix/chat-cache');
    const source = load('lib/bitrix/sidebar-chat-source');
    let payload;
    Object.defineProperty(globalThis, 'browser', { value: { storage: { local: {
      get: async key => ({ [key]: payload }),
      set: async values => { payload = Object.values(values)[0]; },
    } } } });
    equal(dom.findSidebarRoot().id, 'recent', 'visible selected root');
    const items = dom.extractSidebarChatItems();
    equal(items.map(x => x.id), ['chat42', '42', '43', '44'], 'order, dedupe and notes exclusion');
    equal(items.map(x => x.title), ['Current group', 'Current user', 'Old user', '44'], 'title fallback');
    equal(items.map(x => x.entityType), ['im-chat', 'im-user', 'im-user', 'im-user'], 'entity types');
    equal(items.map(x => x.avatar), ['data:image/png;base64,AA==', 'data:image/png;base64,AQ==', 'data:image/png;base64,Ag==', undefined], 'SVG and legacy avatars');
    const clicked = [];
    document.getElementById('recent').addEventListener('click', e => clicked.push(e.target.closest('[data-id]').dataset.id));
    equal(nav.goToNextChat(), true, 'next');
    equal(clicked.pop(), '42', 'next target');
    document.querySelector('[data-id="chat42"]').removeAttribute('aria-current');
    document.querySelector('[data-id="42"]').classList.add('--selected');
    equal(nav.goToPreviousChat(), true, 'previous legacy selection');
    equal(clicked.pop(), 'chat42', 'previous target');
    equal(open.openBitrixChatByItem(items[0]), true, 'exact open');
    equal(clicked.pop(), 'chat42', 'exact target');
    document.querySelector('[data-id="chat42"]').remove();
    equal(open.openBitrixChatByItem(items[0]), false, 'no numeric ID alias');
    equal(clicked.length, 0, 'no wrong click');
    equal(focus.focusMessageInput(), true, 'focus');
    equal(document.activeElement.id, 'composer', 'visible enabled composer');
    equal(document.activeElement.selectionStart, 5, 'cursor at end');
    store.setRecentItemsFromCache(items);
    equal(store.getRecentItems().length, 4, 'startup cache');
    payload = { items, updatedAt: Date.now() - 600001 };
    equal(await cache.loadChatCache(), [], 'expired cache');
    await cache.saveChatCache(items);
    equal((await cache.loadChatCache()).length, 4, 'fresh cache');
    const stop = source.startSidebarChatSource();
    equal(store.getRecentItems().map(x => x.id), ['42', '43', '44'], 'live replaces cache');
    const user = document.querySelector('[data-id="42"]');
    user.setAttribute('aria-label', 'Updated');
    await new Promise(resolve => setTimeout(resolve, 200));
    equal(store.getRecentItems()[0].title, 'Updated', 'observer title refresh');
    document.getElementById('other').style.display = 'none';
    document.querySelector('#recent [data-testid="im-recent-general-items"]').replaceChildren();
    await new Promise(resolve => setTimeout(resolve, 200));
    equal(store.getRecentItems(), [], 'empty live list clears cache view');
    equal(await cache.loadChatCache(), [], 'empty cache snapshot persisted');
    stop();
    result.textContent = 'PASS: ' + count + ' assertions';
  } catch (error) {
    result.textContent = 'FAIL: ' + error.stack;
  }
})();
