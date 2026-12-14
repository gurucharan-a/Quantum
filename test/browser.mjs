import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
const chrome =
  process.env.CHROME_PATH ||
  "C:/Program Files/Google/Chrome/Application/chrome.exe";
const browser = await chromium.launch({
  ...(existsSync(chrome) ? { executablePath: chrome } : { channel: "chrome" }),
  args: ["--enable-unsafe-swiftshader"],
});
const url =
  process.env.APP_URL || new URL("../TRACE84.html", import.meta.url).href;
const errors = [];
function watch(p) {
  p.setDefaultTimeout(7500);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (e) => {
    if (e.type() === "error") errors.push(e.text());
  });
}
const page = await browser.newPage({ viewport: { width: 1320, height: 800 } });
watch(page);
const el = (s) => page.locator(s),
  button = (name) => page.getByRole("button", { name, exact: true }).first(),
  click = async (name) => button(name).click();
const nav = async (key) => {
  await el('nav a[href="#' + key + '"]').click();
  await el('nav a[href="#' + key + '"][aria-current]').waitFor({
    state: "attached",
  });
};
const range = async (name, n) =>
  page.getByRole("slider", { name }).evaluate((el, n) => {
    Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    ).set.call(el, String(n));
    el.dispatchEvent(new Event("input", { bubbles: true }));
  }, n);
const txt = (s) => el(s).first().innerText();
const checkWidth = async (p) =>
  assert.ok(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    p.url() + " overflow",
  );
try {
  await page.goto(url);
  if (!process.env.WIDTH_ONLY) {
    await el(".hero canvas").waitFor();
    assert.ok(await el("canvas").evaluate((c) => !!c.getContext("webgl2")));
    await click("Pause animation");
    await el("canvas").press("ArrowRight");
    await el("canvas").press("Home");
    await click("Resume animation");
    await click("Enable interface sounds");
    await click("Mute interface");
    if (await button("Enter fullscreen").count()) {
      await click("Enter fullscreen");
      await click("Exit fullscreen");
    }
    await page.getByRole("switch").click();
    await click("Zoom out");
    await click("Zoom in");
    await click("Reset camera");
    await click("Expand scene");
    await click("Exit expanded view");
    await el(".mid").click();
    await click("Close inspection");
    await el(".Alice").click();
    await click("Close inspection");
    await el(".Bob").click();
    await click("Close inspection");
    await el(".intro .secondary").click();
    await page.getByText("How BB84 works", { exact: true }).last().waitFor();
    await nav("discover");
    await el(".intro .primary").click();
    await el(".settings").waitFor();
    console.log("Discovery, camera controls, CTAs and routing passed");
    await nav("explorer");
    await click("Measure photon");
    await el(".outcome").waitFor();
    await click("Fresh photon");
    await el('[aria-label="Measurement basis"] button').first().click();
    await click("1");
    await click("Measure photon");
    assert.match(await txt(".outcome"), /Bit 1/);
    for (let i = 0; i < 4; i++) await el(".stateGallery button").nth(i).click();
    await el('[aria-label="Preparation basis"] button').first().click();
    await click("Inspect polarization");
    await click("Close inspection");
    console.log("Photon preparation, collapse and repetition passed");
    await nav("lab");
    assert.ok(
      await page
        .getByRole("slider", { name: "Interception coverage" })
        .isDisabled(),
    );
    await click("Generate seed");
    await page.getByLabel("Random seed").fill("sample-test");
    for (const count of [16, 32, 128, 256, 64]) await click(String(count));
    await el(".settings .primary").click();
    await click("Pause");
    await click("Step forward");
    assert.match(await txt(".now"), /Measure/);
    await click("Step back");
    await click("Resume");
    await click("Skip to results");
    assert.match(await txt(".value"), /^0%/);
    await click("Restart");
    await page.getByRole("switch").click();
    await range("Interception coverage", 45);
    await range("Interception coverage", 100);
    await range("Security sample", 50);
    await range("Abort threshold", 13);
    await page.getByLabel("Simulation speed").selectOption("4");
    await el(".settings .primary").click();
    await button("Pause").waitFor();
    await page.locator(".story .strings").last().waitFor({ timeout: 17000 });
    await page.getByLabel("Simulation speed").selectOption("1");
    assert.equal(await el(".trace tbody tr").count(), 64);
    await click("Copy");
    await button("Copied").waitFor();
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      click("Export CSV"),
    ]);
    const csv = readFileSync(await download.path(), "utf8")
      .trim()
      .split(/\r?\n/);
    assert.equal(csv.length, 65);
    for (const filter of ["Sifted", "Errors", "Test sample", "All photons"]) {
      await click(filter);
      const col = { Sifted: 12, Errors: 11, "Test sample": 13 }[filter];
      assert.equal(
        await el(".trace tbody tr").count(),
        col
          ? csv.slice(1).filter((row) => row.split(",")[col] === "true").length
          : 64,
      );
    }
    await el(".trace tbody tr").first().click();
    await el(".expandedRow").waitFor();
    await click("View path");
    await click("Pause");
    for (const v of ["Alice", "Bob", "Eve", "Follow", "Channel"])
      await page.getByLabel("Focus camera").selectOption(v);
    const rect = await el(".lab canvas").boundingBox();
    await page.mouse.move(rect.x + 100, rect.y + 110);
    await page.mouse.down();
    await page.mouse.move(rect.x + 180, rect.y + 120);
    await page.mouse.up();
    await click("Reset camera");
    await el('.transport [aria-label="Replay"]').click();
    await click("Skip to results");
    await click("Try guided example");
    assert.deepEqual(await el(".msgPair output").allTextContents(), [
      "CAT",
      "CAP",
    ]);
    await click("Same photons · Turn Eve on");
    assert.match(await txt(".story h2"), /1 place/);
    await click("Next positions");
    await click("Explain photon 22");
    await click("Previous positions");
    await page.getByLabel("Alice’s message").fill("HI");
    assert.deepEqual(await el(".msgPair output").allTextContents(), [
      "HI",
      "HI",
    ]);
    await el(".story summary").click();
    console.log("Lab, playback, trace, filters, export and copy passed");
    await nav("analysis");
    await click("Compare runs");
    await el(".comparison").waitFor();
    await range("Interception coverage", 50);
    assert.match(await txt(".bar1"), /12.5%/);
    await click("Copy summary");
    await button("Copied").waitFor();
    await page.getByRole("switch").click();
    assert.match(await txt(".value"), /^0%/);
    await click("Fresh run");
    await nav("lab");
    await range("Security sample", 0);
    await el(".settings .primary").click();
    await click("Skip to results");
    assert.match(await txt(".decision"), /INSUFFICIENT/);
    console.log("Paired runs, summary, zero sample passed");
    await nav("learn");
    for (let i = 0; i < 8; i++) {
      await el(".lessons aside button").nth(i).click();
      await el("summary").click();
      if ([0, 1, 3].includes(i)) await el(".visual button").first().click();
    }
    await click("Glossary");
    assert.equal(await el(".glossary h3").count(), 14);
    await click("Challenge");
    for (const i of [1, 0, 2, 1, 0]) {
      await el(".answer").nth(i).click();
      await el(".quiz .primary").click();
    }
    assert.match(await txt(".quiz"), /5 out of 5/);
    await click("Restart challenge");
    await el(".answer").first().click();
    await el(".incorrect").waitFor();
    console.log("Lessons, glossary and challenge passed");
  }
  for (const w of [320, 360, 390, 768, 1024]) {
    await page.setViewportSize({ width: w, height: 800 });
    for (const route of ["discover", "lab", "analysis", "learn", "explorer"]) {
      if (w < 911) await click("Toggle navigation");
      await nav(route);
      await page.waitForTimeout(100);
      await checkWidth(page);
    }
  }
  console.log("Responsive navigation and widths passed");
  const fallback = await browser.newPage({
    reducedMotion: "reduce",
    viewport: { width: 390, height: 820 },
  });
  watch(fallback);
  await fallback.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (t, ...rest) {
      return t === "webgl2" ? null : get.call(this, t, ...rest);
    };
  });
  await fallback.goto(url);
  await fallback
    .getByText("2D", { exact: true })
    .waitFor({ state: "attached" });
  await fallback.getByRole("button", { name: "Resume animation" }).click();
  await fallback.getByRole("switch").click();
  assert.ok(
    await fallback.locator("canvas").evaluate((c) => !!c.getContext("2d")),
  );
  console.log("Reduced motion and Canvas fallback passed");
  assert.deepEqual(errors, []);
  console.log("No browser errors");
} catch (e) {
  console.log(
    errors,
    await page
      .locator("body")
      .innerText()
      .then((t) => t.slice(0, 780)),
  );
  throw e;
} finally {
  await browser.close();
}
