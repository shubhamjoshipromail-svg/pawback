/* Remakes the screenshots and cover: node media/shots.js. Uses a private temporary Chrome profile. */
const { spawn } = require("node:child_process"), http = require("node:http"), fs = require("node:fs"), path = require("node:path"), os = require("node:os");
const root = path.join(__dirname, ".."), prof = fs.mkdtempSync(path.join(os.tmpdir(), "pawshots-")), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2" };
const srv = http.createServer((q, s) => { const p = path.join(root, new URL(q.url, "http://x").pathname); if (!p.startsWith(root + path.sep) || !fs.existsSync(p)) { s.writeHead(404); return s.end(); } s.writeHead(200, { "content-type": types[path.extname(p)] || "text/plain" }); s.end(fs.readFileSync(p)); });
(async () => {
  await new Promise((r) => srv.listen(0, "127.0.0.1", r)); const base = `http://127.0.0.1:${srv.address().port}`;
  const chrome = spawn("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new", "--remote-debugging-port=0", "--user-data-dir=" + prof, "--no-first-run", "--hide-scrollbars", "about:blank"], { stdio: "ignore" });
  try {
    const pf = path.join(prof, "DevToolsActivePort"); for (let i = 0; i < 100 && !fs.existsSync(pf); i++) await sleep(100); await sleep(200);
    const port = fs.readFileSync(pf, "utf8").split("\n")[0], tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === "page");
    const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r)); let id = 0; const wait = {}, errors = [];
    ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) wait[d.id](d.result || d); else if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails.exception?.description); };
    const cdp = (method, params = {}) => new Promise((r) => { wait[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
    const run = async (e) => { const r = await cdp("Runtime.evaluate", { expression: e, awaitPromise: true, userGesture: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception.description); };
    const go = async (u, w, h) => { await cdp("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 2, mobile: false }); await cdp("Page.navigate", { url: base + u }); await sleep(700); };
    const snap = async (n) => { await sleep(250); fs.writeFileSync(path.join(__dirname, n), Buffer.from((await cdp("Page.captureScreenshot")).data, "base64")); console.log(n); };
    await cdp("Runtime.enable"); await cdp("Page.enable"); await cdp("Browser.setDownloadBehavior", { behavior: "deny" });
    const top = (s, gap = 24) => run(`window.scrollTo({ behavior: "instant", top: document.querySelector('${s}').getBoundingClientRect().top + scrollY - ${gap} })`);
    const click = (id) => `document.getElementById('${id}').click();`;
    await go("/web/index.html", 1280, 640); await run("document.body.classList.add('cover'); document.querySelector('.copy p').textContent = 'PawBack helps animal shelters choose which past donors to write to first.'"); await sleep(1600); await snap("cover.png");
    await go("/web/index.html", 1360, 860); await sleep(1600); await snap("1-city.png");
    await run(click("sample")); await run(click("compare")); await sleep(900); await top("#app", 0); await snap("2-write.png");
    await run("[...document.querySelectorAll('#detail button')].find((b) => /donor sees/.test(b.textContent)).click()"); await run("document.querySelector('#give .primary').click()"); await sleep(800); await snap("3-give.png");
    await run(click("t-thank") + "const n = document.getElementById('news'); n.value = 'She had her second X-ray today. The bone is healing well and she is eating again.'; n.oninput()"); await sleep(500); await top("#app", 0); await snap("4-thanks.png");
    await run(click("t-write") + click("export") + click("t-check") + click("runReplay")); await run(click("jump") + click("runReplay")); await sleep(900); await top("#app", 0); await snap("5-results.png");
    await top("#evidence", 0); await sleep(500); await snap("6-evidence.png");
    await run(click("poolSample")); await sleep(500); await top("#about", 0); await snap("7-pool.png");
    await go("/web/index.html", 1470, 660); await sleep(1600); await snap("10-laptop.png");
    await go("/web/index.html", 390, 844); await sleep(1600); await snap("8-phone.png");
    await run(click("sample")); await sleep(900); await top("#petPick", 60); await snap("9-phone-list.png"); await run("if (document.documentElement.scrollWidth > innerWidth) throw new Error('page is wider than the phone: ' + document.documentElement.scrollWidth)");
    if (errors.length) { console.error(errors); process.exitCode = 1; } ws.close();
  } finally { srv.close(); srv.closeAllConnections(); chrome.kill(); await new Promise((r) => chrome.once("exit", r)); fs.rmSync(prof, { recursive: true, force: true, maxRetries: 5 }); }
})();
