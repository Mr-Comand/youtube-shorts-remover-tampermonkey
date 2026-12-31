// @ts-check
const { test, expect } = require('@playwright/test');
const { SCRIPTS, MOBILE, serveFixtures, injectUserscript, collectPageErrors } = require('./helpers');

const { origin } = MOBILE;
const { defaultBrowserType, ...device } = MOBILE.device;

const bottomNav = `
    <ytm-pivot-bar-renderer>
        <ytm-pivot-bar-item-renderer id="nav-home"><div role="tab" class="pivot-bar-item-tab pivot-w2w"></div></ytm-pivot-bar-item-renderer>
        <ytm-pivot-bar-item-renderer id="nav-shorts"><div role="tab" class="pivot-bar-item-tab pivot-shorts"></div></ytm-pivot-bar-item-renderer>
        <ytm-pivot-bar-item-renderer id="nav-you"><div role="tab" class="pivot-bar-item-tab pivot-you"></div></ytm-pivot-bar-item-renderer>
    </ytm-pivot-bar-renderer>`;

const regularVideo = `
    <ytm-rich-item-renderer id="regular-video">
        <ytm-video-with-context-renderer><a href="/watch?v=regular">Regular video</a></ytm-video-with-context-renderer>
    </ytm-rich-item-renderer>`;

const shortsShelf = (id) => `
    <ytm-rich-section-renderer id="${id}">
        <ytm-reel-shelf-renderer>
            <ytm-shorts-lockup-view-model><a href="/shorts/abc123">A short</a></ytm-shorts-lockup-view-model>
        </ytm-reel-shelf-renderer>
    </ytm-rich-section-renderer>`;

const pages = {
    '/': `<ytm-app><ytm-rich-grid-renderer>${regularVideo}${shortsShelf('home-shorts')}</ytm-rich-grid-renderer>${bottomNav}</ytm-app>`,
    '/results': `<ytm-app><ytm-section-list-renderer>
        <ytm-item-section-renderer>
            <ytm-video-with-context-renderer id="search-regular"><a href="/watch?v=regular">Regular result</a></ytm-video-with-context-renderer>
            <ytm-video-with-context-renderer id="search-short"><a href="/shorts/def456">Short result</a></ytm-video-with-context-renderer>
            <grid-shelf-view-model id="search-shorts-grid">
                <ytm-shorts-lockup-view-model><a href="/shorts/ghi789">Grid short</a></ytm-shorts-lockup-view-model>
            </grid-shelf-view-model>
        </ytm-item-section-renderer>
    </ytm-section-list-renderer>${bottomNav}</ytm-app>`,
    '/watch': `<ytm-app>
        <ytm-compact-video-renderer id="related-regular"><a href="/watch?v=next">Related</a></ytm-compact-video-renderer>
        <ytm-reel-shelf-renderer id="related-shorts"><ytm-shorts-lockup-view-model><a href="/shorts/jkl">Short</a></ytm-shorts-lockup-view-model></ytm-reel-shelf-renderer>
    ${bottomNav}</ytm-app>`,
    '/@SomeChannel': `<ytm-app>
        <yt-tab-group-shape>
            <yt-tab-shape id="tab-videos" tab-title="Videos">Videos</yt-tab-shape>
            <yt-tab-shape id="tab-shorts" tab-title="Shorts">Shorts</yt-tab-shape>
        </yt-tab-group-shape>
        ${shortsShelf('channel-shorts')}
    ${bottomNav}</ytm-app>`,
    '/@SomeChannel/shorts': `<ytm-app><div>channel shorts</div>${bottomNav}</ytm-app>`,
    '/shorts/abc123': `<ytm-app><div id="shorts-player">short</div>${bottomNav}</ytm-app>`,
};

for (const script of SCRIPTS) {
    test.describe(`m.youtube.com – ${script}`, () => {
        test.use(device);

        let errors;
        test.beforeEach(async ({ context, page }) => {
            await serveFixtures(context, pages);
            errors = collectPageErrors(page);
        });

        test.afterEach(() => {
            expect(errors, 'userscript should not throw on the mobile site').toEqual([]);
        });

        test('removes Shorts shelf and bottom-nav Shorts tab from the start page', async ({ page }) => {
            await page.goto(origin + '/');
            await injectUserscript(page, script);

            await expect(page.locator('#home-shorts')).toBeHidden();
            await expect(page.locator('#nav-shorts')).toBeHidden();
            await expect(page.locator('#regular-video')).toBeVisible();
            await expect(page.locator('#nav-home')).toHaveCount(1);
        });

        test('hides Shorts instead of removing them so the feed keeps loading more videos', async ({ page }) => {
            await page.goto(origin + '/');
            await injectUserscript(page, script);

            await expect(page.locator('#home-shorts')).toBeHidden();
            await expect(page.locator('#home-shorts')).toHaveCount(1);
        });

        test('removes Shorts from search results', async ({ page }) => {
            await page.goto(origin + '/results?search_query=test');
            await injectUserscript(page, script);

            await expect(page.locator('#search-short')).toBeHidden();
            await expect(page.locator('#search-shorts-grid')).toBeHidden();
            await expect(page.locator('#search-shorts-grid ytm-shorts-lockup-view-model')).toBeHidden();
            await expect(page.locator('#search-regular')).toBeVisible();
        });

        test('removes Shorts shelf from the watch page', async ({ page }) => {
            await page.goto(origin + '/watch?v=abc');
            await injectUserscript(page, script);

            await expect(page.locator('#related-shorts')).toBeHidden();
            await expect(page.locator('#related-regular')).toBeVisible();
        });

        test('hides the channel Shorts tab and shelf', async ({ page }) => {
            await page.goto(origin + '/@SomeChannel');
            await injectUserscript(page, script);

            await expect(page.locator('#tab-shorts')).toBeHidden();
            await expect(page.locator('#channel-shorts')).toBeHidden();
            await expect(page.locator('#tab-videos')).toBeVisible();
        });

        test('redirects the channel Shorts tab to the channel page', async ({ page }) => {
            await page.goto(origin + '/@SomeChannel/shorts');
            await injectUserscript(page, script);

            await page.waitForURL(origin + '/@SomeChannel');
        });

        test('redirects a Shorts page to the mobile start page', async ({ page }) => {
            await page.goto(origin + '/shorts/abc123');
            await injectUserscript(page, script);

            await page.waitForURL(origin + '/');
        });

        test('removes Shorts that load after the page (infinite scroll / SPA navigation)', async ({ page }) => {
            await page.goto(origin + '/');
            await injectUserscript(page, script);
            await expect(page.locator('#home-shorts')).toBeHidden();

            await page.evaluate((html) => {
                document.querySelector('ytm-rich-grid-renderer').insertAdjacentHTML('beforeend', html);
            }, shortsShelf('late-shorts'));

            await expect(page.locator('#late-shorts')).toBeHidden();
            await expect(page.locator('#regular-video')).toBeVisible();
        });
    });
}
