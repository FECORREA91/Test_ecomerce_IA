import { test as base } from '@playwright/test';
import { LumaSiteClient } from '@api/LumaSiteClient';

interface ApiFixtures {
  lumaSite: LumaSiteClient;
}

export const test = base.extend<ApiFixtures>({
  lumaSite: async ({ request }, use) => {
    await use(new LumaSiteClient(request));
  },
});

export { expect } from '@playwright/test';
