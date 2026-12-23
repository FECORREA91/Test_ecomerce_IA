import { Click } from '../interactions/Click';
import { Enter } from '../interactions/Enter';
import { Task } from '../screenplay/Activity';
import type { Activity } from '../screenplay/Activity';
import { ProductUI } from '../ui/ProductUI';
import type { ProductTab, Size } from '../ui/ProductUI';

export interface PurchaseOptions {
  readonly size: Size;
  readonly color?: string;
  readonly quantity?: number;
}

export const ChooseSize = {
  of: (size: Size): Activity => Task.where(`chooses size ${size}`, Click.on(ProductUI.sizeOption(size))),
};

export const ChooseColor = {
  of: (color: string): Activity =>
    Task.where(`chooses color ${color}`, Click.on(ProductUI.colorOption(color))),
};

export const ChangeProductQuantity = {
  to: (quantity: number): Activity =>
    Task.where(
      `sets the quantity to ${quantity}`,
      Enter.theValue(String(quantity)).into(ProductUI.quantityInput),
    ),
  up: (): Activity => Task.where('increases the quantity', Click.on(ProductUI.increaseQuantityButton)),
  down: (): Activity => Task.where('decreases the quantity', Click.on(ProductUI.decreaseQuantityButton)),
};

export const AddToCart = {
  /**
   * Clicks "Add to Cart" with whatever is selected. The alert says "<name> has been added to your
   * cart!" or "Please select a size": read it with `LastDialog.message()`.
   */
  withTheCurrentSelection: (): Activity =>
    Task.where('adds the product to the cart', Click.on(ProductUI.addToCartButton).acceptingTheDialog()),

  /** Chooses the options and adds the product to the cart. */
  with: (options: PurchaseOptions): Activity => {
    const steps: Activity[] = [ChooseSize.of(options.size)];
    if (options.color) steps.push(ChooseColor.of(options.color));
    if (options.quantity !== undefined) steps.push(ChangeProductQuantity.to(options.quantity));
    steps.push(AddToCart.withTheCurrentSelection());
    const details = [`size ${options.size}`, options.color, options.quantity && `x${options.quantity}`];
    return Task.where(`adds the product to the cart (${details.filter(Boolean).join(', ')})`, ...steps);
  },
};

export const OpenProductTab = {
  named: (tab: ProductTab): Activity => Task.where(`opens the "${tab}" tab`, Click.on(ProductUI.tab(tab))),
};
