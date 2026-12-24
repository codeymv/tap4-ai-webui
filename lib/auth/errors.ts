export type AuthErrorCode =
  | 'auth_unavailable'
  | 'invalid_request'
  | 'invalid_link'
  | 'rate_limited'
  | 'sign_in_failed'
  | 'forbidden';

export class AuthError extends Error {
  readonly code: AuthErrorCode;

  readonly status: number;

  constructor(code: AuthErrorCode, message: string = code, status = 401) {
    super(message);
    this.name = 'AuthError';
    this.code = code;
    this.status = status;
  }
}
