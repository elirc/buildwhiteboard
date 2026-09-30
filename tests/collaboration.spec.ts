import { expect, test } from '@playwright/test'

const sample = `# Synced Heading

This line was typed by page A.

- alpha
- beta
`

const joinRoom = async (page: import('@playwright/test').Page, room: string) => {
  await page.getByLabel('Room name').fill(room)
  await page.getByRole('button', { name: 'Join' }).click()
  await expect(page.getByTestId('connection-status')).toContainText('Live')
}

test('syncs markdown edits and rendered previews across browser clients', async ({ browser }) => {
  const room = `test-room-${Date.now()}`
  const context = await browser.newContext()
  const pageA = await context.newPage()
  const pageB = await context.newPage()

  const consoleErrors: string[] = []
  for (const page of [pageA, pageB]) {
    page.on('console', (message) => {
      if (message.type() === 'error') {
        consoleErrors.push(message.text())
      }
    })
  }

  await pageA.goto('/')
  await pageB.goto('/')

  await joinRoom(pageA, room)
  await joinRoom(pageB, room)

  await pageA.getByTestId('markdown-editor').fill(sample)

  await expect(pageB.getByTestId('markdown-editor')).toHaveValue(sample)
  await expect(pageA.getByTestId('markdown-preview').getByRole('heading', { name: 'Synced Heading' })).toBeVisible()
  await expect(pageB.getByTestId('markdown-preview').getByRole('heading', { name: 'Synced Heading' })).toBeVisible()
  await expect(pageB.getByTestId('markdown-preview')).toContainText('alpha')

  const pageBUpdate = `${sample}\n**Edited from page B.**\n`
  await pageB.getByTestId('markdown-editor').fill(pageBUpdate)
  await expect(pageA.getByTestId('markdown-editor')).toHaveValue(pageBUpdate)
  await expect(pageA.getByTestId('markdown-preview')).toContainText('Edited from page B.')

  await pageA.reload()
  await expect(pageA.getByTestId('connection-status')).toContainText('Live')
  await expect(pageA.getByTestId('markdown-editor')).toHaveValue(pageBUpdate)

  await pageA.screenshot({ path: test.info().outputPath('desktop.png'), fullPage: true })
  expect(consoleErrors).toEqual([])
  await context.close()
})

test('supports presence, toolbar formatting, search replace, and sanitized preview', async ({ page }) => {
  const room = `feature-room-${Date.now()}`
  await page.goto('/')
  await joinRoom(page, room)

  await expect(page.getByTestId('presence-list')).toContainText('Editor')

  await page.getByTestId('markdown-editor').fill('# Tools\n\nAlpha text\n\n')
  await page.getByRole('button', { name: 'Copy Markdown' }).click()
  await page.getByRole('button', { name: 'Download Markdown' }).waitFor()

  await page.getByPlaceholder('Search').fill('Alpha')
  await page.getByPlaceholder('Replace').fill('Beta')
  await page.getByRole('button', { name: 'First' }).click()
  await expect(page.getByTestId('markdown-editor')).toHaveValue(/Beta text/)

  await page.getByTestId('markdown-editor').fill('# Safe\n\n<script>alert("x")</script>\n\n| A | B |\n| --- | --- |\n| 1 | 2 |\n')
  await expect(page.getByTestId('markdown-preview').locator('script')).toHaveCount(0)
  await expect(page.getByTestId('markdown-preview')).toContainText('1')
})

test('keeps the workspace usable on a narrow viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 820 })
  await page.goto('/')

  await expect(page.getByRole('heading', { name: 'Collaborative Editor' })).toBeVisible()
  await expect(page.getByTestId('markdown-editor')).toBeVisible()
  await expect(page.getByTestId('markdown-preview')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  expect(await page.locator('.toolbar button').evaluateAll(buttons => buttons.every(button => button.scrollWidth <= button.clientWidth))).toBe(true)
  await page.screenshot({ path: test.info().outputPath('narrow.png'), fullPage: true })
})


test('renames with an explicit version and preserves another tab after deletion cancellation', async ({ page }) => {
  const room = `metadata-${Date.now()}`;
  await page.goto('/'); await joinRoom(page, room);
  await page.getByLabel('Document title').fill('Review notes');
  await page.getByRole('button', { name: 'Save title', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Title saved');
  await page.reload(); await expect(page.getByTestId('connection-status')).toHaveText('Live');
  await expect(page.getByLabel('Document title')).toHaveValue('Review notes');
  page.once('dialog', dialog => dialog.dismiss());
  await page.getByRole('button', { name: 'Delete document' }).click();
  await expect(page.getByTestId('connection-status')).toHaveText('Live');
  await expect(page.getByLabel('Document title')).toHaveValue('Review notes');
});

test('confirmed deletion closes another tab and prevents the old ID from returning', async ({ browser }) => {
  const context = await browser.newContext(); const a = await context.newPage(); const b = await context.newPage();
  try {
    const room = `delete-${Date.now()}`;
    await a.goto('/'); await b.goto('/'); await joinRoom(a, room); await joinRoom(b, room);
    await a.getByTestId('markdown-editor').fill('Keep until confirmed');
    await expect(b.getByTestId('markdown-editor')).toHaveValue('Keep until confirmed');
    a.once('dialog', dialog => dialog.accept());
    await a.getByRole('button', { name: 'Delete document' }).click();
    await expect(a.getByTestId('connection-status')).toHaveText('Deleted');
    await expect(b.getByTestId('connection-status')).toHaveText('Deleted');
    await b.getByLabel('Room name').fill(room); await b.getByRole('button', { name: 'Join', exact: true }).click();
    await expect(b.getByRole('alert')).toContainText('was deleted');
    await expect(b.getByTestId('markdown-editor')).toBeDisabled();
  } finally { await context.close(); }
});

test('switches rooms without copying old content and treats replacement dollars literally', async ({ page }) => {
  await page.goto('/'); await joinRoom(page, `switch-a-${Date.now()}`);
  await page.getByTestId('markdown-editor').fill('Alpha Alpha');
  await page.getByPlaceholder('Search').fill('Alpha'); await page.getByPlaceholder('Replace').fill('$&');
  await page.getByRole('button', { name: 'First', exact: true }).click();
  await expect(page.getByTestId('markdown-editor')).toHaveValue('$& Alpha');
  await joinRoom(page, `switch-b-${Date.now()}`);
  await expect(page.getByTestId('markdown-editor')).toHaveValue('');
});

test('two stale title editors receive a conflict and can review before retrying', async ({ browser }) => {
  const context = await browser.newContext(); const a = await context.newPage(); const b = await context.newPage();
  try {
    const room = `conflict-${Date.now()}`; await a.goto('/'); await b.goto('/'); await joinRoom(a, room); await joinRoom(b, room);
    await a.getByLabel('Document title').fill('First title'); await a.getByRole('button', { name: 'Save title', exact: true }).click();
    await expect(a.getByRole('status')).toContainText('Title saved');
    await b.getByLabel('Document title').fill('Second title'); await b.getByRole('button', { name: 'Save title', exact: true }).click();
    await expect(b.getByRole('alert')).toContainText('metadata changed'); await expect(b.getByLabel('Document title')).toHaveValue('Second title');
    await b.getByRole('button', { name: 'Save title', exact: true }).click(); await expect(b.getByRole('status')).toContainText('Title saved');
  } finally { await context.close(); }
});

test('imports a file only after confirmation and applies toolbar formatting', async ({ page }) => {
  await page.goto('/'); await joinRoom(page, `import-${Date.now()}`);
  page.once('dialog', dialog => dialog.accept());
  await page.getByLabel('Import Markdown file').setInputFiles({ name: 'sample.md', mimeType: 'text/markdown', buffer: Buffer.from('# Imported\n\nA note') });
  await expect(page.getByTestId('markdown-editor')).toHaveValue('# Imported\n\nA note');
  const editor = page.getByTestId('markdown-editor'); await editor.fill('Bold me');
  await editor.press('ControlOrMeta+A'); await page.getByRole('button', { name: 'Bold', exact: true }).click();
  await expect(editor).toHaveValue('**Bold me**');
  await expect(page.getByTestId('markdown-preview').locator('strong')).toHaveText('Bold me');
});
