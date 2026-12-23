import type { Actor } from './Actor';

/**
 * Information an actor can retrieve from the system (a price, the stored session, the last dialog).
 * Questions read, never change state and never assert: the spec asserts on the answer.
 */
export interface Question<T> {
  answeredBy(actor: Actor): Promise<T>;
  toString(): string;
}

export const Question = {
  about<T>(description: string, answer: (actor: Actor) => Promise<T>): Question<T> {
    return { answeredBy: answer, toString: () => description };
  },
};
