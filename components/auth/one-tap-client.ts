export interface OneTapNotification {
  isNotDisplayed(): boolean;
  isSkipped(): boolean;
  isDisplayed(): boolean;
  isDismissed(): boolean;
}

export interface GoogleIdentity {
  initialize(options: {
    callback: (result: { credential?: string }) => void;
    client_id: string;
    auto_select: false;
    locale?: 'en';
    nonce: string;
  }): void;
  prompt(listener?: (notification: OneTapNotification) => void): void;
  cancel(): void;
  disableAutoSelect?(): void;
  renderButton(
    parent: HTMLElement,
    options: { locale: 'en'; shape: 'pill'; text: 'continue_with'; theme: 'filled_black'; type: 'standard' },
  ): void;
}

const identity = () => (window as Window & { google?: { accounts?: { id?: GoogleIdentity } } }).google?.accounts?.id;
let loading: Promise<GoogleIdentity> | undefined;

export function loadIdentity(): Promise<GoogleIdentity> {
  const ready = identity();
  if (ready) return Promise.resolve(ready);
  if (!loading) {
    loading = new Promise<GoogleIdentity>((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client?hl=en';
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

export async function requestOneTapChallenge(signal?: AbortSignal): Promise<{ nonce: string }> {
  const response = await fetch('/api/auth/google/one-tap/start', {
    credentials: 'same-origin',
    method: 'POST',
    signal,
  });
  if (!response.ok) throw new Error('one_tap_start_failed');
  const body = (await response.json()) as { nonce?: string };
  if (!body.nonce) throw new Error('one_tap_nonce_missing');
  return { nonce: body.nonce };
}

export async function verifyOneTapCredential(input: { credential: string; nonce: string }): Promise<boolean> {
  try {
    const response = await fetch('/api/auth/google/one-tap/finish', {
      body: JSON.stringify(input),
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      method: 'POST',
    });
    return response.ok;
  } catch {
    return false;
  }
}

export const AUTH_CHANGED_EVENT = 'getaitools:auth-changed';

export function notifyAuthChanged() {
  try {
    window.localStorage.setItem(AUTH_CHANGED_EVENT, String(Date.now()));
  } catch {
    // Storage is optional; the current page still refreshes.
  }
  window.dispatchEvent(new Event(AUTH_CHANGED_EVENT));
}
