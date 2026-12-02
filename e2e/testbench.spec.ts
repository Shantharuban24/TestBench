import { expect, test } from '@playwright/test';

test.describe('TestBench Critical E2E Workflows', () => {
  test('1-7 & 10: launch, create suite, add/edit case, change status, filter, export, and reload persistence', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Test Case Workbench/i })).toBeVisible();

    // 2. Create a test suite
    await page.getByRole('button', { name: /New Suite/i }).click();
    await page.getByPlaceholder('e.g. Refund & Returns Workflow').fill('E2E Auth Suite');
    await page.getByRole('button', { name: /Create Suite/i }).click();
    await expect(page.getByRole('button', { name: /E2E Auth Suite \(0\)/i })).toBeVisible();

    // 3. Add a manual test case
    await page.getByRole('button', { name: /Add Case/i }).click();
    await expect(page.getByText(/Edit TC-001/i)).toBeVisible();

    // 4. Edit test case & verify Enter creates newline in Test Steps
    const stepsBox = page.locator('textarea').nth(0);
    await stepsBox.fill('Step A');
    await stepsBox.press('Enter');
    await stepsBox.type('Step B');
    await expect(stepsBox).toHaveValue('Step A\nStep B');
    await page.getByRole('button', { name: /Save Changes/i }).click();

    // 5. Switch to Execution Mode & change execution status inline
    await page.getByRole('button', { name: /Execution Mode/i }).click();
    const statusSelect = page.locator('tbody tr').first().locator('select').nth(1);
    await statusSelect.selectOption('Pass');
    await expect(statusSelect).toHaveValue('Pass');

    // 6. Filter and search cases
    const searchBox = page.getByPlaceholder('Search ID, description, tag, assignee...');
    await searchBox.fill('New manual test case');
    await expect(page.locator('tbody tr')).toHaveCount(1);
    await searchBox.fill('');

    // 7. Export CSV triggers download
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /^CSV$/i }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toContain('.csv');

    // 10. Verify persistence after reload
    await page.reload();
    await page.getByRole('button', { name: /E2E Auth Suite \(1\)/i }).click();
    await page.getByRole('button', { name: /Execution Mode/i }).click();
    await expect(page.locator('tbody tr').first().locator('select').nth(1)).toHaveValue('Pass');
    expect(errors).toEqual([]);
  });

  test('8-9: import valid workspace and reject invalid workspace JSON', async ({ page }) => {
    await page.goto('/');

    // 9. Reject invalid workspace data
    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles({
      name: 'bad.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify({ testCases: [{ id: '1', testSteps: 'bad' }] })),
    });
    await expect(
      page.getByText(/Each test case must include id, testCaseId/i)
    ).toBeVisible();

    // 8. Import valid workspace
    const validBundle = {
      version: 1,
      exportedAt: new Date().toISOString(),
      suites: [{ id: 's-imp', name: 'Imported Suite', module: 'API', createdAt: '2026-12-01' }],
      testCases: [
        {
          id: 'tc-imp-1',
          suiteId: 's-imp',
          scenarioId: 'SCN-001',
          scenarioDescription: 'Imported scenario',
          testCaseId: 'TC-901',
          testCaseDescription: 'Imported API test',
          objective: 'Verify import',
          preconditions: 'None',
          testSteps: ['Call endpoint'],
          testData: '{}',
          expectedResult: '200 OK',
          priority: 'High',
          testType: 'Positive',
          status: 'Ready',
          tags: ['imported'],
          assignee: 'QA',
        },
      ],
      riskFeatures: [],
      requirements: [],
      rtmLinks: [],
    };
    await fileInput.setInputFiles({
      name: 'valid.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(validBundle)),
    });
    await expect(page.getByText('Workspace imported')).toBeVisible();
    await expect(page.getByRole('button', { name: /Imported Suite \(1\)/i })).toBeVisible();
  });

  test('Stage 4 Quality Intelligence Hub renders all 4 tabs', async ({ page }) => {
    await page.goto('/');
    await page.locator('aside nav button', { hasText: 'Quality Intelligence' }).click();
    await expect(page.getByRole('heading', { name: /Quality Intelligence/i })).toBeVisible();
    await page.getByRole('button', { name: /2\. Coverage Gaps/i }).click();
    await expect(page.getByText(/Execution Status Breakdown/i)).toBeVisible();
    await page.getByRole('button', { name: /3\. Change Impact/i }).click();
    await expect(page.getByText(/Regression Recommendations/i)).toBeVisible();
    await page.getByRole('button', { name: /4\. Automation Readiness/i }).click();
    await expect(page.getByText(/High Automation ROI/i)).toBeVisible();
  });

  test('Design Mode vs Execution Mode with Actual Result, Fail, and Log Bug', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('button', { name: /Design Mode/i })).toBeVisible();

    // Switch to Execution Mode
    await page.getByRole('button', { name: /Execution Mode/i }).click();
    await expect(page.getByText(/Pass Rate/i)).toBeVisible();

    // Enter Actual Result & set Status to Fail
    const actualInput = page.getByPlaceholder('Enter actual result...').first();
    await actualInput.fill('Server returned 500 Internal Server Error');
    const statusSelect = page.locator('tbody tr').first().locator('select').nth(1);
    await statusSelect.selectOption('Fail');

    // Click Log Bug -> navigates to Bug Report Studio pre-filled
    await page.getByRole('button', { name: /Log Bug/i }).first().click();
    await expect(page.getByRole('heading', { name: /Bug Report Studio/i })).toBeVisible();
    await expect(page.getByText('Server returned 500 Internal Server Error').first()).toBeVisible();
  });
});
