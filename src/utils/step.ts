import { test } from '@playwright/test';

/**
 * Method decorator that wraps a page-object action in `test.step`, so every
 * business action shows up as a named step in the Playwright and Allure reports.
 *
 * Use `{0}`, `{1}`... placeholders to interpolate method arguments.
 *
 * @example
 *   @step('Add "{0}" to cart')
 *   async addToCart(productName: string) { ... }
 */
export function step(title?: string) {
  return function <This extends object, Args extends unknown[], Return>(
    target: (this: This, ...args: Args) => Promise<Return>,
    context: ClassMethodDecoratorContext<This, (this: This, ...args: Args) => Promise<Return>>,
  ) {
    return function (this: This, ...args: Args): Promise<Return> {
      const name = title
        ? title.replace(/\{(\d+)\}/g, (_, i: string) => String(args[Number(i)]))
        : `${this.constructor.name}.${String(context.name)}`;
      return test.step(name, () => target.call(this, ...args), { box: true });
    };
  };
}
