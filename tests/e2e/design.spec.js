import { test, expect } from '@playwright/test';

/* The 2026 restyle: dark hero, marquee, testimonial slider, overlay cards, dark band. */

test('the testimonial slider advances, and the counter follows', async ({ page }) => {
  await page.goto('/');
  const count = page.locator('.slider-nav__count');
  const total = await page.locator('#quotes .quote').count();
  await expect(count).toHaveText(`01 / 0${total}`);
  await page.locator('.slider-nav__btn[aria-label="Next quote"]').click();
  await expect(count).toHaveText(`02 / 0${total}`);
  await expect(page.locator('.slider-nav__dot').nth(1)).toHaveAttribute('aria-current', 'true');
  // Wraps backwards from the first quote to the last.
  await page.locator('.slider-nav__dot').first().click();
  await expect(count).toHaveText(`01 / 0${total}`);
  await page.locator('.slider-nav__btn[aria-label="Previous quote"]').click();
  await expect(count).toHaveText(`0${total} / 0${total}`);
});

test('without script the quotes are a plain scrollable row', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/');
  await expect(page.locator('.slider-nav')).toHaveCount(0);
  const overflow = await page.locator('#quotes').evaluate((el) => getComputedStyle(el).overflowX);
  expect(overflow).toBe('auto');
  await context.close();
});

test('the marquee is hidden from assistive tech and lists real package groups', async ({
  page,
}) => {
  await page.goto('/');
  const marquee = page.locator('.marquee');
  await expect(marquee).toHaveAttribute('aria-hidden', 'true');
  await expect(marquee).toContainText('Weddings');
  await expect(marquee).toContainText('Engagements');
});

test('the marquee stands still for reduced motion', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto('/');
  const name = await page
    .locator('.marquee__track')
    .evaluate((el) => getComputedStyle(el).animationName);
  expect(name).toBe('none');
  await context.close();
});

test('the sharp hero photograph is never stretched past its own pixels', async ({ page }) => {
  await page.goto('/');
  const img = page.locator('.hero__figure img');
  await expect(img).toHaveJSProperty('complete', true);
  const { natural, rendered } = await img.evaluate((el) => ({
    natural: el.naturalWidth,
    rendered: el.getBoundingClientRect().width,
  }));
  // Never drawn larger than the file itself (in CSS pixels); the blurred
  // backdrop is the layer that stretches. High-density screens can still ask
  // for more pixels than the 800 px source has, which only better originals fix.
  expect(natural, `natural ${natural}px, rendered ${rendered}px`).toBeGreaterThanOrEqual(
    rendered * 0.98,
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    page.viewportSize().width,
  );
});

test('the blurred hero backdrop is decorative', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.hero__backdrop img')).toHaveAttribute('alt', '');
});

test('collection titles sit on the photograph', async ({ page }) => {
  await page.goto('/portfolio/');
  const card = page.locator('.card').first();
  const media = await card.locator('.card__media').boundingBox();
  const title = await card.locator('.card__title').boundingBox();
  expect(title.y).toBeGreaterThan(media.y);
  expect(title.y + title.height).toBeLessThanOrEqual(media.y + media.height);
});

test('without script the home header scrolls away instead of floating', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/');
  const position = await page.locator('.header').evaluate((el) => getComputedStyle(el).position);
  expect(position).toBe('absolute');
  await context.close();
});

test('the closing band is dark in both themes', async ({ browser }) => {
  for (const colorScheme of ['light', 'dark']) {
    const context = await browser.newContext({ colorScheme });
    const page = await context.newPage();
    await page.goto('/about/');
    const bg = await page
      .locator('.cta-band')
      .evaluate((el) => getComputedStyle(el).backgroundColor);
    const [r, g, b] = bg.match(/\d+/g).map(Number);
    expect(r + g + b, `${colorScheme}: ${bg}`).toBeLessThan(90);
    await context.close();
  }
});
