import type { Locator, Page } from '@playwright/test';
import { HeaderComponent } from '../components/HeaderComponent';
import { ProductCardComponent } from '../components/ProductCardComponent';
import { handleDialogDuring } from '../utils/dialog';
import { parsePrice } from '../utils/price';
import { step } from '../utils/step';
import { BasePage } from './BasePage';

export type Size = 'XS' | 'S' | 'M' | 'L' | 'XL';
export type ProductTab = 'Details' | 'Reviews';

export interface PurchaseOptions {
  readonly size: Size;
  readonly color?: string;
  readonly quantity?: number;
}

export class ProductPage extends BasePage {
  protected readonly path = '/product.html';

  readonly header: HeaderComponent;
  readonly name: Locator;
  readonly price: Locator;
  readonly description: Locator;
  readonly sku: Locator;
  readonly category: Locator;
  readonly breadcrumbCategoryLink: Locator;
  /** Size choices exposed as radios; today they are plain divs, so this is empty (known defect). */
  readonly sizeRadios: Locator;
  readonly quantityInput: Locator;
  private readonly increaseQuantityButton: Locator;
  private readonly decreaseQuantityButton: Locator;
  readonly addToCartButton: Locator;
  /** The size the visitor picked (the app marks it with the `selected` class; it has no role or aria state). */
  readonly selectedSize: Locator;
  private readonly detailsTab: Locator;
  private readonly reviewsTab: Locator;
  readonly detailsPanel: Locator;
  readonly reviewsPanel: Locator;
  private readonly relatedProductsHeading: Locator;
  readonly relatedProducts: ProductCardComponent;

  constructor(page: Page) {
    super(page);
    this.header = new HeaderComponent(page);
    this.name = page.getByRole('heading', { level: 1 });
    // CSS (#id): price, description, SKU, category, breadcrumb link (dynamic text) and the tab panels
    // are bare spans/divs with no role or label; the ids are the stable hook.
    this.price = page.locator('#productPrice');
    this.description = page.locator('#productDescription');
    this.sku = page.locator('#productSku');
    this.category = page.locator('#productCategory');
    this.breadcrumbCategoryLink = page.locator('#breadcrumbCategory');
    this.sizeRadios = page.getByRole('radio');
    this.quantityInput = page.getByRole('spinbutton');
    this.increaseQuantityButton = page.getByRole('button', { name: '+', exact: true });
    this.decreaseQuantityButton = page.getByRole('button', { name: '-', exact: true });
    this.addToCartButton = page.getByRole('button', { name: 'Add to Cart' });
    // CSS: size options are plain divs; `.selected` is the only signal of the choice.
    this.selectedSize = page.locator('.size-option.selected');
    this.detailsTab = page.getByRole('button', { name: 'Details' });
    this.reviewsTab = page.getByRole('button', { name: 'Reviews' });
    this.detailsPanel = page.locator('#details');
    this.reviewsPanel = page.locator('#reviews');
    this.relatedProductsHeading = page.getByRole('heading', { name: 'Related Products' });
    this.relatedProducts = new ProductCardComponent(
      page.locator('section', { has: this.relatedProductsHeading }),
    );
  }

  /** Size choices are clickable divs without role (known accessibility defect), so they are found by text inside `.size-options`. */
  sizeOption(size: Size): Locator {
    return this.page.locator('.size-options').getByText(size, { exact: true });
  }

  /** Color swatches are empty divs whose only name is their `title` attribute. */
  colorOption(color: string): Locator {
    return this.page.getByTitle(color, { exact: true });
  }

  @step('Open product "{0}"')
  async gotoProduct(sku: string): Promise<void> {
    await this.goto(`${this.path}?id=${encodeURIComponent(sku)}`);
  }

  async unitPrice(): Promise<number> {
    return parsePrice(await this.price.innerText());
  }

  async quantity(): Promise<number> {
    return Number(await this.quantityInput.inputValue());
  }

  @step('Select size {0}')
  async selectSize(size: Size): Promise<void> {
    await this.sizeOption(size).click();
  }

  /** Resizes the window while keeping the page state (the chosen size, quantity). */
  @step('Resize the window to {0}x{1}')
  async resizeWindow(width: number, height: number): Promise<void> {
    await this.page.setViewportSize({ width, height });
  }

  @step('Select color {0}')
  async selectColor(color: string): Promise<void> {
    await this.colorOption(color).click();
  }

  @step('Set quantity to {0}')
  async setQuantity(quantity: number): Promise<void> {
    await this.quantityInput.fill(String(quantity));
  }

  @step('Increase the quantity')
  async increaseQuantity(): Promise<void> {
    await this.increaseQuantityButton.click();
  }

  @step('Decrease the quantity')
  async decreaseQuantity(): Promise<void> {
    await this.decreaseQuantityButton.click();
  }

  /**
   * Clicks "Add to Cart" and returns the alert text: "<name> has been added to
   * your cart!" or "Please select a size" when no size was chosen.
   */
  @step('Add to cart')
  async addToCart(): Promise<string> {
    return handleDialogDuring(this.page, () => this.addToCartButton.click());
  }

  /** Selects the options and adds the product to the cart. Returns the alert text. */
  @step('Add the product to the cart')
  async addToCartWith(options: PurchaseOptions): Promise<string> {
    await this.selectSize(options.size);
    if (options.color) await this.selectColor(options.color);
    if (options.quantity !== undefined) await this.setQuantity(options.quantity);
    return this.addToCart();
  }

  @step('Open the "{0}" tab')
  async openTab(tab: ProductTab): Promise<void> {
    await (tab === 'Details' ? this.detailsTab : this.reviewsTab).click();
  }

  @step('Open related product "{0}"')
  async openRelatedProduct(name: string): Promise<void> {
    await this.relatedProducts.open(name);
  }
}
