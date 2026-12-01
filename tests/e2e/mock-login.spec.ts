import { expect, test } from '@playwright/test'

test('TC-AUTH-001 หน้า Mock Login แสดงช่องค้นหาผู้ใช้', async ({ page }) => {
    await page.goto('/mock-login')

    await expect(page.getByText('Mock Login (Dev)')).toBeVisible()
    await expect(page.getByPlaceholder('รหัสนนทรี หรือ ชื่อ')).toBeVisible()

    await page.screenshot({
        path: 'test-results/screenshots/TC-AUTH-001-mock-login.png',
        fullPage: true,
    })
})
