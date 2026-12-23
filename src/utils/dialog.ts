import type { Dialog, Page } from '@playwright/test';

/** How long to wait for a dialog once the action has finished without raising one. */
const DIALOG_GRACE_MS = 5_000;

interface DialogOptions {
  /** Accept (default) or dismiss the dialog. Only matters for `confirm`. */
  readonly accept?: boolean;
  /** What the action does, used in error messages ("clicking Add to Cart"). */
  readonly description?: string;
}

/**
 * Luma reports almost every outcome (login, registration, add to cart, profile
 * saved) with native `alert()`/`confirm()` dialogs instead of DOM messages.
 *
 * Runs `action`, handles the dialog it raises and returns its text so a spec can
 * assert on it. The dialog blocks the page, so the action only settles after the
 * dialog has been handled; both run concurrently.
 *
 * - The listener is registered before the action starts.
 * - If the action rejects, its own error is thrown (e.g. Playwright's
 *   "intercepts pointer events"), never a dialog timeout. A hung action is
 *   bounded by Playwright's own action timeout.
 * - If the action finishes and no dialog arrives within DIALOG_GRACE_MS, it throws
 *   "Expected a dialog during <description> but none appeared".
 * - Second dialog: only the first one is answered with `accept`. Any further
 *   dialog raised while the action runs is dismissed and, once the action ends,
 *   makes this function throw, so an unexpected extra alert is never silent.
 */
export async function handleDialogDuring(
  page: Page,
  action: () => Promise<void>,
  { accept = true, description = 'the action' }: DialogOptions = {},
): Promise<string> {
  let firstSeen = false;
  const extraMessages: string[] = [];
  let settle!: { resolve: (message: string) => void; reject: (error: unknown) => void };
  const handled = new Promise<string>((resolve, reject) => {
    settle = { resolve, reject };
  });
  // Avoid an unhandled rejection if we stop awaiting `handled` (the action failed first).
  handled.catch(() => undefined);

  const onDialog = async (dialog: Dialog): Promise<void> => {
    try {
      if (firstSeen) {
        extraMessages.push(dialog.message());
        await dialog.dismiss();
        return;
      }
      firstSeen = true;
      const message = dialog.message();
      await (accept ? dialog.accept() : dialog.dismiss());
      settle.resolve(message);
    } catch (error) {
      settle.reject(error);
    }
  };

  page.on('dialog', onDialog);
  try {
    const outcome = Promise.resolve()
      .then(action)
      .then(
        () => undefined,
        (error: unknown) => ({ error }),
      );
    const failure = await outcome;
    if (failure) throw failure.error;

    if (!firstSeen) await waitForFirstDialog(handled, description);
    const message = await handled;
    if (extraMessages.length > 0) {
      throw new Error(
        `Unexpected extra dialog(s) during ${description}: ${extraMessages.map((m) => `"${m}"`).join(', ')}`,
      );
    }
    return message;
  } finally {
    page.off('dialog', onDialog);
  }
}

async function waitForFirstDialog(handled: Promise<string>, description: string): Promise<void> {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new Error(`Expected a dialog during ${description} but none appeared`)),
      DIALOG_GRACE_MS,
    );
  });
  try {
    await Promise.race([handled, timeout]);
  } finally {
    clearTimeout(timer);
  }
}
