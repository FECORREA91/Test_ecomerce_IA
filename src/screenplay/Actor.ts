import { test } from '@playwright/test';
import type { Locator } from '@playwright/test';
import type { Ability, AbilityType } from './Ability';
import type { Activity } from './Activity';
import type { Question } from './Question';

/** Anything an actor can point at on screen: a `Target` from `src/ui`. */
export interface Locatable {
  locateFor(actor: Actor): Locator;
  toString(): string;
}

/**
 * The person using the system. An actor has abilities (`whoCan`), performs activities
 * (`attemptsTo`) and answers questions (`asks`). Specs only talk to actors.
 *
 * Every activity runs inside a boxed `test.step` titled "<actor> <activity>", so Playwright and
 * Allure show business steps, nested by task, and a failure points at the spec line that started it.
 */
export class Actor {
  private readonly abilities = new Map<AbilityType<Ability>, Ability>();

  constructor(readonly name: string) {}

  /** Gives the actor its abilities. Each ability type can be given once. */
  whoCan(...abilities: Ability[]): this {
    for (const ability of abilities) {
      const type = ability.constructor as AbilityType<Ability>;
      if (this.abilities.has(type)) {
        throw new Error(`${this.name} already has the ability ${type.name}`);
      }
      this.abilities.set(type, ability);
    }
    return this;
  }

  /** The ability of that type. Throws when the actor was not given it. */
  abilityTo<A extends Ability>(type: AbilityType<A>): A {
    const ability = this.abilities.get(type);
    if (!(ability instanceof type)) {
      throw new Error(`${this.name} cannot ${type.name}: give it that ability in src/fixtures (whoCan)`);
    }
    return ability;
  }

  /** Performs the activities in order, each one as a reported step. */
  async attemptsTo(...activities: Activity[]): Promise<void> {
    for (const activity of activities) {
      await test.step(`${this.name} ${activity.toString()}`, () => activity.performAs(this), { box: true });
    }
  }

  /** Answers a question about the state of the system. Not a step: `expect.poll` may ask many times. */
  asks<T>(question: Question<T>): Promise<T> {
    return question.answeredBy(this);
  }

  /** The Playwright locator of a target, for web-first assertions: `await expect(actor.sees(CartUI.lines)).toHaveCount(2)`. */
  sees(target: Locatable): Locator {
    return target.locateFor(this);
  }

  toString(): string {
    return this.name;
  }
}
