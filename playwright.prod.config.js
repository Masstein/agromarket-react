import { defineConfig } from '@playwright/test';
import base from './playwright.config.js';

export default defineConfig({
  ...base,
  use: {
    ...base.use,
    baseURL: process.env.E2E_BASE_URL || 'https://agromarket-react-eta.vercel.app',
  },
});