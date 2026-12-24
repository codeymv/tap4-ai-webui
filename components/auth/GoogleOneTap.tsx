'use client';

import { useEffect, useRef, useState, type MutableRefObject } from 'react';

interface GoogleIdentity {
  initialize(options: {
    client_id: string;
    nonce: string;
    auto_select: false;
    callback: (result: { credential?: string }) => void;
  }): void;
  prompt(): void;
  cancel(): void;
  disableAutoSelect?(): void;
  renderButton(
    parent: HTMLElement,
    options: { type: 'standard'; text: 'continue_with'; shape: 'pill'; theme: 'filled_black' },
  ): void;
}

const identity = () => (window as Window & { google?: { accounts?: { id?: GoogleIdentity } } }).google?.accounts?.id;
let loading: Promise<GoogleIdentity> | undefined;

function loadIdentity(): Promise<GoogleIdentity> {
  const ready = identity();
  if (ready) return Promise.resolve(ready);
  if (!loading) {
    loading = new Promise<GoogleIdentity>((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.referrerPolicy = 'strict-origin';
      const failed = () => {
        script.remove();
        loading = undefined;
        reject(new Error('google_unavailable'));
      };
      script.onerror = failed;
      script.onload = () => {
        const id = identity();
        if (id) resolve(id);
        else failed();
      };
      document.head.appendChild(script);
    });
  }
  return loading;
}

export function disableGoogleAutoSelect() {
  try {
    identity()?.disableAutoSelect?.();
  } catch {
    // The local session is already closed.
  }
}

interface Props {
  busy: boolean;
  clientId: string;
  prompted: MutableRefObject<boolean>;
  retry: string;
  showButton: boolean;
  showPrompt: boolean;
  start: (signal: AbortSignal) => Promise<{ nonce: string }>;
  signIn: (input: { credential: string; nonce: string }) => Promise<boolean>;
}

export default function GoogleOneTap(props: Props) {
  const { busy, clientId, prompted, retry, showButton, showPrompt, start, signIn } = props;
  const current = useRef({ busy, signIn, start });
  current.current = { busy, signIn, start };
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
      const { nonce } = await current.current.start(signal);
      if (signal.aborted || !nonce) throw new Error('google_unavailable');
      active = id;
      id.initialize({
        auto_select: false,
        callback: ({ credential }) => {
          if (signal.aborted || submitted || current.current.busy || !credential) return;
          submitted = true;
          // A failed exchange consumes the challenge, so the next attempt needs a fresh nonce.
          current.current.signIn({ credential, nonce }).then((success) => {
            if (!success && !signal.aborted) setFailed(true);
          });
        },
        client_id: clientId,
        nonce,
      });
      if (showButton && container) {
        id.renderButton(container, { shape: 'pill', text: 'continue_with', theme: 'filled_black', type: 'standard' });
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
