// @ts-check
// Opt-in smoke test against the real m.youtube.com (network access required):
//   npm run test:live
const { test, expect, devices } = require('@playwright/test');
const { injectUserscript, collectPageErrors } = require('./helpers');

const { defaultBrowserType, ...pixel } = devices['Pixel 7'];

test.describe('live m.youtube.com', () => {
    test.skip(!process.env.LIVE_YOUTUBE, 'set LIVE_YOUTUBE=1 to run against the real site');
    test.use({ ...pixel, locale: 'en-US' });

    test('removes Shorts from real mobile search results', async ({ page }) => {
        const errors = collectPageErrors(page);
        await page.goto('https://m.youtube.com/results?search_query=minecraft', { waitUntil: 'domcontentloaded' });
        await expect(page.locator('ytm-shorts-lockup-view-model').first()).toBeAttached({ timeout: 20000 });

        await injectUserscript(page, 'base.user.js');

        await expect(page.locator('ytm-shorts-lockup-view-model')).toHaveCount(0);
        await expect(page.locator('ytm-pivot-bar-item-renderer:has(.pivot-shorts)')).toHaveCount(0);
        await expect(page.locator('ytm-video-with-context-renderer').first()).toBeAttached();
        expect(errors.filter(e => e.includes('ShortsRemover') || e.includes('observe'))).toEqual([]);
    });
});
