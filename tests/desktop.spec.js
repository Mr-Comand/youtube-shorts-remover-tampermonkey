// @ts-check
const { test, expect } = require('@playwright/test');
const { SCRIPTS, DESKTOP, serveFixtures, injectUserscript, collectPageErrors } = require('./helpers');

const { origin } = DESKTOP;
const { defaultBrowserType, ...device } = DESKTOP.device;

const sidebar = `
    <ytd-guide-entry-renderer id="guide-home"><a class="yt-simple-endpoint" title="Home" href="/">Home</a></ytd-guide-entry-renderer>
    <ytd-guide-entry-renderer id="guide-shorts"><a class="yt-simple-endpoint" title="Shorts" href="/shorts">Shorts</a></ytd-guide-entry-renderer>`;

const pages = {
    '/': `<ytd-app>${sidebar}<ytd-page-manager id="page-manager"><ytd-browse>
        <ytd-rich-item-renderer id="regular-video"><a href="/watch?v=regular">Regular</a></ytd-rich-item-renderer>
        <ytd-rich-section-renderer id="home-shorts" is-shorts><ytd-reel-item-renderer><a href="/shorts/abc">Short</a></ytd-reel-item-renderer></ytd-rich-section-renderer>
    </ytd-browse></ytd-page-manager></ytd-app>`,
    '/results': `<ytd-app>${sidebar}<ytd-page-manager id="page-manager"><ytd-search>
        <ytd-video-renderer id="search-regular"><a href="/watch?v=regular">Regular</a></ytd-video-renderer>
        <ytd-video-renderer id="search-short"><a href="/shorts/def">Short</a></ytd-video-renderer>
        <ytd-reel-shelf-renderer id="search-shelf"><ytd-reel-item-renderer></ytd-reel-item-renderer></ytd-reel-shelf-renderer>
    </ytd-search></ytd-page-manager></ytd-app>`,
    '/shorts/abc': `<ytd-app><ytd-page-manager id="page-manager"><ytd-shorts>short</ytd-shorts></ytd-page-manager></ytd-app>`,
};

for (const script of SCRIPTS) {
    test.describe(`www.youtube.com – ${script}`, () => {
        test.use(device);

        let errors;
        test.beforeEach(async ({ context, page }) => {
            await serveFixtures(context, pages);
            errors = collectPageErrors(page);
        });

        test.afterEach(() => {
            expect(errors).toEqual([]);
        });

        test('removes Shorts from the start page and sidebar', async ({ page }) => {
            await page.goto(origin + '/');
            await injectUserscript(page, script);

            await expect(page.locator('#home-shorts')).toHaveCount(0);
            await expect(page.locator('#guide-shorts')).toHaveCount(0);
            await expect(page.locator('#regular-video')).toBeVisible();
            await expect(page.locator('#guide-home')).toHaveCount(1);
        });

        test('removes Shorts from search results', async ({ page }) => {
            await page.goto(origin + '/results?search_query=test');
            await injectUserscript(page, script);

            await expect(page.locator('#search-short')).toHaveCount(0);
            await expect(page.locator('#search-shelf')).toHaveCount(0);
            await expect(page.locator('#search-regular')).toBeVisible();
        });

        test('redirects a Shorts page to the desktop start page', async ({ page }) => {
            await page.goto(origin + '/shorts/abc');
            await injectUserscript(page, script);

            await page.waitForURL(origin + '/');
        });
    });
}
