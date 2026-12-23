import { Target } from './Target';

export type AccountSection = 'Dashboard' | 'My Orders' | 'Account Information' | 'Address Book';

// CSS (#id / class): dashboard values and order cards are bare spans/divs without role, and the
// profile <label>s have no `for`, so getByLabel cannot reach the inputs.
const byId = (description: string, id: string): Target =>
  Target.the(description).locatedBy((page) => page.locator(id));

const orderCards = Target.the('the order cards').locatedBy((page) =>
  page.locator('#ordersContainer .order-card'),
);

/** Card of one order, found by its number ("ORD..."). */
const orderCard = (orderNumber: string): Target =>
  Target.the(`the card of order ${orderNumber}`).locatedBy((page) =>
    orderCards.locate(page).filter({ hasText: orderNumber }),
  );

/**
 * "My Account". It requires a session: an anonymous visit raises the alert
 * "Please log in to access your account" and redirects to the home page.
 */
export const AccountUI = {
  heading: Target.the('the My Account heading').locatedBy((page) =>
    page.getByRole('heading', { name: 'My Account', level: 1 }),
  ),
  // Scoped to the sidebar because the footer also has "Account Dashboard" / "Orders" links.
  sectionLink: (section: AccountSection): Target =>
    Target.the(`the "${section}" link of My Account`).locatedBy((page) =>
      page.getByRole('complementary').getByRole('link', { name: section }),
    ),

  accountName: byId('the account name', '#accountName'),
  dashboardEmail: byId('the dashboard email', '#dashboardEmail'),
  recentOrdersCount: byId('the recent orders count', '#recentOrdersCount'),

  ordersHeading: Target.the('the My Orders heading').locatedBy((page) =>
    page.getByRole('heading', { name: 'My Orders' }),
  ),
  orderCards,
  orderCard,
  orderHeaders: Target.the('the order card headers').locatedBy((page) =>
    orderCards.locate(page).getByText(/^Order #/),
  ),
  orderStatus: (orderNumber: string): Target =>
    Target.the(`the status of order ${orderNumber}`).locatedBy((page) =>
      orderCard(orderNumber)
        .locate(page)
        .getByText(/Status:/),
    ),
  /** Total of the order (the bold amount in the card header). */
  orderTotal: (orderNumber: string): Target =>
    Target.the(`the total of order ${orderNumber}`).locatedBy((page) =>
      orderCard(orderNumber).locate(page).locator('.order-header strong').last(),
    ),
  noOrdersMessage: Target.the('the "no orders" message').locatedBy((page) =>
    page.getByText('You have no orders yet.'),
  ),

  firstNameInput: byId('the profile first name field', '#infoFirstName'),
  lastNameInput: byId('the profile last name field', '#infoLastName'),
  emailInput: byId('the profile email field', '#infoEmail'),
  saveChangesButton: Target.the('the Save Changes button').locatedBy((page) =>
    page.getByRole('button', { name: 'Save Changes' }),
  ),
};
