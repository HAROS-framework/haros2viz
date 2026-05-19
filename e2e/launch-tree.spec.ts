import { test, expect } from '@playwright/test'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)
const modelFilePath = join(__dirname, '..', 'public', 'model.json')

test('happy path loads launch tree and shows action details', async ({ page }) => {
  await page.goto('/')

  await expect(page.getByText('Load a HAROS2 Model')).toBeVisible()

  const fileInput = page.locator('input[type="file"][aria-label="Load JSON model"]')
  await fileInput.setInputFiles(modelFilePath)

  await page.waitForURL('**/codebase')
  await expect(page.getByText('Workspace: example_workspace')).toBeVisible()

  await page.getByRole('button', { name: /example_pkg/i }).click()
  await expect(page.getByRole('heading', { name: /example_pkg/i })).toBeVisible()
  await expect(page.getByText('Launch Files (1)')).toBeVisible()

  await page.getByText('launch_file_1').click()
  await expect(page.getByText('launch_file_1')).toBeVisible()

  const actionTreeNode = page.locator('div[id^="tn-"]').filter({
    hasText: /sensor_pkg\s*\/\s*lidar_node/i,
  }).first()
  await expect(actionTreeNode).toBeVisible()

  await actionTreeNode.click()

  await expect(page.getByText('ID').first()).toBeVisible()
  await expect(page.getByText(/^package:\s*sensor_pkg$/i).first()).toBeVisible()
  await expect(page.getByText(/^executable:\s*lidar_node$/i).first()).toBeVisible()
  await expect(page.getByText(/confidence:\s*92%/i).first()).toBeVisible()
})
