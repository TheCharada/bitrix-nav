import { useEffect, useState } from 'react';
import { ActionBar } from '../../components/action-bar/ActionBar';
import { focusMessageInput } from '../../lib/bitrix/focus-input';
import { goToNextChat, goToPreviousChat } from '../../lib/bitrix/chat-navigation';
import { openBitrixChatByItem } from '../../lib/bitrix/open-chat';
import { registerGlobalHotkeys } from '../../lib/hotkeys/register-hotkeys';
import { subscribeRecentItems } from '../../lib/state/chat-store';
import { t } from '../../lib/i18n';
import type { BitrixRecentItem } from '../../types/bitrix';

export default function App() {
  const [open, setOpen] = useState(false);
  const [selectionError, setSelectionError] = useState('');
  const [items, setItems] = useState<BitrixRecentItem[]>([]);



  useEffect(() => {
    return subscribeRecentItems((nextItems) => {

      setItems(nextItems);
    });
  }, []);

  useEffect(() => {

    return registerGlobalHotkeys({
      onToggle: () => {
        setSelectionError('');
        setOpen((value) => !value);
      },
      onClose: () => {
        setOpen(false);
      },
      onNextChat: () => {
        goToNextChat();
      },
      onPreviousChat: () => {
        goToPreviousChat();
      },
      onFocusInput: () => {
        focusMessageInput();
      },
    });
  }, []);

  return (
    <ActionBar
      open={open}
      items={items}
      onClose={() => setOpen(false)}
      selectionError={selectionError}
      onSelectItem={(item) => {


        if (openBitrixChatByItem(item)) {
          setSelectionError('');
          setOpen(false);
        } else {
          setSelectionError(t('actionBarUnavailable'));
        }
      }}
    />
  );
}