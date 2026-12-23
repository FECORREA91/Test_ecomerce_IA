import { defineConfig } from 'allure';

export default defineConfig({
  name: 'QA Automation - Playwright POM',
  output: './allure-report',
  historyPath: './allure-history/history.jsonl',
  plugins: {
    awesome: {
      options: {
        reportName: 'QA Automation - Playwright POM',
        reportLanguage: 'en',
        groupBy: ['parentSuite', 'suite', 'subSuite'],
      },
    },
  },
});
