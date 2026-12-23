import { Click } from '../interactions/Click';
import { Blur, Enter } from '../interactions/Enter';
import { Task } from '../screenplay/Activity';
import type { Activity } from '../screenplay/Activity';
import { CartUI } from '../ui/CartUI';

export const ChangeCartQuantity = {
  of: (name: string) => ({
    /** Types the quantity; the app applies it on the input's `change` event (blur). */
    to: (quantity: number): Activity =>
      Task.where(
        `sets the quantity of "${name}" to ${quantity}`,
        Enter.theValue(String(quantity)).into(CartUI.quantityInput(name)),
        Blur.from(CartUI.quantityInput(name)),
      ),
    up: (): Activity =>
      Task.where(`increases the quantity of "${name}"`, Click.on(CartUI.increaseQuantityButton(name))),
    down: (): Activity =>
      Task.where(`decreases the quantity of "${name}"`, Click.on(CartUI.decreaseQuantityButton(name))),
  }),
};

export const RemoveFromCart = {
  /** Clicks the trash button and confirms "Remove this item from your cart?" (read it with `LastDialog.message()`). */
  theProduct: (name: string): Activity =>
    Task.where(`removes "${name}" from the cart`, Click.on(CartUI.removeButton(name)).acceptingTheDialog()),
  /** Clicks the trash button and cancels the confirmation: the line stays. */
  cancellingFor: (name: string): Activity =>
    Task.where(
      `starts to remove "${name}" from the cart and cancels`,
      Click.on(CartUI.removeButton(name)).dismissingTheDialog(),
    ),
};

export const ProceedToCheckout = (): Activity =>
  Task.where('proceeds to checkout', Click.on(CartUI.checkoutButton));
