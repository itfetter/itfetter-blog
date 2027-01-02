const assert = require('node:assert/strict');
const {spawn} = require('node:child_process');
const {mkdtemp, readFile, writeFile, rm} = require('node:fs/promises');
const {tmpdir} = require('node:os');
const path = require('node:path');
const {setTimeout: pause} = require('node:timers/promises');

const url = 'http://127.0.0.1:18391';
const password = 'isolated-browser-test-only';
const title = 'Cloud browser image test';
const pythonBin = process.env.BLOG_PYTHON || 'python3';
const chromeBin = process.env.BLOG_CHROME || 'google-chrome';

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
  if (!response.ok) {
    await response.body?.cancel().catch(() => {});
    return false;
  }
  return json ? await response.json() : (await response.arrayBuffer(), true);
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
  async function reload() {
    await send('Page.enable');
    let loaded = false;
    const onPage = ({data}) => {
      if (JSON.parse(data).method === 'Page.loadEventFired') loaded = true;
    };
    socket.addEventListener('message', onPage);
    try {
      await send('Page.reload');
      await until('reloaded page ready', () => loaded);
    } finally {
      socket.removeEventListener('message', onPage);
    }
  }
  async function evaluate(expression) {
    const result = await send('Runtime.evaluate', {expression, returnByValue: true, awaitPromise: true});
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
    return result.result.value;
  }
  const wait = (label, expression) => until(label, () => evaluate(expression));
  const find = selector => 'document.querySelector(' + JSON.stringify(selector) + ')';
  const loaded = selector => "Array.from(document.querySelectorAll(" + JSON.stringify(selector) + ")).some(image => image.complete && image.naturalWidth > 0)";
  const click = selector => evaluate(find(selector) + '.click()');
  async function clickEditorImage() {
    const {x, y} = await evaluate(`(() => {
      const image = document.querySelector('#article-editor img');
      image.scrollIntoView({block: 'center', inline: 'nearest'});
      const rect = image.getBoundingClientRect();
      return {x: (rect.left + rect.right) / 2, y: (rect.top + rect.bottom) / 2};
    })()`);
    await send('Input.dispatchMouseEvent', {type: 'mousePressed', x, y, button: 'left', clickCount: 1});
    await send('Input.dispatchMouseEvent', {type: 'mouseReleased', x, y, button: 'left', clickCount: 1});
  }
  const navigate = target => send('Page.navigate', {url: url + target});
  async function key(key, code, windowsVirtualKeyCode) {
    for (const type of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent', {type, key, code, windowsVirtualKeyCode});
  }
  async function hasWidth(label) {
    const sizes = await evaluate('[innerWidth, document.documentElement.scrollWidth]');
    assert.deepEqual(sizes, [375, 375], label);
  }
  async function chooseFiles(files, rootSelector = '#article-editor') {
    const {root} = await send('DOM.getDocument');
    const {nodeId} = await send('DOM.querySelector', {nodeId: root.nodeId, selector: rootSelector === '.post-cover' ? '.post-cover [data-cover-file]' : rootSelector + ' [data-image-file]'});
    assert.ok(nodeId);
    await send('DOM.setFileInputFiles', {nodeId, files: Array.isArray(files) ? files : [files]});
  }
  async function leaveEditorToView(section) {
    await click('[data-view=' + section + ']');
    await wait(section + ' list or leave dialog', "!!document.querySelector('#new-item') || document.querySelector('#admin-confirm')?.open");
    if (await evaluate("!!document.querySelector('#admin-confirm')?.open")) {
      await click('#admin-confirm [value=confirm]');
    }
    await wait(section + ' list', "!!document.querySelector('#new-item')");
  }
  socket.addEventListener('message', ({data}) => {
    const event = JSON.parse(data);
    if (event.method === 'Runtime.exceptionThrown') console.error(event.params.exceptionDetails.exception?.description);
  });
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', {width: 375, height: 800, deviceScaleFactor: 1, mobile: true});
  await send('Network.enable');
  await send('Network.setBlockedURLs', {urls:['*lighthouse.js*']});
  await navigate('/');
  await wait('static fallback', "document.querySelector('.hero[data-motion=off] #welcome') && document.querySelector('.story')");
  assert.equal(await evaluate('typeof bannerText'), 'undefined');
  await click('.hero .primary');
  await wait('archive after script failure', "location.hash === '#archive' && !!document.querySelector('[data-section=archive] h1')");
  await send('Network.setBlockedURLs', {urls:[]});
  await reload();
  await wait('scene restored', "typeof paintBanner === 'function'");
  for (const route of ['home', 'archive', 'notes', 'projects', 'about']) {
    await navigate('/#' + route);
    await wait(route, "location.hash === '#" + route + "' && !!document.querySelector('#main h1')");
    await hasWidth(route);
    if (route !== 'home') {
      await wait(route + ' scene', "document.querySelector('.section-scene[data-season][data-period]')?.dataset.section === '" + route + "'");
      assert.equal(await evaluate(`(async () => {
        const banner = document.querySelector('.section-scene');
        const image = new Image();
        image.src = getComputedStyle(banner, '::after').backgroundImage.split('"')[1];
        await image.decode();
        const expected = lighthouseAt(new Date(), blogContent.settings);
        return image.naturalWidth > 0 && banner.dataset.season === expected.season && banner.dataset.period === expected.period;
      })()`), true);
    }
    if (route !== 'home') {
      const art = route === 'about' ? 'cottage' : route;
      for (const season of ['spring','summer','autumn','winter']) for (const period of ['day','night']) {
        assert.ok(await evaluate(`(async () => {
          const hero = document.querySelector('.section-scene');
          paintBanner(hero,{season:'${season}',period:'${period}'},'${route}');
          const img = new Image();
          img.src = getComputedStyle(hero,'::after').backgroundImage.split('"')[1];
          await img.decode();
          return img.src.endsWith('/${art}-${season}-${period}.jpg');
        })()`));
      }
    }
    if (route === 'about') {
      await evaluate("navigator.clipboard.writeText = async text => {window.copiedValue = text}; true");
      await evaluate("document.querySelector('.about-term-input').value='contact';document.querySelector('.about-term-form').requestSubmit()");
      assert.equal(await evaluate("document.querySelector('.about-term-line a').href"),'https://github.com/itfetter');
      await click('.about-term-line [data-copy-email]');
      assert.equal(await evaluate('window.copiedValue'), 'itfetterit@gmail.com');
      await wait('terminal email copied', "document.querySelector('.about-term-line button').textContent==='已复制'");
      await evaluate("window.copiedValue=''");
      await click('.about-mag-row[data-copy-email]');
      await wait('email copied', "document.querySelector('.about-mag-row[data-copy-email]').innerText.includes('已复制')");
      assert.equal(await evaluate('window.copiedValue'), 'itfetterit@gmail.com');
      await click('.about-mag-row[data-about-copy-url]');
      assert.equal(await evaluate('window.copiedValue'), url + '/');
      await evaluate('delete navigator.clipboard.writeText');
      await click('[data-about-cmd=site]');
      assert.ok(await evaluate("document.querySelector('.about-term-body').textContent.includes(blogContent.posts.length + ' 篇文章')"));
      await evaluate("paintBanner(document.querySelector('.about-hero-card'),{banners:{about:{image:'/assets/first-release.jpg'}}},'about')");
      await wait('custom about banner', "!!document.querySelector('.about-hero-card.custom-banner')");
      assert.equal(await evaluate("getComputedStyle(document.querySelector('.about-hero-card'),'::after').display"),'none');
    }
    if (route === 'archive') {
      assert.deepEqual(await evaluate(`(async () => {
        const titles = ['留一份笔记','比较两种提示写法','浏览器书签整理','周末项目复盘'];
        return Promise.all(titles.map(async title => {
          const image = new Image();
          image.src = blogMarkdown.suggestedCover({title,summary:''});
          await image.decode();
          return image.getAttribute('src');
        }));
      })()`), ['assets/notes-keeping.jpg','assets/prompt-comparison.jpg','assets/bookmark-export.jpg','assets/weekly-review.jpg']);
      assert.equal(await evaluate("new Set([...document.querySelectorAll('.row img')].map(i => i.getAttribute('src') || i.dataset.thumbnail)).size"), await evaluate("document.querySelectorAll('.row').length"));
      await wait('archive thumbnail', "document.querySelector('.row .story-art img')?.naturalWidth === 320");
      assert.equal(await evaluate("[...document.querySelectorAll('.row img')].at(-1).hasAttribute('data-thumbnail')"), true);
      await evaluate("[...document.querySelectorAll('.row img')].at(-1).scrollIntoView({block:'center',behavior:'instant'})");
      await wait('archive thumbnail loads on scroll', "[...document.querySelectorAll('.row img')].at(-1).naturalWidth === 320");
      assert.equal(await evaluate(`[...document.querySelectorAll('.row')].every(row => {
        const art = row.querySelector('.story-art').getBoundingClientRect();
        return art.width > 0 && art.right < row.querySelector('.row-content').getBoundingClientRect().left;
      })`), true);
      await evaluate("document.querySelector('.row img').src = 'data:image/png;base64,AA=='");
      await wait('archive falls back to original cover', "document.querySelector('.row img:not([hidden])')?.naturalWidth > 320");
      await evaluate("document.querySelector('.row img').src = 'data:image/png;base64,AA=='");
      await wait('broken archive thumbnail fallback', "!!document.querySelector('.row img[hidden]') && getComputedStyle(document.querySelector('.row .story-art')).backgroundImage !== 'none'");
    }
    if (route === 'notes') {
      await send('Emulation.setDeviceMetricsOverride',{width:1280,height:900,deviceScaleFactor:1,mobile:false});
      await wait('notes use the shared desktop page width', `(() => {
        const header = document.querySelector('.section-scene');
        const list = document.querySelector('.note-list');
        const filter = document.querySelector('.filter-bar');
        return header.offsetWidth === 1080 && list.offsetWidth === header.offsetWidth && filter.offsetWidth === header.offsetWidth;
      })()`);
      await wait('sample search illustration', loaded('.note-gallery img[src="assets/note-search.svg"]'));
      await click('.note-entry summary');
      await wait('expanded note uses reading width', "document.querySelector('.note-entry details[open] .note-detail')?.offsetWidth === 720");
      await send('Emulation.setDeviceMetricsOverride',{width:375,height:800,deviceScaleFactor:1,mobile:true});
      await hasWidth('expanded note on mobile');
      await click('.note-entry .note-focus');
      await wait('note reader', "document.querySelector('.note-reader').open");
      await key('Escape','Escape',27);
      await wait('reader dismissed', "!document.querySelector('.note-reader').open");
      assert.equal(await evaluate("document.querySelectorAll('.note-save,[data-favorites]').length"), 0);
    }
    if (route === 'home') {
      const fence = '```';
      const sample = '字'.repeat(100) + ' read'.repeat(50) + '\n![图](assets/example.jpg)\n' +
        fence + 'js\n' + 'const example = 1;\n\n'.repeat(5) + fence;
      const bodies = ['', '字'.repeat(301), 'word '.repeat(201), sample, sample + '\n字',
        '[链接](https://example.com/' + 'path/'.repeat(250) + ')'];
      assert.deepEqual(await evaluate(`${JSON.stringify(bodies)}.map(body => readingMinutes({body}))`), [1, 2, 2, 1, 2, 1]);
      assert(await evaluate("document.querySelector('.story .meta span').offsetWidth > 0"));
      await wait('home links', "!!document.querySelector('.hero a[href=\"#projects\"]') && !!document.querySelector('.story[href^=\"#post/\"]')");
      assert.equal(await evaluate(`[
        [2,28,5,59],[3,1,6,0],[6,1,17,59],[9,1,18,0],[12,1,0,0],[1,1,12,0]
      ].map(([m,d,h,min])=>{
        const {season,period}=lighthouseAt(new Date(2026,m-1,d,h,min),{});
        return season+'-'+period;
      }).join(',')`),'winter-night,spring-day,summer-day,autumn-night,winter-night,winter-day');
      assert.equal(await evaluate("!!document.querySelector('.scene-toggle,#scene-panel')"),false);
      await evaluate("localStorage.setItem('itfetter-lighthouse', JSON.stringify({season:'summer',period:'day'}))");
      await reload();
      await wait('site controls lighthouse', "!!document.querySelector('.hero[data-season]')");
      assert.equal(await evaluate("document.querySelector('.hero').dataset.season"),await evaluate("lighthouseAt(new Date(),{}).season"));
      await evaluate("document.documentElement.dataset.theme = 'dark'");
      await hasWidth('night home');
      assert.equal(await evaluate("[...document.querySelectorAll('.story img')].at(-1).hasAttribute('data-thumbnail')"), true);
      await evaluate("document.querySelector('.story[href=\"#post/local-preview-release-checklist\"]').scrollIntoView({block:'center',behavior:'instant'})");
      await wait('checklist thumbnail loaded', "document.querySelector('.story img[src=\"assets/thumbs/release-checklist.jpg\"]')?.naturalWidth === 320");
      await evaluate("[...document.querySelectorAll('.story img')].at(-1).scrollIntoView({block:'center',behavior:'instant'})");
      await wait('last home thumbnail loads on scroll', "[...document.querySelectorAll('.story img')].at(-1).naturalWidth === 320");
      assert.equal(await evaluate(`(() => {
        const base = {...blogContent.posts[0], title:'发布前清单', summary:'', cover:'', topic:'ai'};
        const host = document.createElement('ul');
        const samples = [{...base,cover:'assets/ai-workflow.jpg'},base,{...base},{...base,title:'周末随笔'}];
        const covers = listCovers(samples);
        host.innerHTML = samples.map(post => latestStory(post,covers.get(post))).join('');
        return Array.from(host.querySelectorAll('li'),li => li.querySelector('img')?.dataset.thumbnail || '-').join(',');
      })()`), 'assets/thumbs/ai-workflow.jpg,assets/thumbs/release-checklist.jpg,assets/thumbs/markdown-preview.jpg,assets/thumbs/first-release.jpg');
      await evaluate("document.querySelector('.story-art').replaceChildren()");
      for (const width of [1280,375]) {
        await send('Emulation.setDeviceMetricsOverride',{width,height:800,deviceScaleFactor:1,mobile:width===375});
        await wait('fallback keeps article alignment at '+width, `(() => {
          const fallback = document.querySelector('.story-art:empty');
          const photo = document.querySelector('.story-art img')?.parentElement;
          return fallback && photo && getComputedStyle(fallback).backgroundImage !== 'none' &&
            fallback.offsetWidth > 0 && fallback.offsetWidth === photo.offsetWidth &&
            fallback.nextElementSibling.offsetLeft === photo.nextElementSibling.offsetLeft;
        })()`);
      }
      await evaluate("delete document.documentElement.dataset.theme");
    }
  }
  console.log('Public routes fit the 375px viewport');
  await evaluate("document.querySelector('#open-search').focus()");
  await click('#open-search');
  await wait('search opened with focus', "document.querySelector('#search').open && document.activeElement.id === 'query'");
  await send('Input.insertText', {text: 'zqx-browser-no-match'});
  await wait('search reports no matches', "!!document.querySelector('#reset-search')");
  await click('#reset-search');
  await wait('clear restores search focus', "document.activeElement.id === 'query' && document.querySelector('#query').value === ''");
  for (const term of ['yl', 'yu览', 'yulan']) {
    await send('Input.insertText', {text: term});
    await wait('pinyin highlights original words', "[...document.querySelectorAll('#results strong mark')].some(m=>m.textContent==='预览')");
    await evaluate("document.querySelector('#query').value = ''");
  }
  await send('Input.insertText', {text: 'markdwn'});
  await wait('typo matches title', "document.querySelector('#results strong mark')?.textContent === 'Markdown'");
  await click('[data-filter="2"]');
  await wait('notes only', "document.querySelector('#results small')?.textContent.includes('笔记')");
  await click('[data-filter="0"]');
  await evaluate("document.querySelector('#query').value = ''");
  const post = await evaluate("fetch('/content.js').then(r => r.text()).then(source => { const match = source.match(/给 Markdown 预览做一次来回检查/); return match?.[0]; })");
  assert.ok(post, 'seed article available');
  await send('Input.insertText', {text: post});
  await wait('search result', "!!document.querySelector('#results [role=option]')");
  await key('ArrowDown', 'ArrowDown', 40);
  await wait('result selected', "!!document.querySelector('#results [aria-selected=true]')");
  await key('Enter', 'Enter', 13);
  await wait('article opened', "location.hash.startsWith('#post/') && !!document.querySelector('#main h1')");
  await hasWidth('article');
  await wait('highlighted code preserves source', `(() => {
    const host = document.createElement('div');
    for (const [text,lang,token] of [
      ['{"name":"<b>","count":2}', 'json', 'key'],
      ['from pathlib import Path\\n\\nprint("中文")', 'python', 'keyword'],
      ['const total = 1;', 'javascript', 'literal']
    ]) {
      host.innerHTML = blogMarkdown.render([{type:'code',text}],true);
      if (host.querySelector('code').textContent !== text || host.querySelector('b') ||
          host.querySelector('pre').dataset.language !== lang || !host.querySelector('.syntax-' + token)) return false;
    }
    return true;
  })()`);
  await wait('discussion shortcut', "!!document.querySelector('.story-header a[href$=\"/comments\"]')");
  await wait('comment status separate from form', "!!document.querySelector('.article-comments > .comment-feedback')");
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
  await reload();
  await wait('theme persists after reload', "!!document.querySelector('#main h1') && document.documentElement.dataset.theme === " + JSON.stringify(theme));
  console.log('Keyboard search, retry from empty results, focus restoration, and theme persistence passed');

  await navigate('/admin');
  await wait('login form', "!!document.querySelector('[name=password]')");
  await evaluate("document.querySelector('[name=username]').value='admin'; document.querySelector('[name=password]').value=" + JSON.stringify(password) + "; document.querySelector('[name=password]').form.requestSubmit()");
  await wait('admin loaded', "!!document.querySelector('#quick-post')");
  await hasWidth('admin overview');
  await click('[data-view=categories]');
  for (const group of ['posts','notes']) {
    await click('[data-group='+group+']');
    const row = '.category-list li[data-index="0"]';
    const openBatch = row+' [data-action=move]';
    const count = () => evaluate('parseInt('+find(row+' small')+'.textContent)');
    const before = await count();
    assert.ok(before >= 2);
    await click(openBatch);
    const batch = '.category-batch ';
    const searchBatch = value => evaluate("(()=>{const q=document.querySelector('.category-batch input[type=search]');q.value="+JSON.stringify(value)+";q.dispatchEvent(new Event('input',{bubbles:true}))})()");
    await searchBatch('impossible-00000');
    assert.equal(await evaluate(find(batch+'[name=all]')+'.disabled'),true);
    await searchBatch(await evaluate(find(batch+'section label span')+'.textContent'));
    await click(batch+'[name=all]');
    await searchBatch('');
    assert.equal(await evaluate("document.querySelectorAll('.category-batch section input:checked').length"),1);
    await click(batch+'[name=all]');
    await click(batch+'.secondary');
    await wait('cancel batch',"!document.querySelector('.category-batch')");
    assert.equal(await count(),before);
    await click(openBatch);
    await click(batch+'section input');
    await click(batch+'section label:nth-child(2) input');
    await evaluate("(()=>{const s=document.querySelector('.category-batch select');s.selectedIndex=1;s.dispatchEvent(new Event('change',{bubbles:true}))})()");
    await click(batch+'.primary');
    await wait('moved batch',"!document.querySelector('.category-batch')");
    assert.equal(await count(),before-2);
    const totals = () => evaluate("Array.from(document.querySelectorAll('.category-list small'),el=>parseInt(el.textContent))");
    const counts = await totals();
    await click('#batch-category');
    const pick = (name,index) => evaluate("(()=>{const s=document.querySelector('.category-batch [name="+name+"]');s.selectedIndex="+index+";s.dispatchEvent(new Event('change',{bubbles:true}))})()");
    for (const index of [1,2]) {
      await pick('origin',index);
      await click(batch+'section label:not([hidden]) input');
    }
    await pick('origin',0);
    await pick('destination',1);
    assert.equal(await evaluate(find(batch+'.primary')+'.textContent'),'确认移动 1 项');
    await pick('destination',3);
    assert.equal(await evaluate(find(batch+'.primary')+'.textContent'),'确认移动 2 项');
    await click(batch+'.batch-summary button');
    assert.equal(await evaluate("document.querySelectorAll('.category-batch section label:not([hidden])').length"),2);
    await click(batch+'.primary');
    await wait('merged categories',"!document.querySelector('.category-batch')");
    assert.deepEqual(await totals(),[counts[0]-1,counts[1]-1,counts[2]+2]);
  }
  await click('[data-view=overview]');
  await wait('overview after batch',"!!document.querySelector('#quick-post')");
  await click('[data-compose=notes]');
  await wait('quick note', "!!document.querySelector('#content-form .note-editor')");
  await hasWidth('quick note');
  assert.deepEqual(await evaluate(`(() => {
    const root = document.createElement('div');
    const table = {type:'table',rows:[['文件','说明'],['A','B']],alignment:['---','---'],widths:[120,184],heights:[0,72],formats:['','','blue.center.middle','']};
    root.innerHTML = blogMarkdown.render([table]);
    const md = blogMarkdown.source(blogMarkdown.fromDocument(root));
    root.innerHTML = blogMarkdown.render(blogMarkdown.blocks(md),true);
    return [root.querySelector('th').style.width,root.querySelector('tbody tr').style.height,root.querySelector('td').textContent,...Object.values(root.querySelector('td').dataset)];
  })()`),['120px','72px','A','blue','center','middle']);
  await evaluate(`(() => {
    const editor = document.querySelector('#note-editor .document-editor');
    editor.innerHTML = '<p><img class="article-image" src="/assets/local-metrics.jpg"></p><p>后文</p>';
    editor.focus();
    editor.querySelector('img').click();
  })()`);
  await key('Enter','Enter',13);
  await send('Input.insertText',{text:'续写'});
  assert.equal(await evaluate("document.querySelector('#note-editor .document-editor p:nth-child(2)').textContent"),'续写');
  await evaluate(`(() => {
    const editor = document.querySelector('#note-editor .document-editor');
    editor.innerHTML = blogMarkdown.render([{type:'table',rows:[['列'],['值']],alignment:['---']}]);
    editor.querySelector('td').dispatchEvent(new PointerEvent('pointermove',{bubbles:true,pointerType:'mouse'}));
  })()`);
  assert.deepEqual(await evaluate("Array.from(document.querySelectorAll('#note-editor [data-axis]'), b=>b.textContent)"),['A','1','2']);
  assert.equal(await evaluate(`(() => {
    const editor = document.querySelector('#note-editor .document-editor');
    const tools = document.querySelector('#note-editor .table-tools');
    editor.querySelector('td').dispatchEvent(new PointerEvent('pointermove',{bubbles:true,pointerType:'mouse'}));
    const visible = !tools.hidden;
    for (const axis of ['column','row']) {
      const label = tools.querySelector('[data-axis=' + axis + ']').getBoundingClientRect();
      const handle = tools.querySelector('[data-resize=' + axis + ']').getBoundingClientRect();
      const column = axis === 'column';
      if (column ? handle.top !== label.top || handle.bottom !== label.bottom
                 : handle.left !== label.left || handle.right !== label.right) {
        throw Error('Table resize handle outside ' + axis + ' rail');
      }
    }
    editor.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,pointerType:'mouse',clientX:innerWidth}));
    return visible && tools.hidden;
  })()`),true);
  await evaluate("document.querySelector('#note-editor td').dispatchEvent(new PointerEvent('pointermove',{bubbles:true,pointerType:'mouse'}))");
  await evaluate(`(() => {
    const table = document.querySelector('#note-editor .document-editor table');
    table.querySelector('td').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerType:'mouse'}));
    table.querySelector('th').dispatchEvent(new MouseEvent('mousemove',{bubbles:true,buttons:1}));
    document.dispatchEvent(new MouseEvent('mouseup'));
  })()`);
  await click('#note-editor .table-format [value=center]');
  assert.equal(await evaluate("document.querySelectorAll('#note-editor table [data-horizontal=center]').length"),2);
  await key('Escape','Escape',27);
  await click('#note-editor [data-table-all]');
  await wait('only table contents selected', "getSelection().toString().trim().split(/\\s+/).join('')==='列值'");
  await key('Escape','Escape',27);
  await evaluate(`(() => {
    const editor = document.querySelector('#note-editor .document-editor');
    editor.dispatchEvent(new MouseEvent('click',{bubbles:true,clientY:Math.ceil(editor.lastElementChild.getBoundingClientRect().bottom)+4}));
  })()`);
  await send('Input.insertText',{text:'表后'});
  assert.equal(await evaluate("document.querySelector('#note-editor .table-scroll + p').textContent"),'表后');
  await evaluate("(() => {const e=document.querySelector('#note-editor .document-editor');e.innerHTML='<p><br></p>';e.dispatchEvent(new Event('input',{bubbles:true}))})()");
  const fence = String.fromCharCode(96).repeat(3);
  await evaluate(`(() => {
    const editor = document.querySelector('#note-editor .document-editor');
    editor.innerHTML = '<pre><code>sample</code></pre>';
    editor.dispatchEvent(new MouseEvent('click',{bubbles:true,clientY:Math.ceil(editor.lastElementChild.getBoundingClientRect().bottom)+4}));
  })()`);
  await send('Input.insertText',{text:'代码后'});
  assert.equal(await evaluate("document.querySelector('#note-editor pre + p').textContent"),'代码后');
  assert.equal(await evaluate("document.querySelector('#note-editor pre').textContent"),'sample');
  await evaluate("(() => {const e=document.querySelector('#note-editor .document-editor');e.innerHTML='<p><br></p>';e.dispatchEvent(new Event('input',{bubbles:true}))})()");
  const sampleCode = fence + '\n{"count": 42}\n' + fence + '\n\n末尾段落';
  const sourceMode = '#note-editor [data-mode=source]';
  const documentMode = '#note-editor [data-mode=document]';
  await click(sourceMode);
  await evaluate("document.querySelector('#note-editor textarea').focus()");
  await send('Input.insertText', {text:sampleCode});
  await click('#note-editor [data-mode=preview]');
  const readWrap = '#note-editor .editor-preview [data-read-wrap]';
  await click(readWrap);
  assert.equal(await evaluate("document.querySelector('#note-editor .code-panel pre.code-wrapped code').textContent"), '{"count": 42}');
  await click(readWrap);
  assert.equal(await evaluate("document.querySelector('#note-editor [data-read-wrap]').getAttribute('aria-pressed')"), 'false');
  await click(documentMode);
  await wait('JSON detected', "document.querySelector('#note-editor .code-language')?.selectedOptions[0].text.includes('JSON')");
  await hasWidth('language menu');
  await evaluate(`(() => {
    const editor = document.querySelector('#note-editor .document-editor');
    editor.focus();
    getSelection().collapse(editor.querySelector('pre code').firstChild, 2);
  })()`);
  for (const whole of [false,true]) {
    for (const type of ['keyDown','keyUp']) {
      await send('Input.dispatchKeyEvent',{type,key:'a',code:'KeyA',windowsVirtualKeyCode:65,modifiers:2});
    }
    const selected = await evaluate('getSelection().toString()');
    assert.equal(await evaluate("document.querySelector('#note-editor .select-all-hint').hidden"), whole);
    if (whole) assert(selected.includes('末尾段落'));
    else assert.equal(selected,'{"count": 42}');
  }
  await click('#note-editor [data-wrap]');
  await wait('code wrapping is visual only', `(() => {
    const pre = document.querySelector('#note-editor .document-editor pre');
    return getComputedStyle(pre).whiteSpace === 'pre-wrap' &&
      pre.innerText === '{"count": 42}' && !!document.querySelector('#note-editor [data-copy-code]');
  })()`);
  await click('#note-editor [data-wrap]');
  await wait('code scrolling restored', "getComputedStyle(document.querySelector('#note-editor .document-editor pre')).whiteSpace === 'pre'");
  for (const choice of ['python','']) {
    await evaluate("(() => { const picker = document.querySelector('#note-editor .code-language'); picker.value = " + JSON.stringify(choice) + "; picker.dispatchEvent(new Event('change',{bubbles:true})); })()");
    await click(sourceMode);
    const expected = fence + choice + sampleCode.slice(3);
    await wait('language saved in Markdown', "document.querySelector('#note-editor textarea').value.trim() === " + JSON.stringify(expected));
    await click(documentMode);
    await wait('restore language', "document.querySelector('#note-editor .code-language')?.value === " + JSON.stringify(choice));
  }
  await click('[data-view=overview]');
  await wait('leave quick note', "document.querySelector('#admin-confirm').open");
  await click('#admin-confirm [value=confirm]');
  await wait('queues', "document.querySelectorAll('.writing-queue').length === 2");
  await click('[data-view=settings]');
  await wait('default page settings', "!!document.querySelector('.home-identity [name=title]')");
  assert.equal(await evaluate("document.querySelectorAll('[data-settings-page]').length"),3);
  assert.ok(await evaluate("document.querySelector('.banner-copy').hidden"));
  const initialName = await evaluate("document.querySelector('.home-identity [name=title]').value");
  const previewDoc = "document.querySelector('.scene-demo iframe').contentDocument";
  await wait('settings loaded', `!!${previewDoc}?.querySelector('.hero[data-season]')`);
  for (const id of ['archive','notes','projects','home']) {
    await click('[data-banner='+id+']');
    const hero = id === 'home' ? '.hero' : '.section-scene[data-section='+id+']';
    await wait(id+' preview', `!!${previewDoc}.querySelector('${hero}')`);
    for (const width of [375,1140]) {
      await evaluate(`(() => {
        const select = document.querySelector('.scene-demo select');
        select.value = '${width}';
        for (const type of ['input','change']) select.dispatchEvent(new Event(type,{bubbles:true}));
      })()`);
      await wait(id+' viewport '+width, `${previewDoc}.defaultView.innerWidth===${width} && ${previewDoc}.documentElement.scrollWidth<=${width}`);
    }
  }
  assert.ok(!await evaluate("document.querySelector('[data-save-status]').textContent.includes('未保存')"));
  await evaluate("(() => { const field=document.querySelector('.home-identity [name=title]'); field.value='A'.repeat(70); field.dispatchEvent(new Event('input',{bubbles:true})); })()");
  await wait('live banner title', "document.querySelector('.scene-demo iframe').contentDocument.querySelector('#welcome')?.textContent === 'A'.repeat(70)");
  await hasWidth('long banner title');
  await evaluate("(() => { const field=document.querySelector('.home-identity [name=title]'); field.value=" + JSON.stringify(initialName) + "; field.dispatchEvent(new Event('input',{bubbles:true})); })()");
  await evaluate("(() => {const field=document.querySelector('[name=cardTitle]'); field.value='侧栏预览'; field.dispatchEvent(new Event('input',{bubbles:true}));})()");
  await wait('live card', "document.querySelector('.home-card-panel .feature h2')?.textContent === '侧栏预览'");
  await click('[data-banner=archive]');
  assert.ok(await evaluate("document.querySelector('.home-card-panel').hidden"));
  await click('[data-banner=home]');
  assert.equal(await evaluate("document.querySelector('[name=cardTitle]').value"),'侧栏预览');
  await hasWidth('admin settings');
  assert.equal(await evaluate("document.querySelectorAll('[data-banner]').length"),5);
  for (const season of ['spring','summer','winter','autumn']) {
    await evaluate(`(() => {
      const form = document.querySelector('.site-settings');
      form.elements.season.value = '${season}';
      form.elements.period.value = 'night';
      form.elements.season.dispatchEvent(new Event('input',{bubbles:true}));
    })()`);
    await wait('admin preview '+season, `(async()=>{
      const preview = document.querySelector('.scene-demo iframe').contentDocument.querySelector('.hero[data-season=${season}][data-period=night]');
      if (!preview) return false;
      const img = new Image();
      img.src = getComputedStyle(preview,'::before').backgroundImage.split('"')[1];
      await img.decode();
      return new URL(img.src).pathname.endsWith('coast-${season}.jpg') && img.naturalWidth===1536;
    })()`);
  }
  await evaluate("document.querySelector('.site-settings [name=motion]').value='off';document.querySelector('.site-settings [name=motion]').dispatchEvent(new Event('input',{bubbles:true}))");
  await wait('motion off in the preview', "getComputedStyle(document.querySelector('.scene-demo iframe').contentDocument.querySelector('.hero .hero-motion'),'::after').animationName === 'none'");
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  assert.equal(await evaluate("!!document.querySelector('[data-preview-play]')"),false);
  await click('.site-settings [type=submit]');
  await wait('motion setting persisted', "fetch('/admin/content').then(r=>r.json()).then(data=>data.settings.motion==='off')");
  await evaluate("document.querySelector('.site-settings [name=motion]').value='always';document.querySelector('.site-settings [name=motion]').dispatchEvent(new Event('input',{bubbles:true}))");
  await wait('preview plays despite reduced motion', "document.querySelector('.scene-demo iframe').contentDocument.querySelector('.hero .hero-motion').getAnimations({subtree:true}).length>0");
  await send('Emulation.setEmulatedMedia',{features:[]});
  await wait('night sweep in admin preview', "getComputedStyle(document.querySelector('.scene-demo iframe').contentDocument.querySelector('.hero .hero-motion'),'::after').animationName === 'lighthouse-sweep'");
  assert.equal(await evaluate(`(() => {
    const preview = document.querySelector('.scene-demo iframe').contentDocument.querySelector('.hero');
    const base = getComputedStyle(preview, '::before');
    return base.opacity === '1' && base.transform === 'none' &&
      !!preview.querySelector('.coast-wave') && !preview.querySelector('.scene-canvas');
  })()`), true, 'Keep the road on the static background while the sea animates');
  await click('.site-settings [type=submit]');
  await wait('scene saved', "document.querySelector('.site-settings [data-save-status]').dataset.state === 'success'");
  for (const period of ['day','night']) {
    await evaluate(`(() => {
      const field = document.querySelector('#banner-panel [name=period]');
      field.value = '${period}';
      field.dispatchEvent(new Event('input',{bubbles:true}));
    })()`);
    await click('[data-banner=about]');
    await wait('about follows home '+period, `!!document.querySelector('.profile-layout iframe')?.contentDocument?.querySelector('.about-hero-card[data-season=autumn][data-period=${period}]')`);
    await click('[data-banner=home]');
  }
  await click('[data-banner=about]');
  await wait('profile', "!!document.querySelector('.profile-layout [name=email]')");
  await evaluate('window.scrollTo(0,0)');
  await wait('about save visible above the fold', `(() => {
    const save = document.querySelector('.site-settings [type=submit]');
    const rect = save.getBoundingClientRect();
    return rect.top >= 0 && rect.bottom <= innerHeight &&
      document.elementFromPoint(rect.x + rect.width/2,rect.y + rect.height/2)?.closest('button') === save;
  })()`);
  await evaluate("(() => {const el=document.querySelector('.profile-layout [name=bannerPeriod]');el.value='day';el.dispatchEvent(new Event('input',{bubbles:true}));})()");
  await wait('independent about day', "!!document.querySelector('.profile-layout iframe').contentDocument.querySelector('.about-hero-card[data-period=day][data-season=autumn]')");
  await evaluate("const heading=document.querySelector('.profile-layout [name=bannerTitle]');heading.value='关于预览';heading.dispatchEvent(new Event('input',{bubbles:true}))");
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  await evaluate("(() => {const el=document.querySelector('.profile-layout [name=bannerMotion]');el.value='inherit';el.dispatchEvent(new Event('input',{bubbles:true}));})()");
  await wait('about inherits always', "!!document.querySelector('.profile-layout iframe').contentDocument.querySelector('.about-hero-card[data-motion=always]')");
  for (const mode of ['always','auto','off']) {
    await evaluate(`(() => {
      const control = document.querySelector('.profile-layout [name=bannerMotion]');
      control.value = '${mode}';
      control.dispatchEvent(new Event('input',{bubbles:true}));
    })()`);
    await wait('about motion '+mode, `(() => {
      const doc = document.querySelector('.profile-layout iframe').contentDocument;
      const hero = doc.querySelector('.about-hero-card');
      const layer = hero.querySelector('.hero-motion');
      return hero.dataset.motion === '${mode}' && ('${mode}' === 'off' ? !layer.childElementCount : '${mode}' === 'auto' ? getComputedStyle(layer).display === 'none' :
        layer.getAnimations({subtree:true}).length > 0 &&
        Number(getComputedStyle(layer).zIndex) > Number(getComputedStyle(hero,'::after').zIndex));
    })()`);
  }
  await send('Emulation.setEmulatedMedia',{features:[]});
  await wait('about live banner', "document.querySelector('.profile-layout iframe').contentDocument.querySelector('h1')?.textContent==='关于预览'");
  await click('[data-banner=projects]');
  await click('[data-banner=about]');
  assert.equal(await evaluate("document.querySelector('.profile-layout [name=bannerTitle]').value"),'关于预览');
  await click('.site-settings [type=submit]');
  await wait('about saved', "document.querySelector('[data-save-status]').dataset.state==='success'");
  assert.ok(await evaluate("!!document.querySelector('[data-settings-page=banners][aria-current]')"));
  await click('[data-banner=projects]');
  await wait('return to projects', "document.querySelector('.scene-demo iframe').contentDocument.querySelector('.section-scene')?.dataset.section==='projects'");
  await click('[data-settings-page=security]');
  await wait('export', "!!document.querySelector('#export-site')");
  await click('[data-settings-page=design]');
  await wait('no API key', "document.querySelector('[data-key-state]').textContent === '未配置'");
  await evaluate("document.querySelector('#design-settings input').value='isolated-cover-test-key';document.querySelector('#design-settings').requestSubmit()");
  await wait('key saved and cleared', "document.querySelector('[data-key-state]').textContent === '已加密保存' && !document.querySelector('#design-settings input').value");
  await wait('secret isolated', `(async () => {
    for (const path of ['/admin/content','/content.js']) {
      const response = await fetch(path);
      if (!response.ok || (await response.text()).includes('isolated-cover-test-key')) return false;
    }
    const request = action => fetch('/admin/cover',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action})}).then(r=>r.json());
    const saved = await request('status');
    if (!saved.configured || JSON.stringify(saved).includes('isolated-cover-test-key')) throw Error('key status');
    return (await request('remove')).configured === false;
  })()`);
  await click('[data-settings-page=banners]');
  await wait('appearance', "!!document.querySelector('.site-settings input[name=title]')");
  await evaluate(`(() => {
    const title = document.querySelector('.site-settings input[name=title]');
    title.value = 'A'.repeat(70);
    title.dispatchEvent(new Event('input', {bubbles:true}));
  })()`);
  await wait('site title dirty', "document.querySelector('.site-settings [data-save-status]').textContent.includes('有未保存')");
  await hasWidth('long site title');
  await click('[data-view=overview]');
  await wait('discard site title', "document.querySelector('#admin-confirm').open");
  await click('#admin-confirm [value=confirm]');
  await wait('overview restored', "!!document.querySelector('#quick-post')");
  for (const section of ['notes', 'projects', 'posts']) {
    await click('[data-view=' + section + ']');
    await wait(section + ' list', "!!document.querySelector('#new-item')");
    await hasWidth(section + ' list');
    await click('#new-item');
    await wait(section + ' editor', "!!document.querySelector('#content-form [name=title]')");
    await hasWidth(section + ' editor');
    if (section !== 'projects') {
      await evaluate("document.querySelector('.publication-settings').open = true");
      assert.equal(await evaluate("document.querySelector('button[value=published]').textContent"), '立即发布');
      assert.equal(await evaluate("!!document.querySelector('[data-schedule-submit]')"), false);
      await click('[data-calendar-toggle]');
      await wait(section + ' schedule opens', "!document.querySelector('#schedule-calendar').hidden");
      await click('#schedule-help');
      await wait(section + ' outside click closes schedule', "document.querySelector('#schedule-calendar').hidden && document.querySelector('[data-calendar-toggle]').getAttribute('aria-expanded') === 'false'");
    }
    if (section === 'posts') {
      const appearance = await evaluate("getComputedStyle(document.querySelector('[name=topic]')).appearance");
      assert.equal(appearance, 'none', 'admin select must suppress native caret');
      await click('[data-calendar-toggle]');
      await wait('schedule calendar opens', "!document.querySelector('#schedule-calendar').hidden");
      await hasWidth('schedule calendar');
      await click('[data-calendar-month="1"]');
      await click('[data-day]:enabled');
      await wait('date keeps time columns open', "!document.querySelector('#schedule-calendar').hidden && document.querySelector('[data-schedule-hour]').getBoundingClientRect().left > document.querySelector('[data-day]').getBoundingClientRect().left");
      await click('[data-schedule-hour] input[value="00"]');
      await click('[data-schedule-minute] input[value="05"]');
      await click('#schedule-help');
      await wait('outside click retains selected time', "document.querySelector('#schedule-calendar').hidden && document.querySelector('[data-calendar-toggle]').textContent.endsWith('00:05')");
      await click('[data-calendar-toggle]');
      await wait('time retained when reopened', "!document.querySelector('#schedule-calendar').hidden && document.querySelector('[data-schedule-minute] :checked').value === '05'");
      await click('[data-calendar-done]');
      await wait('combined time', "document.querySelector('#schedule-calendar').hidden && document.querySelector('[data-calendar-toggle]').textContent.endsWith('00:05')");
      await click('[data-calendar-toggle]');
      await wait('time retained', "document.querySelector('[data-schedule-minute] :checked').value === '05'");
      await key('Escape', 'Escape', 27);
      await wait('Escape closes schedule calendar', "document.querySelector('#schedule-calendar').hidden && document.activeElement?.matches('[data-calendar-toggle]')");
      assert.equal(await evaluate("document.querySelector('button[value=published]').textContent"), '定时发布');
      await click('[data-calendar-clear]');
      await wait('clearing time restores immediate publishing', "document.querySelector('button[value=published]').textContent === '立即发布'");
      await evaluate("document.querySelector('.publication-settings').open = false");
    }
  }
  await evaluate("document.querySelector('[name=title]').focus()");
  await send('Input.insertText', {text: title});
  await pause(1500);
  assert.equal(await evaluate("document.querySelector('#content-form').dataset.itemId"),'');
  await click('#content-form [value=draft]');
  await wait('manual draft enables autosave', "!!document.querySelector('#content-form').dataset.itemId");
  const coverBodies = [];
  const observeCover = ({data}) => {
    const {method,params} = JSON.parse(data);
    if (method === 'Network.requestWillBeSent' && params.request.url.endsWith('/admin/cover')) {
      coverBodies.push(JSON.parse(params.request.postData).body);
    }
  };
  await send('Network.enable');
  socket.addEventListener('message', observeCover);
  await click('#article-editor [data-mode=source]');
  await evaluate("document.querySelector('#article-editor textarea').focus()");
  await send('Input.insertText',{text:'开头' + '文'.repeat(1500) + '中间' + '🌊'.repeat(1500) + '结尾'});
  await click('[data-design]');
  await wait('manual cover changes redraw preview', `(() => {
    const dialog = document.querySelector('.cover-design');
    const canvas = dialog.querySelector('canvas');
    const picks = dialog.querySelectorAll('select');
    if (Array.from(picks, s=>s.options.length).join() !== '8,10,6') return false;
    const ctx = canvas.getContext('2d');
    const signatures = new Set();
    for (const select of picks) {
      const current = select.value;
      select.selectedIndex = (select.selectedIndex+1)%select.length;
      select.dispatchEvent(new Event('change'));
      signatures.add(canvas.toDataURL());
      if (current === select.value || !ctx.getImageData(1,1,1,1).data[3]) return false;
    }
    if (signatures.size !== 3) return false;
    const layouts = dialog.querySelector('[name=layout]');
    signatures.clear();
    for (const option of layouts.options) {
      layouts.value = option.value;
      layouts.dispatchEvent(new Event('change'));
      signatures.add(canvas.toDataURL());
    }
    return signatures.size === layouts.length;
  })()`);
  await click('[data-generate]');
  await wait('missing key guidance', "document.querySelector('.cover-design [role=status]').textContent.includes('站点设置')");
  assert.ok(await evaluate("document.querySelector('.cover-design p').textContent.includes('2,400')"));
  assert.equal(Array.from(coverBodies[0]).length,2400);
  assert.match(coverBodies[0],/^开头.*中间.*结尾$/s);
  await hasWidth('cover designer');
  await click('[data-provider=svg]');
  assert.ok(await evaluate("document.querySelector('[data-use]').disabled && !document.querySelector('.design-empty').hidden"));
  await click('[data-provider=template]');
  assert.ok(await evaluate("!document.querySelector('[data-use]').disabled && !document.querySelector('.cover-design canvas').hidden"));
  await click('.cover-design [data-cancel]');
  assert.equal(await evaluate("document.querySelector('[name=cover]').value"),'');
  await wait('previous designer removed', "!document.querySelector('.cover-design')");
  await evaluate("document.querySelector('#article-editor textarea').select()");
  await send('Input.insertText',{text:''});
  await click('#article-editor [data-mode=document]');
  await click('[data-design]');
  await click('[data-generate]');
  await wait('retry without body', "document.querySelector('.cover-design [role=status]').textContent.includes('站点设置')");
  assert.equal(coverBodies[1],'');
  assert.ok(await evaluate("document.querySelector('.cover-design p').textContent.includes('正文为空')"));
  socket.removeEventListener('message',observeCover);
  await send('Network.disable');
  await click('[data-use]');
  await wait('local cover applied', "document.querySelector('[name=cover]').value.endsWith('.png') && document.querySelector('.post-thumbnail img')?.naturalWidth === 1320");
  await click('[data-cover-remove]');
  await chooseFiles(invalidImage, '.post-cover');
  await wait('cover error', "document.querySelector('[data-cover-status]').dataset.state === 'error'");
  await chooseFiles(path.resolve('assets/first-release.jpg'), '.post-cover');
  const coverUrl = await wait('cover retry', "document.querySelector('[name=cover]').value || false");
  await chooseFiles(invalidImage);
  await wait('upload failure appears in editor', "document.querySelector('[data-editor-status]').dataset.state === 'error'");
  await chooseFiles(path.resolve('assets/markdown-preview.jpg'));
  const allLoaded = (selector, count) => "(() => { const imgs = Array.from(document.querySelectorAll(" + JSON.stringify(selector) + ")); return imgs.length === " + count + " && imgs.every(image => image.complete && image.naturalWidth > 0); })()";
  await wait('uploaded image renders in visual editor', loaded('#article-editor img'));
  await clickEditorImage();
  await wait('clicked image gets selection frame and toolbar', "document.querySelector('#article-editor img.is-selected-image') && !document.querySelector('#article-editor .image-toolbar').hidden");
  await hasWidth('article image selected');
  await click('#article-editor .image-align [data-align=center]');
  await wait('selected image centered', "document.querySelector('#article-editor img.is-selected-image')?.dataset.align === 'center'");
  await clickEditorImage();
  await wait('second click opens image', "document.querySelector('.editor-viewer[open] img')?.naturalWidth > 0");
  await key('Escape', 'Escape', 27);
  await wait('preview restores image selection', "!document.querySelector('.editor-viewer') && document.querySelector('#article-editor img.is-selected-image')");
  await click('#article-editor [data-image-action=alt]');
  await wait('image alt input focused', "document.activeElement.matches('#article-editor [data-image-alt-input]')");
  await send('Input.insertText', {text: '测试配图'});
  await click('#article-editor [data-image-action=save-alt]');
  await wait('image alt saved', "document.querySelector('#article-editor img')?.alt === '测试配图'");
  await key('Escape', 'Escape', 27);
  await wait('Escape clears image selection', "!document.querySelector('#article-editor img.is-selected-image') && document.querySelector('#article-editor .image-toolbar').hidden");
  await click('#article-editor [data-mode=preview]');
  await wait('uploaded image renders in preview', loaded('#article-editor .editor-preview img'));
  const dataQuery = "fetch('/admin/content').then(r=>r.json()).then(data=>data.posts.find(post=>post.title === " + JSON.stringify(title) + " && post.status === 'draft' && post.body.includes('/media/'))?.id)";
  const id = await wait('autosave persisted the draft image', dataQuery);
  await navigate('/admin#posts');
  await reload();
  const edit = '[data-edit="' + id + '"]';
  await wait('saved draft in reloaded list', '!!' + find(edit));
  await click(edit);
  await wait('draft cover restored', loaded('.post-thumbnail img[src="/admin' + coverUrl + '"]'));
  const savedImage = await evaluate("fetch('/admin/content').then(r=>r.json()).then(data=>data.posts.find(post=>post.id === " + JSON.stringify(id) + ").body.match(/\\/media\\/[^)]+/)[0])");
  await wait('saved draft renders same uploaded image', loaded('#article-editor img[src="/admin' + savedImage + '"]'));
  console.log('Mobile editors, upload rejection and retry, decoded image preview, and persisted draft passed');

  await leaveEditorToView('posts');
  await click('#new-item');
  await wait('partial failure post editor', "!!document.querySelector('#article-editor [data-image-upload]')");
  await chooseFiles([path.resolve('assets/markdown-preview.jpg'), invalidImage]);
  await wait('partial upload failure settles', "document.querySelector('#article-editor [data-editor-status]').dataset.state === 'error' && !document.querySelector('#article-editor [data-image-upload]').hasAttribute('aria-disabled')");
  assert.equal(await evaluate("document.querySelectorAll('#article-editor [data-upload-list] [data-upload-state=success]').length"), 1);
  assert.equal(await evaluate("document.querySelectorAll('#article-editor [data-upload-list] [data-upload-state=error]').length"), 1);
  assert.equal(await evaluate("document.querySelector('#article-editor [data-upload-retry]').hidden"), false);
  await wait('partial upload inserted image decodes', allLoaded('#article-editor img', 1));
  await hasWidth('article partial failure');
  await click('#article-editor [data-upload-retry]');
  await wait('permanent invalid retry finishes', "!document.querySelector('#article-editor [data-upload-retry]').hasAttribute('aria-disabled') && document.querySelector('#article-editor [data-editor-status]').dataset.state === 'error'");
  assert.equal(await evaluate("document.querySelectorAll('#article-editor img').length"), 1, 'retrying failed file must not duplicate already inserted image');
  await clickEditorImage();
  await wait('partial upload image selected', "!!document.querySelector('#article-editor img.is-selected-image') && !document.querySelector('#article-editor .image-toolbar').hidden");
  await click('#article-editor [data-image-action=delete]');
  await wait('selected image deleted via toolbar', "document.querySelectorAll('#article-editor img').length === 0");
  await send('Input.dispatchKeyEvent', {type: 'keyDown', key: 'z', code: 'KeyZ', windowsVirtualKeyCode: 90, modifiers: 2});
  await send('Input.dispatchKeyEvent', {type: 'keyUp', key: 'z', code: 'KeyZ', windowsVirtualKeyCode: 90, modifiers: 2});
  await wait('Ctrl+Z restores deleted image', "document.querySelectorAll('#article-editor img').length === 1");

  await leaveEditorToView('posts');
  await click('#new-item');
  await wait('retry recovery post editor', "!!document.querySelector('#article-editor [data-image-upload]')");
  await evaluate(`(() => {
    const originalFetch = window.fetch.bind(window);
    let mediaCall = 0;
    let releaseFirst;
    const firstGate = new Promise(resolve => { releaseFirst = resolve; });
    window.__uploadTest = {
      mediaRequests: 0,
      releaseFirst: () => releaseFirst(),
      restore: () => { window.fetch = originalFetch; delete window.__uploadTest; }
    };
    window.fetch = async (input, init) => {
      const target = typeof input === 'string' ? input : input?.url || '';
      if (target === '/admin/media' && init?.method === 'POST') {
        window.__uploadTest.mediaRequests += 1;
        mediaCall += 1;
        if (mediaCall === 1) {
          await firstGate;
          return originalFetch(input, init);
        }
        if (mediaCall === 2) {
          throw new TypeError('Failed to fetch');
        }
      }
      return originalFetch(input, init);
    };
  })()`);
  try {
    await chooseFiles([path.resolve('assets/markdown-preview.jpg'), path.resolve('assets/ai-workflow.jpg')]);
    await wait('upload shows pending state', "document.querySelector('#article-editor [data-editor-status]').dataset.state === 'pending' && document.querySelector('#article-editor [data-image-upload]').getAttribute('aria-disabled') === 'true'");
    await hasWidth('article uploading');
    await click('#article-editor [data-image-upload]');
    await wait('duplicate upload action gives feedback', "document.querySelector('#article-editor [data-editor-status]').textContent.includes('请等待')");
    assert.equal(await evaluate('window.__uploadTest.mediaRequests'), 2, 'duplicate click during upload must not start new requests');
    await evaluate('window.__uploadTest.releaseFirst()');
    await wait('transient partial failure settles', "document.querySelector('#article-editor [data-editor-status]').dataset.state === 'error' && !document.querySelector('#article-editor [data-image-upload]').hasAttribute('aria-disabled')");
    await wait('first image decodes before retry', allLoaded('#article-editor img', 1));
    assert.equal(await evaluate("document.querySelectorAll('#article-editor [data-upload-list] [data-upload-state=success]').length"), 1);
    assert.equal(await evaluate("document.querySelectorAll('#article-editor [data-upload-list] [data-upload-state=error]').length"), 1);
    await evaluate('window.__uploadTest.mediaRequests = 0');
    await click('#article-editor [data-upload-retry]');
    await wait('retry succeeds for failed file only', "document.querySelector('#article-editor [data-editor-status]').dataset.state === 'success'");
    assert.equal(await evaluate('window.__uploadTest.mediaRequests'), 1, 'retry must upload only the failed file');
    await wait('both distinct images decode after retry', allLoaded('#article-editor img', 2));
    assert.equal(await evaluate("new Set(Array.from(document.querySelectorAll('#article-editor img')).map(i => i.getAttribute('src'))).size"), 2);
    assert.equal(await evaluate("document.querySelector('#article-editor [data-upload-retry]').hidden"), true);
    await hasWidth('article retry recovery');
  } finally {
    await evaluate('window.__uploadTest?.restore()');
  }

  await leaveEditorToView('notes');
  await click('#new-item');
  await wait('note editor for paste upload', "!!document.querySelector('#note-editor .document-editor')");
  await evaluate(`(() => {
    const editor=document.querySelector('.document-editor');
    editor.focus();
    editor.innerHTML='<p><br></p>';
    getSelection().collapse(editor.firstChild,0);
    const data=new DataTransfer();
    data.setData('text/plain','1. 打开 Ventoy 官网\\n2. 选择 U 盘\\n3. 检查两个选项\\n    • 分区类型：GPT\\n    • 安全启动支持\\n        5. 检查设置\\n4. 点击安装');
    data.setData('text/html','<ul><li>打开 <a href="https://example.org">Ventoy 官网</a></li><li>选择 <code>U 盘</code></li><li><p>检查两个选项</p><ul><li><strong>分区类型</strong>：GPT</li><li>安全启动支持<ol start="5"><li>检查设置</li></ol></li></ul></li><li>点击安装</li></ul>');
    editor.dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:data}));
  })()`);
  for (const [html,plain,expected] of [
    ['<ul><li>打开 <a href="https://www.ventoy.net/">官网</a></li><li>运行 <strong><code>程序</code></strong></li><li>选项<ul><li>分区</li><li>启动</li></ul></li><li>点击<strong>安装</strong></li></ul>',
      '1. 打开 [官网](https://www.ventoy.net/)\n2. 运行 **`程序`**\n3. 选项  &#x20;\n   - 分区\n   - 启动\n4. 点击**安装**',
      '1. 打开 [官网](https://www.ventoy.net/)\n2. 运行 **`程序`**\n3. 选项\n    - 分区\n    - 启动\n4. 点击**安装**'],
    ['<ul><li>甲</li><li>乙</li></ul>','• 甲\n• 乙','- 甲\n- 乙'],
    ['<ul><li>甲</li><li>乙</li></ul>','1. 其他标题\n• 甲\n• 乙','- 甲\n- 乙'],
    ['<ul style="list-style-type: decimal"><li>甲</li><li>乙</li></ul>','','1. 甲\n2. 乙'],
    ['<ul><li>甲</li><li>乙</li><li>丙</li></ul>','3. 甲\n\t• 乙\n4. 丙','3. 甲\n    - 乙\n4. 丙'],
    ['<ol start="5"><li>甲</li></ol>','','5. 甲'],
    ['<ul><li data-list="ordered">甲</li><li data-list="ordered">乙</li></ul>','','1. 甲\n2. 乙']
  ]) {
    assert.equal(await evaluate('blogMarkdown.source(blogMarkdown.clipboardBlocks('+JSON.stringify(html)+','+JSON.stringify(plain)+'))'),expected);
  }
  const tree = root => `(() => {
    const ol=document.querySelector('${root} ol');
    return ol?.children.length===4 && ol.lastElementChild.textContent==='点击安装' &&
      ol.querySelectorAll('li').length===7 && !!ol.querySelector('li:nth-child(3)>ul>li>strong') &&
      ol.querySelector('ul ol')?.start===5 && !!ol.querySelector('a') && !!ol.querySelector('code');
  })()`;
  assert.ok(await evaluate(tree('.document-editor')));
  await evaluate("getSelection().collapse(document.querySelector('.document-editor ol>li:nth-child(2)').firstChild,1)");
  await key('Tab','Tab',9);
  assert.ok(await evaluate("!!document.querySelector('.document-editor ol>li:first-child>ol')"));
  for (const type of ['keyDown','keyUp']) await send('Input.dispatchKeyEvent',{type,key:'Tab',code:'Tab',windowsVirtualKeyCode:9,modifiers:8});
  assert.ok(await evaluate(tree('.document-editor')));
  assert.equal(await evaluate(`blogMarkdown.source(blogMarkdown.clipboardBlocks('<li>甲<ul><li>乙</li></ul></li><li>丙</li>', '3. 甲\\n    - 乙\\n4. 丙'))`),'3. 甲\n    - 乙\n4. 丙');
  assert.equal(await evaluate(`blogMarkdown.source(blogMarkdown.blocks('3. 甲\\n    - 乙\\n    - 丙\\n4. 丁'))`),'3. 甲\n    - 乙\n    - 丙\n4. 丁');

  await evaluate(`(() => {
    const editor = document.querySelector('#note-editor .document-editor');
    editor.focus();
    const transfer = new DataTransfer();
    editor.innerHTML = '<p><br></p><p><br></p><p><br></p>';
    getSelection().collapse(editor.children[1],0);
    transfer.setData('text/html','<h2>粘贴标题</h2>');
    editor.dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:transfer}));
    if (!editor.querySelector('p + h2 + p')) throw Error('Pasting a heading removed adjacent blank paragraphs');
    editor.innerHTML = '<p><br></p>';
    getSelection().collapse(editor.firstChild,0);
    transfer.setData('text/html','<p><strong>重点</strong> <a href="https://example.com/">参考</a></p><pre><code>sample</code></pre>');
    editor.dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:transfer}));
    getSelection().collapse(editor.querySelector('code').firstChild,6);
  })()`);
  await wait('code menu ready', "!!document.querySelector('#note-editor .block-menu:not([hidden])')");
  await click('#note-editor .block-menu summary');
  await click('#note-editor .block-menu [data-type=p]');
  await send('Input.insertText',{text:'正文'});
  await wait('typing after code conversion uses body text', "Array.from(document.querySelectorAll('#note-editor p')).some(p=>p.textContent==='sample正文' && !p.querySelector('code'))");
  assert.equal(await evaluate(`blogMarkdown.clipboardBlocks('<p>段首<br>续行</p>', '段首\\n续行')[0].text`), '段首\n续行');
  await click('#note-editor .document-editor a');
  await click('[data-link-edit]');
  await evaluate(`(() => {
    const form = document.querySelector('.editor-link-panel form');
    form.elements.address.value = 'javascript:test';
    form.requestSubmit();
    if (form.querySelector('[role=alert]').hidden) throw Error('Invalid link was not rejected');
    form.elements.address.value = 'https://example.com/docs?a=1&b=2';
    form.elements.caption.value = '参考资料';
    form.requestSubmit();
  })()`);
  const noteTitle = 'Cloud note paste image test';
  await evaluate("document.querySelector('#content-form [name=title]').focus()");
  await send('Input.insertText', {text: noteTitle});
  await evaluate("document.querySelector('#content-form [name=text]').focus()");
  await send('Input.insertText', {text: 'Note upload summary'});
  await evaluate("document.querySelector('#content-form .publication-settings').open = true; document.querySelector('#content-form [name=kind]').focus()");
  await evaluate("document.querySelector('#content-form [name=kind]').selectedIndex = 0");
  const noteImageBase64 = (await readFile(path.resolve('assets/local-metrics.jpg'))).toString('base64');
  await evaluate(`(() => {
    const bytes = Uint8Array.from(atob(${JSON.stringify(noteImageBase64)}), ch => ch.charCodeAt(0));
    const file = new File([bytes], 'local-metrics.jpg', {type: 'image/jpeg'});
    const transfer = new DataTransfer();
    transfer.items.add(file);
    const editor = document.querySelector('#note-editor .document-editor');
    editor.focus();
    editor.dispatchEvent(new ClipboardEvent('paste', {bubbles: true, cancelable: true, clipboardData: transfer}));
  })()`);
  await wait('pasted note image decodes in visual editor', allLoaded('#note-editor img', 1));
  await wait('note paste upload status succeeds', "document.querySelector('#note-editor [data-editor-status]').dataset.state === 'success'");
  await hasWidth('note image upload');
  await click('#note-editor [data-mode=preview]');
  await wait('pasted note image decodes in preview', allLoaded('#note-editor .editor-preview img', 1));
  await click('#content-form .admin-save button[type=submit]');
  const noteId = await wait('note saved with image', "fetch('/admin/content').then(r=>r.json()).then(data=>data.notes.find(note=>note.title === " + JSON.stringify(noteTitle) + " && note.detail.includes('/media/'))?.id)");
  await navigate('/admin#notes');
  await reload();
  const editNote = '[data-edit="' + noteId + '"]';
  await wait('saved note in reloaded list', '!!' + find(editNote));
  await click(editNote);
  const savedNoteImage = await evaluate("fetch('/admin/content').then(r=>r.json()).then(data=>data.notes.find(note=>note.id === " + JSON.stringify(noteId) + ").detail.match(/\\/media\\/[^)]+/)[0])");
  await wait('pasted link and bold survive reload', "document.querySelector('#note-editor strong') && document.querySelector('#note-editor a[href=\"https://example.com/docs?a=1&b=2\"]')?.textContent==='参考资料'");
  await wait('saved note renders same uploaded image', loaded('#note-editor img[src="/admin' + savedNoteImage + '"]'));
  await click('#note-editor [data-mode=preview]');
  await wait('saved note preview renders same uploaded image', loaded('#note-editor .editor-preview img[src="/admin' + savedNoteImage + '"]'));
  await evaluate("document.querySelector('#content-form .publication-settings').open = true");
  assert.equal(await evaluate("!!document.querySelector('#content-form select[name=status]')"), false);
  const noteState = state => "document.querySelector('[data-note-status]').textContent === " + JSON.stringify(state);
  const publicNote = "fetch('/content.js').then(r => r.text()).then(script => script.includes(" + JSON.stringify(noteTitle) + "))";
  await wait('saved note remains draft', noteState('草稿'));
  assert.equal(await evaluate(publicNote), false);
  await click('#content-form button[value=published]');
  await wait('note publish asks for confirmation', "document.querySelector('#admin-confirm').open");
  await key('Escape', 'Escape', 27);
  await wait('note publish cancelled', "!document.querySelector('#admin-confirm').open");
  assert.equal(await evaluate(publicNote), false);
  await click('#content-form button[value=published]');
  await wait('note publish confirmation reopens', "document.querySelector('#admin-confirm').open");
  await click('#admin-confirm [value=confirm]');
  await wait('published note shows read-only status', noteState('已发布'));
  await evaluate("document.querySelector('#content-form [name=text]').focus()");
  await send('Input.insertText',{text:'private-revision'});
  await click('#content-form [value=draft]');
  await wait('published note has private draft', "document.querySelector('[data-save-status]').textContent.includes('自动保存已开启')");
  await evaluate("document.querySelector('#content-form [name=text]').focus()");
  await send('Input.insertText',{text:'auto-revision'});
  await wait('note revision autosaved', "document.querySelector('[data-save-status]').textContent.includes('草稿已自动保存')");
  assert.ok(await evaluate("fetch('/admin/content').then(r=>r.json()).then(d=>d.notes.some(n=>n.draft?.text.includes('auto-revision')))"));
  assert.equal(await evaluate("fetch('/content.js').then(r=>r.text()).then(s=>s.includes('private-revision') || s.includes('auto-revision'))"),false);
  assert.equal(await evaluate(publicNote), true);
  await hasWidth('published note actions');
  await click('#withdraw-post');
  await wait('note withdrawal asks for confirmation', "document.querySelector('#admin-confirm').open");
  await click('#admin-confirm [value=confirm]');
  await wait('withdrawn note returns to draft', noteState('草稿'));
  assert.equal(await evaluate(publicNote), false);
  for (const [section, itemId] of [['notes',noteId],['posts',id]]) {
    if (section === 'posts') {
      await navigate('/admin?bottom-publish#posts');
      const draft = '[data-edit="' + itemId + '"]';
      await wait('post draft listed', '!!' + find(draft));
      await click(draft);
    }
    const persisted = "fetch('/admin/content').then(r=>r.json()).then(data=>data[" + JSON.stringify(section) + "].find(item=>item.id===" + JSON.stringify(itemId) + ").scheduledAt || null)";
    await wait(section + ' has the immediate action', "document.querySelector('button[value=published]')?.textContent === '立即发布'");
    await evaluate("document.querySelector('.publication-settings').open = true");
    await click('[data-calendar-toggle]');
    await click('[data-calendar-month="1"]');
    await click('[data-day]:enabled');
    await click('[data-schedule-hour] input[value="09"]');
    await click('[data-schedule-minute] input[value="30"]');
    await click('[data-calendar-done]');
    assert.equal(await evaluate(persisted), null);
    await wait(section + ' has the scheduled action', "document.querySelector('button[value=published]').textContent === '定时发布'");
    await click('button[value=published]');
    await wait(section + ' requests schedule confirmation', "document.querySelector('#admin-confirm').open && document.querySelector('#confirm-heading').textContent === '确认定时发布？'");
    assert.equal(await evaluate(persisted), null);
    await click('#admin-confirm [value=confirm]');
    await wait(section + ' persists the selected time', '(' + persisted + ').then(value=>value?.endsWith("09:30"))');
    await wait(section + ' can cancel the saved schedule', "!document.querySelector('[data-schedule-cancel]').hidden");
    await hasWidth(section + ' scheduled action');
    await click('[data-schedule-cancel]');
    await wait(section + ' requests cancellation confirmation', "document.querySelector('#admin-confirm').open");
    await click('#admin-confirm [value=confirm]');
    await wait(section + ' restores the immediate action', "document.querySelector('button[value=published]').textContent === '立即发布'");
    assert.equal(await evaluate(persisted), null);
  }
  await navigate('/#home');
  await wait('administrator selection overrides old browser preference', "!!document.querySelector('.hero[data-season=autumn][data-period=night]')");
  assert.equal(await evaluate(`(async () => {
    const id = ${JSON.stringify(id)};
    const data = await fetch('/admin/content').then(response => response.json());
    const item = data.posts.find(post => post.id === id);
    const response = await fetch('/admin/content', {
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({collection:'posts',id,item:{...item,status:'published',body:'# 开始\\n\\n## 说明\\n\\n## 操作\\n\\n# 结束\\n\\n### 调试\\n\\n#### 本地服务\\n\\n##### 常见问题\\n\\n###### 检查清单\\n\\n'+item.body}})
    });
    return response.ok;
  })()`), true);
  await navigate('/?image-preview#post/' + id);
  await wait('published body image preview loads', loaded('.article-image-original img[src="' + savedImage + '?size=preview"]'));
  assert.equal(await evaluate("document.querySelector('.article-image-original').getAttribute('href')"), savedImage);
  assert.equal(await evaluate("document.querySelector('.article-image-original').target"), '_blank');
  assert.equal(await evaluate("document.querySelector('.article-image-original').dataset.align"), 'center');
  const sizes = await evaluate("Array.from({length:6},(_,i)=>parseFloat(getComputedStyle(document.querySelector('#article-body [data-heading-level=\"'+(i+1)+'\"]')).fontSize))");
  assert.ok(sizes.every((size,i)=>!i || size < sizes[i-1]),'Body heading sizes must decrease at every level');
  for (const toc of ['nav.toc','.toc-inline']) {
    assert.deepEqual(await evaluate("Array.from(document.querySelectorAll('" + toc + " .toc-index'), n=>n.textContent).slice(0,4)"),['1.','1.1','1.2','2.']);
    assert.ok(await evaluate("document.querySelectorAll('" + toc + " li a')[2].hash.endsWith('/3')"));
  }
  await hasWidth('published image preview');
  console.log('Upload recovery and note draft, publish confirmation, and withdrawal passed');
}

async function main() {
  const directory = await mkdtemp(path.join(tmpdir(), 'blog-browser-'));
  const invalidImage = path.join(directory, 'not-an-image.png');
  await writeFile(invalidImage, 'Invalid image used to check upload recovery.');
  const master = path.join(directory, 'test-master');
  await writeFile(master, require('node:crypto').randomBytes(32));
  const server = spawn(pythonBin, ['-B', 'server.py', '--port', '18391'], {
    env: {...process.env, BLOG_DATA_DIR: directory, BLOG_COVER_MASTER_FILE: master, BLOG_PREVIEW_PASSWORD: password},
    stdio: 'inherit'
  });
  const chrome = spawn(chromeBin, [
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
