'use client';

import { useEffect, useRef, useState, type MutableRefObject } from 'react';

import {
  loadIdentity,
  notifyAuthChanged,
  requestOneTapChallenge,
  verifyOneTapCredential,
  type GoogleIdentity,
} from './one-tap-client';

export { disableGoogleAutoSelect } from './one-tap-client';

interface Props {
  busy: boolean;
  clientId: string;
  prompted: MutableRefObject<boolean>;
  retry: string;
  showButton: boolean;
  showPrompt: boolean;
  onSignedIn?: () => void;
}

export default function GoogleOneTap(props: Props) {
  const { busy, clientId, onSignedIn, prompted, retry, showButton, showPrompt } = props;
  const current = useRef({ busy, onSignedIn });
  current.current = { busy, onSignedIn };
  const button = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (failed || (prompted.current && !showButton)) return undefined;
    const controller = new AbortController();
    const { signal } = controller;
    const container = button.current;
    let active: GoogleIdentity | undefined;
    let submitted = false;

    async function mount() {
      const id = await loadIdentity();
      if (signal.aborted) return;
      const { nonce } = await requestOneTapChallenge(signal);
      if (signal.aborted) return;
      active = id;
      id.initialize({
        auto_select: false,
        callback: ({ credential }) => {
          if (signal.aborted || submitted || current.current.busy || !credential) return;
          submitted = true;
          // A failed exchange consumes the challenge, so the next attempt needs a fresh nonce.
          verifyOneTapCredential({ credential, nonce }).then((success) => {
            if (success) {
              notifyAuthChanged();
              current.current.onSignedIn?.();
            } else if (!signal.aborted) {
              setFailed(true);
            }
          });
        },
        client_id: clientId,
        nonce,
      });
      if (showButton && container) {
        id.renderButton(container, {
          locale: 'en',
          shape: 'pill',
          text: 'continue_with',
          theme: 'filled_black',
          type: 'standard',
        });
      }
      if (showPrompt && !prompted.current && !current.current.busy) {
        prompted.current = true;
        id.prompt();
      }
    }

    mount().catch(() => {
      if (!signal.aborted) setFailed(true);
    });
    return () => {
      controller.abort();
      active?.cancel();
      container?.replaceChildren();
    };
  }, [clientId, prompted, showButton, showPrompt, failed]);

  if (!showButton) return null;
  if (failed) {
    return (
      <button
        className='h-11 rounded-xl border border-white/15 bg-white/5 px-4 text-sm font-medium text-white transition hover:bg-white/10'
        disabled={busy}
        onClick={() => setFailed(false)}
        type='button'
      >
        {retry}
      </button>
    );
  }
  return <div ref={button} inert={busy || undefined} />;
}
