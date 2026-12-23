import { Click } from '../interactions/Click';
import { Enter } from '../interactions/Enter';
import { Task } from '../screenplay/Activity';
import type { Activity } from '../screenplay/Activity';
import { AccountUI } from '../ui/AccountUI';
import type { AccountSection } from '../ui/AccountUI';

export interface ProfileUpdate {
  readonly firstName?: string;
  readonly lastName?: string;
  readonly email?: string;
}

export const OpenAccountSection = {
  named: (section: AccountSection): Activity =>
    Task.where(`opens "${section}" in My Account`, Click.on(AccountUI.sectionLink(section))),
};

export const UpdateProfile = {
  /** Saves the profile form; the alert says "Profile updated successfully!" (`LastDialog.message()`). */
  with: (update: ProfileUpdate): Activity => {
    const steps: Activity[] = [OpenAccountSection.named('Account Information')];
    if (update.firstName !== undefined)
      steps.push(Enter.theValue(update.firstName).into(AccountUI.firstNameInput));
    if (update.lastName !== undefined)
      steps.push(Enter.theValue(update.lastName).into(AccountUI.lastNameInput));
    if (update.email !== undefined) steps.push(Enter.theValue(update.email).into(AccountUI.emailInput));
    steps.push(Click.on(AccountUI.saveChangesButton).acceptingTheDialog());
    return Task.where('updates the profile', ...steps);
  },
};
