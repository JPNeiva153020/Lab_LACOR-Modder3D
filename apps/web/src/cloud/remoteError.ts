export type RemoteErrorKind = 'offline' | 'auth' | 'no_profile' | 'guardian_pending' | 'too_large' | 'full' | 'other';

export class RemoteError extends Error {
  constructor(readonly kind: RemoteErrorKind, message: string = kind) {
    super(message);
  }
}
