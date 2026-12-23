import type { Actor } from './Actor';

/**
 * Something an actor does. Two kinds, same interface:
 * - Interaction: one low-level action on the system (click, fill, navigate). See `src/interactions`.
 * - Task: a business goal made of other activities (add to cart, complete checkout). See `src/tasks`.
 *
 * `toString()` is the step title, in third person and without the actor:
 * "adds Sylvia Capri to the cart" -> "Shopper adds Sylvia Capri to the cart".
 */
export interface Activity {
  performAs(actor: Actor): Promise<void>;
  toString(): string;
}

/** A business task made of other activities; each one becomes a nested step. */
export const Task = {
  where(description: string, ...activities: Activity[]): Activity {
    return {
      performAs: (actor) => actor.attemptsTo(...activities),
      toString: () => description,
    };
  },
};

/** A low-level interaction implemented directly with an ability. */
export const Interaction = {
  where(description: string, perform: (actor: Actor) => Promise<void>): Activity {
    return { performAs: perform, toString: () => description };
  },
};
