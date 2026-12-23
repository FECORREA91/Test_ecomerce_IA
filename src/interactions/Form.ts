import { Interaction } from '../screenplay/Activity';
import type { Activity } from '../screenplay/Activity';
import type { Target } from '../ui/Target';

export const Check = {
  the: (target: Target): Activity =>
    Interaction.where(`checks ${target.toString()}`, async (actor) => {
      await target.locateFor(actor).check();
    }),
};

export const Uncheck = {
  the: (target: Target): Activity =>
    Interaction.where(`unchecks ${target.toString()}`, async (actor) => {
      await target.locateFor(actor).uncheck();
    }),
};

export const Select = {
  /** Picks an option of a `<select>` by its visible label. */
  option: (label: string) => ({
    from: (target: Target): Activity =>
      Interaction.where(`selects "${label}" in ${target.toString()}`, async (actor) => {
        await target.locateFor(actor).selectOption({ label });
      }),
  }),
};
