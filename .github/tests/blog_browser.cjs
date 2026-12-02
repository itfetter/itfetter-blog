const assert = require('node:assert/strict');
const {spawn} = require('node:child_process');
const {mkdtemp, readFile, writeFile, rm} = require('node:fs/promises');
const {tmpdir} = require('node:os');
const path = require('node:path');
const {setTimeout: pause} = require('node:timers/promises');

const url = 'http://127.0.0.1:18391';
const password = 'isolated-browser-test-only';
const title = 'Cloud browser image test';

async function until(label, check) {
  for (let i = 0; i < 250; i++) {
    const result = await check();
    if (result) return result;
    await pause(100);
  }
  throw new Error('Timed out: ' + label);
}

async function endpoint(address, json = false) {
  let response;
  try { response = await fetch(address); } catch { return false; }
  return response.ok && (json ? await response.json() : true);
}

async function verify(socket, invalidImage) {
  const pending = new Map();
  let sequence = 0;
  socket.addEventListener('message', ({data}) => {
    const {id, result, error} = JSON.parse(data);
    if (!pending.has(id)) return;
    const {resolve, reject} = pending.get(id);
    pending.delete(id);
    if (error) reject(new Error(error.message));
    else resolve(result);
  });
  function send(method, params = {}) {
    const id = ++sequence;
    return new Promise((resolve, reject) => {
      pending.set(id, {resolve, reject});
      socket.send(JSON.stringify({id, method, params}));
    });
  }
  async function evaluate(expression) {
    const result = await send('Runtime.evaluate', {expression, returnByValue: true, awaitPromise: true});
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
    return result.result.value;
  }
  const wait = (label, expression) => until(label, () => evaluate(expression));
  const find = selector => 'document.querySelector(' + JSON.stringify(selector) + ')';
  const click = selector => evaluate(find(selector) + '.click()');
  const navigate = target => send('Page.navigate', {url: url + target});
  async function key(key, code, windowsVirtualKeyCode) {
    for (const type of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent', {type, key, code, windowsVirtualKeyCode});
  }
  async function hasWidth(label) {
    const sizes = await evaluate('[innerWidth, document.documentElement.scrollWidth]');
    assert.deepEqual(sizes, [375, 375], label);
  }
  async function chooseFile(file) {
    const {root} = await send('DOM.getDocument');
    const {nodeId} = await send('DOM.querySelector', {nodeId: root.nodeId, selector: '#article-editor [data-image-file]'});
    assert.ok(nodeId);
    await send('DOM.setFileInputFiles', {nodeId, files: [file]});
  }
  await send('Emulation.setDeviceMetricsOverride', {width: 375, height: 800, deviceScaleFactor: 1, mobile: true});
  for (const route of ['home', 'archive', 'notes', 'projects', 'about']) {
    await navigate('/#' + route);
    await wait(route, "location.hash === '#" + route + "' && !!document.querySelector('#main h1')");
    await hasWidth(route);
  }
  console.log('Public routes fit the 375px viewport');
  await evaluate("document.querySelector('#open-search').focus()");
  await click('#open-search');
  await wait('search opened with focus', "document.querySelector('#search').open && document.activeElement.id === 'query'");
  await send('Input.insertText', {text: 'zqx-browser-no-match'});
  await wait('search reports no matches', "!!document.querySelector('#reset-search')");
  await click('#reset-search');
  await wait('clear restores search focus', "document.activeElement.id === 'query' && document.querySelector('#query').value === ''");
  const post = await evaluate("fetch('/content.js').then(r => r.text()).then(source => { const match = source.match(/给 Markdown 预览做一次来回检查/); return match?.[0]; })");
  assert.ok(post, 'seed article available');
  await send('Input.insertText', {text: post});
  await wait('search result', "!!document.querySelector('#results [role=option]')");
  await key('ArrowDown', 'ArrowDown', 40);
  await wait('result selected', "!!document.querySelector('#results [aria-selected=true]')");
  await key('Enter', 'Enter', 13);
  await wait('article opened', "location.hash.startsWith('#post/') && !!document.querySelector('#main h1')");
  await hasWidth('article');
  await navigate('/#archive');
  await wait('archive loaded', "location.hash === '#archive'");
  await evaluate("document.querySelector('#open-search').focus()");
  await click('#open-search');
  await wait('search reopened', "document.querySelector('#search').open");
  await key('Escape', 'Escape', 27);
  await wait('Escape restores trigger focus', "!document.querySelector('#search').open && document.activeElement.id === 'open-search'");
  await click('#theme');
  const theme = await evaluate('document.documentElement.dataset.theme');
  assert.ok(theme);
  await send('Page.reload');
  await wait('theme persists after reload', "!!document.querySelector('#main h1') && document.documentElement.dataset.theme === " + JSON.stringify(theme));
  console.log('Keyboard search, retry from empty results, focus restoration, and theme persistence passed');

  await navigate('/admin');
  await wait('login form', "!!document.querySelector('[name=password]')");
  await evaluate("document.querySelector('[name=username]').value='admin'; document.querySelector('[name=password]').value=" + JSON.stringify(password) + "; document.querySelector('[name=password]').form.requestSubmit()");
  await wait('admin loaded', "!!document.querySelector('#quick-post')");
  for (const section of ['notes', 'projects', 'posts']) {
    await click('[data-view=' + section + ']');
    await wait(section + ' list', "!!document.querySelector('#new-item')");
    await click('#new-item');
    await wait(section + ' editor', "!!document.querySelector('#content-form [name=title]')");
    await hasWidth(section + ' editor');
  }
  await evaluate("document.querySelector('[name=title]').focus()");
  await send('Input.insertText', {text: title});
  await chooseFile(invalidImage);
  await wait('upload failure appears in editor', "document.querySelector('[data-editor-status]').dataset.state === 'error'");
  await chooseFile(path.resolve('assets/markdown-preview.jpg'));
  const loaded = selector => "Array.from(document.querySelectorAll(" + JSON.stringify(selector) + ")).some(image => image.complete && image.naturalWidth > 0)";
  await wait('uploaded image renders in visual editor', loaded('#article-editor img'));
  await click('#article-editor [data-mode=preview]');
  await wait('uploaded image renders in preview', loaded('#article-editor .editor-preview img'));
  const dataQuery = "fetch('/admin/content').then(r=>r.json()).then(data=>data.posts.find(post=>post.title === " + JSON.stringify(title) + " && post.status === 'draft' && post.body.includes('/media/'))?.id)";
  const id = await wait('autosave persisted the draft image', dataQuery);
  await navigate('/admin#posts');
  await send('Page.reload');
  const edit = '[data-edit="' + id + '"]';
  await wait('saved draft in reloaded list', '!!' + find(edit));
  await click(edit);
  const savedImage = await evaluate("fetch('/admin/content').then(r=>r.json()).then(data=>data.posts.find(post=>post.id === " + JSON.stringify(id) + ").body.match(/\\/media\\/[^)]+/)[0])");
  await wait('saved draft renders same uploaded image', loaded('#article-editor img[src="/admin' + savedImage + '"]'));
  console.log('Mobile editors, upload rejection and retry, decoded image preview, and persisted draft passed');
}

async function main() {
  const directory = await mkdtemp(path.join(tmpdir(), 'blog-browser-'));
  const invalidImage = path.join(directory, 'not-an-image.png');
  await writeFile(invalidImage, 'Invalid image used to check upload recovery.');
  const server = spawn('python3', ['-B', 'server.py', '--port', '18391'], {
    env: {...process.env, BLOG_DATA_DIR: directory, BLOG_PREVIEW_PASSWORD: password},
    stdio: 'inherit'
  });
  const chrome = spawn('google-chrome', [
    '--headless', '--no-sandbox', '--remote-debugging-address=127.0.0.1',
    '--remote-debugging-port=0', '--user-data-dir=' + path.join(directory, 'chrome'), 'about:blank'
  ], {stdio: ['ignore', 'ignore', 'inherit']});
  const exited = child => new Promise(resolve => child.once('close', resolve));
  const stopped = [exited(chrome), exited(server)];
  let socket;
  try {
    await until('blog server', () => endpoint(url));
    const portFile = path.join(directory, 'chrome', 'DevToolsActivePort');
    const debugPort = await until('Chrome debug port', async () => {
      if (chrome.exitCode !== null) throw new Error('Chrome exited with code ' + chrome.exitCode);
      try {
        return (await readFile(portFile, 'utf8')).split('\n')[0];
      } catch (error) {
        if (error.code !== 'ENOENT') throw error;
        return false;
      }
    });
    const tabs = await until('Chrome tab', () => endpoint('http://127.0.0.1:' + debugPort + '/json/list', true));
    socket = new WebSocket(tabs.find(tab => tab.type === 'page').webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      socket.addEventListener('open', resolve, {once: true});
      socket.addEventListener('error', reject, {once: true});
    });
    await verify(socket, invalidImage);
  } finally {
    socket?.close();
    chrome.kill();
    server.kill();
    await Promise.all(stopped);
    await rm(directory, {recursive: true, force: true, maxRetries: 3});
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
