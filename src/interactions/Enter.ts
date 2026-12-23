import { Interaction } from '../screenplay/Activity';
import type { Activity } from '../screenplay/Activity';
import type { Target } from '../ui/Target';

export const Enter = {
  /** Replaces the value of a field. `masked` keeps the value out of the step title (passwords, card data). */
  theValue: (value: string, { masked = false }: { masked?: boolean } = {}) => ({
    into: (target: Target): Activity =>
      Interaction.where(
        `enters ${masked ? 'a masked value' : `"${value}"`} into ${target.toString()}`,
        async (actor) => {
          await target.locateFor(actor).fill(value);
        },
      ),
  }),
};

/** Moves the focus out of a field: some inputs only apply their value on `change` (blur). */
export const Blur = {
  from: (target: Target): Activity =>
    Interaction.where(`leaves ${target.toString()}`, async (actor) => {
      await target.locateFor(actor).blur();
    }),
};
