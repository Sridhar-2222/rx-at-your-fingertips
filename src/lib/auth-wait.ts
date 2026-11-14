/** Bound UI sign-in waits without signing out or changing stored credentials. */
export const AUTH_WAIT_MS = 10_000;
export function authWait<T>(work: PromiseLike<T>, ms = AUTH_WAIT_MS): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      const error = new Error("signin_check_timeout");
      error.name = "AuthRetryableFetchError";
      reject(error);
    }, ms);
    Promise.resolve(work).then(
      (value) => { clearTimeout(timer); resolve(value); },
      (error: unknown) => { clearTimeout(timer); reject(error); },
    );
  });
}
