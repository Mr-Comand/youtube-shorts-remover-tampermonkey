const fs = require('fs');
const path = require('path');
const { devices } = require('@playwright/test');

const SCRIPTS = ['base.user.js', 'merrged.user.js'];

const DESKTOP = { device: devices['Desktop Chrome'], origin: 'https://www.youtube.com' };
const MOBILE = { device: devices['Pixel 7'], origin: 'https://m.youtube.com' };

// Tampermonkey API stubs needed by the full (merged) version.
const GM_STUBS = `
    window.GM_getValue = (key, def) => def;
    window.GM_setValue = () => {};
`;

function readScript(name) {
    return fs.readFileSync(path.join(__dirname, '..', name), 'utf8');
}

function htmlPage(body) {
    return `<!doctype html><html><head><title>YouTube</title></head><body>${body}</body></html>`;
}

/**
 * Serves fixture HTML for every youtube.com request so the tests run offline.
 * `pages` maps a pathname (e.g. "/", "/results") to body HTML.
 */
async function serveFixtures(context, pages) {
    await context.route(/^https:\/\/(www|m)\.youtube\.com\//, route => {
        const { pathname } = new URL(route.request().url());
        const body = pages[pathname];
        if (body === undefined) {
            return route.fulfill({ status: 404, contentType: 'text/html', body: htmlPage('not found') });
        }
        return route.fulfill({ status: 200, contentType: 'text/html', body: htmlPage(body) });
    });
}

/**
 * Injects the userscript after the document has loaded, like Tampermonkey's default @run-at.
 * Uses page.evaluate (not a <script> tag) so YouTube's Trusted Types CSP does not block it.
 */
async function injectUserscript(page, scriptName) {
    await page.evaluate(GM_STUBS + readScript(scriptName));
}

/** Fails the test if the userscript throws (e.g. because a desktop-only element is missing). */
function collectPageErrors(page) {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    return errors;
}

module.exports = { SCRIPTS, DESKTOP, MOBILE, serveFixtures, injectUserscript, collectPageErrors, readScript };
