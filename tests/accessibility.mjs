import assert from 'node:assert/strict';

export async function checkAccess(page, label) {
  if (!(await page.evaluate(() => !!window.axe)))
    await page.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' });
  const issues = await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.allSettled(document.getAnimations()
      .filter((a) => a instanceof CSSTransition).map((a) => a.finished));
    const { violations } = await window.axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
    });
    return violations.map((v) => ({
      rule: v.id,
      nodes: v.nodes.slice(0, 3).map((n) => [n.target, n.failureSummary]),
    }));
  });
  assert.deepEqual(issues, [], label + ' ' + JSON.stringify(issues).slice(0, 1200));
}
