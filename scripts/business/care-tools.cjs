// Exercise the same opt-in a user has in settings, including device-local persistence.
module.exports = async function setCareTools(page, enabled = true) {
  const click = (name) => page.getByRole('button', { name, exact: true }).click()
  await click('家庭设置')
  await page.getByRole('switch', { name: '显示记录与照护工具' }).setChecked(enabled)
  await click('关闭')
  await page.locator('nav').waitFor({ state: enabled ? 'visible' : 'detached' })
}
