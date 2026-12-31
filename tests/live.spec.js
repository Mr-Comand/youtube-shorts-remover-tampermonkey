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

        const visibleShorts = () => page.locator('ytm-shorts-lockup-view-model').evaluateAll(els => els.filter(e => e.getClientRects().length > 0).length);
        await expect.poll(visibleShorts).toBe(0);
        await expect(page.locator('ytm-pivot-bar-item-renderer:has(.pivot-shorts)')).toBeHidden();

        // Infinite scroll must keep loading results after Shorts are hidden.
        const videos = page.locator('ytm-video-with-context-renderer');
        const before = await videos.count();
        for (let i = 0; i < 4; i++) {
            await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
            await page.waitForTimeout(2000);
        }
        expect(await videos.count()).toBeGreaterThan(before);
        expect(await visibleShorts()).toBe(0);
        await expect(page.locator('ytm-video-with-context-renderer').first()).toBeAttached();
        expect(errors.filter(e => e.includes('ShortsRemover') || e.includes('observe'))).toEqual([]);
    });
});
