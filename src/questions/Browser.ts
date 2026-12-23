import { BrowseTheWeb } from '../abilities/BrowseTheWeb';
import { Question } from '../screenplay/Question';
import type { Target } from '../ui/Target';

export const CurrentPage = {
  url: (): Question<string> =>
    Question.about('the current URL', (actor) => Promise.resolve(BrowseTheWeb.as(actor).page.url())),
};

export const LastDialog = {
  /** Text of the last native dialog answered with `Click.on(...).acceptingTheDialog()` / `dismissingTheDialog()`. */
  message: (): Question<string> =>
    Question.about('the last dialog message', (actor) =>
      Promise.resolve(BrowseTheWeb.as(actor).lastDialogMessage()),
    ),
};

export const FocusedElement = {
  /** Whether the element that has the focus is (one of) `target`. */
  isWithin: (target: Target): Question<boolean> =>
    Question.about(`whether the focus is on ${target.toString()}`, async (actor) => {
      const { page } = BrowseTheWeb.as(actor);
      return (await target.locateFor(actor).and(page.locator(':focus')).count()) > 0;
    }),
};
