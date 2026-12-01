// Browser walk-through of the first working version (Playwright).
// Usage: node scripts/ui-check.mjs [app-url] [screenshot-dir]
// Creates a tree, uploads the synthetic sample photo, draws a branch, marks cuts,
// reviews them in Professional mode and approves the plan. Exits non-zero on failure.
import { createRequire } from 'node:module'
// CommonJS require so a globally installed Playwright (NODE_PATH) also works.
const { chromium } = createRequire(import.meta.url)('playwright')
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const APP = process.argv[2] ?? 'http://localhost:5173'
const OUT = process.argv[3]
const photo = path.join(here, 'fixtures', 'sample-oak-synthetic.jpg')

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
const shot = async (name) => { if (OUT) await page.screenshot({ path: path.join(OUT, name), fullPage: true }) }
const step = (m) => console.log('  ok ', m)

await page.goto(APP)
await page.getByLabel('Your name').fill('UI Check Arborist')
await page.getByRole('button', { name: 'Basic', exact: true }).click()
const tag = 'UI-' + Date.now().toString().slice(-5)
await page.getByLabel('Tree ID / tag').fill(tag)
await page.getByLabel('Location').fill('Front yard, by the driveway')
await page.getByRole('button', { name: 'Create tree' }).click()
await page.getByRole('heading', { name: tag }).waitFor()
step('tree created')

await page.locator('input[type=file]').setInputFiles([photo, photo])
await page.locator('.thumb').nth(1).waitFor()
step('two photos uploaded')
await shot('1-tree-detail.png')

await page.getByRole('link', { name: 'Mark branches of concern' }).click()
await page.locator('.photo-canvas svg').waitFor()
const box = await page.locator('.photo-canvas svg').boundingBox()
const at = (x, y) => ({ x: box.x + box.width * x, y: box.y + box.height * y })

// Draw a deadwood branch along the grey limb, then mark a cut on it.
await page.getByRole('button', { name: 'Draw branch' }).click()
for (const [x, y] of [[0.25, 0.37], [0.19, 0.44], [0.135, 0.52]]) { const p = at(x, y); await page.mouse.click(p.x, p.y) }
await page.getByRole('button', { name: /Finish branch/ }).click()
await page.getByRole('heading', { name: 'Branch B-1' }).waitFor()
step('branch B-1 drawn')

await page.getByRole('button', { name: 'Mark cut point' }).click()
let p = at(0.245, 0.375); await page.mouse.click(p.x, p.y)
await page.getByRole('heading', { name: /Cut C-1/ }).waitFor()
await page.getByLabel('Why are you concerned?').fill('No leaves on this limb all summer; bark looks grey and dry.')
await page.getByRole('button', { name: 'Save', exact: true }).click()
step('cut C-1 on B-1 with reason')

// Low clearance cut over the driveway, flagged as a large limb.
await page.getByRole('button', { name: /Low clearance/ }).click()
await page.getByRole('button', { name: 'Mark cut point' }).click()
p = at(0.8, 0.66); await page.mouse.click(p.x, p.y)
await page.getByRole('heading', { name: /Cut C-2/ }).waitFor()
await page.getByLabel('Clearance needed for').selectOption('DRIVEWAY')
await page.getByLabel('Desired clearance (ft)').fill('14')
await page.getByRole('checkbox', { name: /Large limb/ }).check()
await page.getByRole('button', { name: 'Save', exact: true }).click()
await page.getByText('⚠ Flagged for professional work').waitFor()
step('cut C-2 low clearance, flagged professional')

// Crossing branch cut, dragged to adjust its position.
await page.getByRole('button', { name: /Crossing/ }).click()
await page.getByRole('button', { name: 'Mark cut point' }).click()
p = at(0.5, 0.42); await page.mouse.click(p.x, p.y)
await page.getByRole('heading', { name: /Cut C-3/ }).waitFor()
await page.getByRole('button', { name: 'Select / move' }).click()
await page.mouse.move(p.x, p.y); await page.mouse.down(); await page.mouse.move(p.x + 40, p.y - 15, { steps: 5 }); await page.mouse.up()
await page.waitForTimeout(500)
step('cut C-3 placed and dragged')
await shot('2-annotate-basic.png')

// Professional review.
await page.getByRole('button', { name: 'Professional', exact: true }).click()
for (const [label, decision] of [['C-1', /Approve cut/], ['C-2', /Reject/], ['C-3', /Approve cut/]]) {
  await page.locator('.mark-list button', { hasText: label }).click()
  await page.getByRole('heading', { name: new RegExp(`Cut ${label}`) }).waitFor()
  await page.getByRole('button', { name: decision }).click()
  await page.waitForTimeout(300)
}
step('cuts reviewed (2 approved, 1 rejected)')
await shot('3-annotate-pro.png')

await page.getByRole('link', { name: /Review whole plan/ }).click()
await page.getByRole('button', { name: /Approve plan v1/ }).click()
await page.getByText('Plan v1 · APPROVED').first().waitFor()
step('plan v1 approved')
await shot('4-plan-review.png')

// "View the annotated image later": a fresh page load must show the saved marks.
await page.reload()
await page.locator('.photo-canvas svg g text', { hasText: 'C-1' }).first().waitFor()
await page.goto(page.url().replace(/\/plan$/, ''))
await page.getByText('3 cuts marked').waitFor()
await page.getByRole('link', { name: 'Mark branches of concern' }).or(page.getByRole('link', { name: 'Annotate & plan cuts' })).click()
await page.locator('.photo-canvas svg g text', { hasText: 'B-1' }).first().waitFor()
step('annotations persist after reload')

if (errors.length) { console.error('Page errors:', errors); process.exit(1) }
await browser.close()
console.log('UI walk-through passed for tree', tag)
