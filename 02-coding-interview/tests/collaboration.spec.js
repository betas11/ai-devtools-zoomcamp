import { test, expect } from "@playwright/test";

const CLIENT_URL = "http://localhost:5173";
const ROOM_ID = `test-room-${Date.now()}`;

test.describe("Collaborative Coding Environment", () => {
  test("Two users can join, see each other, and sync code", async ({
    browser,
  }) => {
    const contextA = await browser.newContext();
    const contextB = await browser.newContext();

    const pageA = await contextA.newPage();
    const pageB = await contextB.newPage();

    // --- DEBUGGING: Listen for Console Logs & Errors ---
    pageA.on("console", (msg) => console.log(`PAGE A LOG: ${msg.text()}`));
    pageA.on("pageerror", (exception) =>
      console.log(`PAGE A ERROR: ${exception}`)
    );
    pageB.on("console", (msg) => console.log(`PAGE B LOG: ${msg.text()}`));

    // --- USER A JOINS ---
    console.log("Navigating Page A...");
    await pageA.goto(CLIENT_URL);

    // Ensure page is ready
    await expect(pageA.locator("text=Code Room")).toBeVisible();

    console.log("Filling inputs for Page A...");
    await pageA.getByPlaceholder("USERNAME").fill("Alice");
    await pageA.getByPlaceholder("ROOM ID").fill(ROOM_ID);

    // Check if values actually stuck (React state timing)
    await expect(pageA.getByPlaceholder("USERNAME")).toHaveValue("Alice");
    await expect(pageA.getByPlaceholder("ROOM ID")).toHaveValue(ROOM_ID);

    console.log("Clicking Join on Page A...");
    // Use Promise.all to wait for navigation specifically
    await Promise.all([
      pageA.waitForURL(/\/editor\//),
      pageA.click('button:has-text("Join")'),
    ]);

    // WAIT for Alice to appear (confirms socket connection)
    await expect(pageA.locator(".clientsList")).toContainText("Alice", {
      timeout: 15000,
    });

    // --- USER B JOINS ---
    console.log("Navigating Page B...");
    await pageB.goto(CLIENT_URL);
    await pageB.getByPlaceholder("USERNAME").fill("Bob");
    await pageB.getByPlaceholder("ROOM ID").fill(ROOM_ID);

    await Promise.all([
      pageB.waitForURL(/\/editor\//),
      pageB.click('button:has-text("Join")'),
    ]);

    // Wait for Bob to appear in his own list
    await expect(pageB.locator(".clientsList")).toContainText("Bob", {
      timeout: 15000,
    });

    // --- VERIFY SYNC ---
    await expect(pageA.locator(".clientsList")).toContainText("Bob");
    await expect(pageB.locator(".clientsList")).toContainText("Alice");

    // --- CODE SYNC ---
    const uniqueCode = `// Sync Test ${Date.now()}`;
    await pageA.locator(".monaco-editor").first().click();

    const modifier = process.platform === "darwin" ? "Meta" : "Control";
    await pageA.keyboard.press(`${modifier}+A`);
    await pageA.keyboard.press("Backspace");
    await pageA.keyboard.type(uniqueCode);

    // Increase timeout for sync to happen
    await expect(pageB.locator(".monaco-editor")).toContainText(uniqueCode, {
      timeout: 10000,
    });

    // --- RUN CODE ---
    await pageB.locator(".monaco-editor").first().click();

    // 2. Clear and Type
    const runCodeSnippet = 'console.log("Success");';
    await pageB.keyboard.press(`${modifier}+A`);
    await pageB.keyboard.press("Backspace");
    await pageB.keyboard.type(runCodeSnippet);

    // 3. CRITICAL: Wait for the text to actually render in Monaco before running
    // This ensures React state has updated via the onChange event
    await expect(pageB.locator(".monaco-editor")).toContainText("Success");

    // 4. Now click Run
    await pageB.click('button:has-text("Run")');

    // 5. Verify Output
    await expect(pageB.locator(".outputWindow")).toContainText("Success");

    await contextA.close();
    await contextB.close();
  });
});
