/**
 * Something an actor can do with a system: browse the web, manage the browser storage,
 * inspect the analytics data layer. Abilities wrap the low-level clients (Playwright `Page`,
 * storage helpers) so tasks and questions never receive them as arguments.
 *
 * Convention: `static using(...)` builds the ability and `static as(actor)` retrieves it.
 */
export abstract class Ability {}

/** Constructor of an ability, used as the key to retrieve it from an actor. */
export type AbilityType<A extends Ability> = abstract new (...args: never[]) => A;
