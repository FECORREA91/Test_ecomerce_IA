import { Target } from './Target';

export const OrderConfirmationUI = {
  heading: Target.the('the order confirmation heading').locatedBy((page) =>
    page.getByRole('heading', { name: 'Thank You for Your Order!' }),
  ),
  message: Target.the('the order placed message').locatedBy((page) =>
    page.getByText('Your order has been placed successfully.'),
  ),
  // CSS: bare <strong> / <div> elements filled by script, without role or label; the ids are the stable hook.
  orderNumber: Target.the('the order number').locatedBy((page) => page.locator('#orderNumber')),
  email: Target.the('the order email').locatedBy((page) => page.locator('#orderEmail')),
  items: Target.the('the ordered items').locatedBy((page) => page.locator('#orderItems')),
  viewOrderLink: Target.the('the View Order link').locatedBy((page) =>
    page.getByRole('link', { name: 'View Order' }),
  ),
  continueShoppingLink: Target.the('the Continue Shopping link').locatedBy((page) =>
    page.getByRole('link', { name: 'Continue Shopping' }),
  ),
};
