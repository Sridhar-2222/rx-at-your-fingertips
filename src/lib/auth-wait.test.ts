import { expect, test } from "bun:test";
import { authWait } from "./auth-wait";

test("an unanswered sign-in check becomes retryable instead of waiting forever", async () => {
  await expect(authWait(new Promise<never>(() => {}), 5)).rejects.toMatchObject({ name: "AuthRetryableFetchError", message: "signin_check_timeout" });
});
test("successful and rejected sign-in responses are preserved", async () => {
  expect(await authWait(Promise.resolve("signed-in"), 50)).toBe("signed-in");
  const rejected = new Error("invalid session");
  await expect(authWait(Promise.reject(rejected), 50)).rejects.toBe(rejected);
});
test("a late answer cannot change a timed-out check or cause an unhandled rejection", async () => {
  let lateReject!: (reason: Error) => void;
  const slow = new Promise<never>((_, reject) => { lateReject = reject; });
  await expect(authWait(slow, 5)).rejects.toMatchObject({ name: "AuthRetryableFetchError" });
  lateReject(new Error("late network failure"));
  await Promise.resolve();
});
