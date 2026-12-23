import { Click } from '../interactions/Click';
import { Enter } from '../interactions/Enter';
import { Task } from '../screenplay/Activity';
import type { Activity } from '../screenplay/Activity';
import { HomeUI } from '../ui/HomeUI';

export const SubscribeToNewsletter = {
  /** Fills the footer form and submits it. An invalid email is stopped by the browser (no alert, no message). */
  withEmail: (email: string): Activity =>
    Task.where(
      `subscribes "${email}" to the newsletter`,
      Enter.theValue(email).into(HomeUI.newsletterEmailInput),
      Click.on(HomeUI.newsletterSubscribeButton),
    ),
};
