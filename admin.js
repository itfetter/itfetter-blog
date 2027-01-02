(() => {
  const page = document.querySelector('#admin-page');
  const feedback = document.querySelector('#admin-status');
  const confirmation = document.querySelector('#admin-confirm');
  const {escape, blocks:parseMarkdown, source:markdownSource, render:renderReading, fromDocument:readDocument, clipboardBlocks, coverImage, inkColors, highlightColors, schemeColor} = window.blogMarkdown;
  const renderMarkdown = (...args) => renderReading(...args).replaceAll('src="/media/','src="/admin/media/');
  const imageFormats = 'image/png,image/jpeg,image/webp,image/gif';
  const labels = {posts:'文章',notes:'笔记',projects:'项目'};
  const types = {p:'正文',h1:'一级标题',h2:'二级标题',h3:'三级标题',h4:'四级标题',h5:'五级标题',h6:'六级标题',ol:'有序列表',ul:'无序列表',quote:'引用',code:'代码块',table:'插入表格',callout:'高亮块'};
  const blockMarks = {p:'T',div:'T',quote:'❝',code:'‹›',table:'▦',callout:'<span class="callout-mark" aria-hidden="true"></span>'};
  const blockIcon = type => type === 'ul' || type === 'ol' ?
    `<span class="list-mark" aria-hidden="true">${[1,2,3].map(number => `<span><i>${type === 'ol' ? number : '•'}</i></span>`).join('')}</span>` :
    blockMarks[type] || escape(type.toUpperCase());
  const colorLabels = {gray:'灰色',red:'红色',orange:'橙色',yellow:'黄色',green:'绿色',blue:'蓝色',purple:'紫色'};
  const swatches = (kind,colors,label) => [['default',''],...Object.entries(colors)].map(([name,value]) => {
    const title = `${label}：${colorLabels[name] || (kind === 'ink' ? '默认' : '无')}`;
    return `<button type="button" class="color-swatch" data-color-kind="${kind}" data-color="${name}" aria-label="${title}" title="${title}"${value ? ` style="--swatch:${schemeColor(value)}"` : ''}>${kind === 'ink' ? 'A' : ''}</button>`;
  }).join('');
  const fieldLabel = (label, required) => required ? `<span>${label} <span class="required-mark" aria-hidden="true">*</span></span>` : label;
  const input = (name, label, value, limit, type = 'text', required = true, placeholder = '') => `<label class="admin-field">${fieldLabel(label,required)}<input name="${name}" type="${type}" value="${escape(value || '')}" maxlength="${limit}"${placeholder ? ` placeholder="${escape(placeholder)}"` : ''}${required ? ' required' : ''}></label>`;
  const textarea = (name, label, value, limit, required = true, placeholder = '') => `<label class="admin-field">${fieldLabel(label,required)}<textarea name="${name}" maxlength="${limit}"${placeholder ? ` placeholder="${escape(placeholder)}"` : ''}${required ? ' required' : ''}>${escape(value || '')}</textarea></label>`;
  const select = (name, label, options, selected) => `<label class="admin-field">${label}<select name="${name}">${options.map(([value,text]) => `<option value="${escape(value)}"${value === selected ? ' selected' : ''}>${escape(text)}</option>`).join('')}</select></label>`;
  let data;
  const motionOptions = [['auto','自动 · 跟随系统'],['always','始终开启'],['off','关闭']];
  const childMotion = value => value === 'inherit' ? value : bannerMotion(value || 'off');
  function sceneFields(values, home = false) {
    const inherit = home ? [] : [['inherit','跟随首页']];
    const fallback = home ? 'auto' : 'inherit';
    return select(home ? 'season' : 'bannerSeason','季节',[...inherit,['auto','自动 · 跟随月份'],['spring','春季'],['summer','夏季'],['autumn','秋季'],['winter','冬季']],values.season || fallback)
      + select(home ? 'period' : 'bannerPeriod','昼夜',[...inherit,['auto','自动 · 跟随时间'],['day','白天'],['night','夜晚']],values.period || fallback)
      + select(home ? 'motion' : 'bannerMotion','场景动效',[...inherit,...motionOptions],home ? bannerMotion(values.motion) : childMotion(values.motion));
  }
  const settingsPages = {banners:'页面设置',design:'AI 封面',security:'安全与导出'};
  const requestedView = location.hash === '#settings' ? 'banners' : location.hash.slice(1);
  let view = Object.hasOwn(labels,requestedView) || [...Object.keys(settingsPages),'about','categories','logs'].includes(requestedView) ? requestedView : 'overview';
  let dirty = false;
  let busy = false;
  let editorEvents;
  const listFilters = {};

  function confirmAction(title, detail, action, destructive = false) {
    confirmation.querySelector('h2').textContent = title;
    confirmation.querySelector('p').textContent = detail;
    const button = confirmation.querySelector('[value=confirm]');
    button.textContent = action;
    button.className = destructive ? 'danger-button' : 'primary';
    confirmation.returnValue = '';
    confirmation.showModal();
    return new Promise(resolve => {
      confirmation.addEventListener('close', () => resolve(confirmation.returnValue === 'confirm'), {once:true});
    });
  }

  async function api(change, endpoint = '/admin/content') {
    let response;
    try {
      response = await fetch(endpoint, change === undefined ? {} : {
        method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(change),
      });
    } catch {
      throw new Error('连接失败，请重试。');
    }
    if (response.status === 401) {
      location.assign('/admin');
      throw new Error('登录已过期，请重新登录。');
    }
    const payload = await response.json().catch(() => { throw new Error('服务暂时无法响应，请重试。'); });
    if (!response.ok) throw new Error(payload.error || '操作失败，请重试。');
    return payload;
  }

  function notify(message, error = false) {
    feedback.textContent = message;
    feedback.dataset.error = String(error);
  }

  function showStatus(element, text, state = 'idle') {
    element.textContent = text;
    element.dataset.state = state;
  }

  async function uploadImage(file) {
    if (!file.size) throw new Error('图片文件为空，请选择有效图片。');
    if (file.size > 8 * 1024 * 1024) throw new Error('每张图片最大 8 MB。');
    const response = await fetch('/admin/media',{method:'POST',body:file}).catch(() => {
      throw new Error('连接失败，请重试。');
    });
    if (response.status === 413) throw new Error('图片超过上传大小限制。');
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result.url) throw new Error(result.error || '图片上传失败，请重试。');
    return result.url;
  }

  async function switchView(next) {
    if (busy || (dirty && !await confirmAction('离开编辑页？','尚未保存的改动会丢失。','离开'))) return false;
    if (next === 'settings') next = 'banners';
    view = next;
    const fragment = next === 'overview' ? '' : `#${next}`;
    history.replaceState(history.state,'',`${location.pathname}${location.search}${fragment}`);
    dirty = false;
    notify('');
    render();
    return true;
  }

  function download(name, text, mimeType) {
    const url = URL.createObjectURL(new Blob([text], {type:mimeType}));
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const logButton = document.querySelector('[data-view="logs"]');
  const seenKey = 'itfetter-last-seen-alert';
  let seenAlert;
  function updateAlert(latest) {
    try { seenAlert = localStorage.getItem(seenKey); } catch {}
    const unread = Boolean(latest && latest !== seenAlert);
    logButton.classList.toggle('has-alert', unread);
    logButton.setAttribute('aria-label', unread ? '系统日志，有新的警告或错误' : '系统日志');
  }

  let checkingAlerts = false;
  async function checkAlerts() {
    if (document.hidden || checkingAlerts) return;
    checkingAlerts = true;
    const previous = seenAlert;
    try {
      const response = await fetch('/admin/logs?format=alert');
      if (!response.ok) return;
      const {latest} = await response.json();
      if (previous === seenAlert) updateAlert(latest);
    } catch { /* 下次轮询重试，保留已有提醒。 */ }
    finally { checkingAlerts = false; }
  }

  function systemLogs() {
    page.innerHTML = `<div class="admin-page-head"><div><h2>系统日志</h2><p>最近 1,000 条请求 · 北京时间</p></div><button class="secondary" id="log-refresh">刷新</button></div>
      <section class="log-panel"><form class="log-tools">
      <label>关键词<input name="term" type="search" placeholder="接口、IP、来源或版本"></label>
      <label>级别<select name="level"><option value="">全部级别</option><option>警告与错误</option><option>错误</option><option>警告</option><option>信息</option></select></label>
      <label>模块<select name="module"><option value="">全部模块</option></select></label>
      <label>身份<select name="actor"><option value="">全部身份</option><option>管理员</option><option>未登录</option><option>访客</option><option>未记录</option></select></label>
      <label>追踪编号<input name="trace" placeholder="请求编号或操作编号"></label>
      <label>起始日期<input type="date" name="start"></label><label>结束日期<input type="date" name="end"></label>
      <div><button class="admin-back" type="reset">重置</button><button class="primary">查询</button></div></form>
      <p role="status"></p><div class="log-grid log-head"><span>时间</span><span>级别</span><span>请求与摘要</span><span>身份</span><span>状态 / 耗时</span></div><div class="log-list"></div><button class="secondary" hidden>加载更多</button></section>`;
    const panel = page.querySelector('.log-panel');
    const form=panel.querySelector('form'), fields=form.elements;
    const status=panel.querySelector('p'),list=panel.querySelector('.log-list'),more=panel.lastElementChild;
    const refresh = page.querySelector('#log-refresh');
    const clock = new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai',dateStyle:'short',timeStyle:'medium'});
    const names = {button:'点击按钮',submit:'提交表单',status:'读取状态',view:'浏览文章',like:'点赞',unlike:'取消点赞',comment:'发表评论',reply:'回复评论',save:'保存',withdraw:'撤回',schedule:'定时发布',generate:'生成封面',delete:'删除'};
    let rows, limit;
    function show(append=false) {
      if (!rows) return;
      limit = append ? limit+50 : 50;
      const f=Object.fromEntries(new FormData(form));
      if(f.end && f.start>f.end){status.textContent='起始日期不能晚于结束日期';list.replaceChildren();more.hidden=true;return}
      const matches=rows.filter(r=>(!f.level || f.level.includes(r.level)) &&
        (!f.module || r.module===f.module) && (!f.actor || r.actor===f.actor) &&
        (!f.trace.trim() || [r.id,r.clickId].includes(f.trace.trim())) &&
        r.when.slice(0,10)>=f.start && (!f.end || r.when.slice(0,10)<=f.end) &&
        r.search.includes(f.term.trim().toLowerCase()));
      status.textContent = rows.length ? `匹配 ${matches.length} 条 · 异常 ${matches.filter(r=>r.failed).length} 条 · 耗时 ≥ 1 秒 ${matches.filter(r=>r.ms>=1000).length} 条` : '暂无日志';
      more.hidden=matches.length<=limit;
      list.innerHTML=matches.slice(0,limit).map(r=>{
        const info = [['请求编号',r.id],['摘要',r.label],['认证原因',r.authReason],['来源 IP',r.ip],['地址来源',r.ipSource],['请求来源',r.source],['User-Agent',r.userAgent],['部署版本',r.version],['模块',r.module],['调用位置',r.frames?.join('\n')],['操作编号',r.clickId],['页面',r.page],['上一页',r.previous],['内容',r.collection],['内容编号',r.contentId],['操作',r.action],['目标状态',r.targetStatus],['异常',r.clientError || r.exception],['错误消息',r.message],['出错位置',r.location || (r.script && [r.script,r.line,r.column].filter(Boolean).join(':'))],['关联接口',r.endpoint],['请求头',r.headers],['响应类型',r.responseType],['响应字节',r.responseBytes],['返回摘要',r.error || r.result],['浏览器',r.browser],['设备',r.device]];
        return `<details><summary class="log-grid"><time>${escape(r.when)}</time><b data-level="${r.level}">${r.level}</b><span><code>${escape(r.method+' '+r.path)}</code><br>${escape(r.label)}</span><span>${escape(r.actor)}</span><small>${r.status} · ${r.ms} ms</small></summary><dl>${info.filter(([,v])=>v!=null && JSON.stringify(v)!=='{}').map(([k,v])=>'<dt>'+k+'</dt><dd>'+escape(typeof v==='object'?JSON.stringify(v,null,2):String(v))+'</dd>').join('')}</dl>
          ${r.clickId?'<button class="admin-back" data-related="'+escape(r.clickId)+'">查看同次操作</button>':''}</details>`;
      }).join('') || (rows.length?'没有匹配的记录，请调整条件。':'');
    }
    form.onsubmit=e=>{e.preventDefault();show()};
    form.onreset=()=>queueMicrotask(()=>show());
    list.onclick=e=>{if(e.target.dataset.related){form.reset();fields.trace.value=e.target.dataset.related;form.scrollIntoView({block:'center'})}};
    more.onclick=()=>show(true);
    refresh.onclick=async()=>{
      refresh.disabled=true;
      status.textContent='正在读取日志…';
      try {
        const data=await api(undefined,'/admin/logs?format=json');
        rows=data.map(r=>{
          const level=r.level;
          const module=({'/api/client-error':'前端异常','/api/post-stats':'文章互动','/api/comments':'评论','/admin/cover':'封面','/admin/media':'上传','/media/*':'图片','/admin/content':'内容管理'})[r.path] || '后台登录';
          const actor=r.actor || '未记录';
          const label=[module,names[r.action] || r.action,r.authReason || r.error || (r.clientError==='resource' ? (r.script || '资源')+' 加载失败' : r.clientError) || r.exception].filter(Boolean).join(' · ');
          const when=clock.format(new Date(r.time));
          return {...r,level,module,actor,label,when,failed:level!=='信息',search:(JSON.stringify(r)+label+when).toLowerCase()};
        });
        if (!refresh.isConnected) return;
        const selected=fields.module.value;
        fields.module.length=1;
        for(const name of new Set(rows.map(r=>r.module))) fields.module.add(new Option(name,name,false,name===selected));
        show();
        if (document.hidden) return;
        seenAlert = rows.find(row => row.failed)?.id || '';
        try { localStorage.setItem(seenKey, seenAlert); } catch {}
        updateAlert(seenAlert);
      } catch(error) {status.textContent=error.message}
      finally {refresh.disabled=false}
    };
    refresh.click();
  }

  function render() {
    editorEvents?.abort();
    const settingsTab = view === 'about' ? 'banners' : view;
    document.querySelectorAll('[data-view]').forEach(button => {
      if (button.dataset.view === (Object.hasOwn(settingsPages,settingsTab) ? 'settings' : view)) button.setAttribute('aria-current','page');
      else button.removeAttribute('aria-current');
    });
    if (view === 'logs') return systemLogs();
    if (view === 'categories') return categories();
    if (Object.hasOwn(settingsPages,settingsTab)) {
      ({banners:settingsForm,about:settingsForm,design:designPage,security:securityPage})[view]();
      page.insertAdjacentHTML('afterbegin',`<div class="admin-page-head settings-head"><h2>站点设置</h2>
        <nav aria-label="站点设置">${Object.entries(settingsPages).map(([key,label])=>
          `<button type="button" data-settings-page="${key}"${key===settingsTab?' aria-current="page"':''}>${label}</button>`).join('')}</nav></div>`);
      page.querySelectorAll('[data-settings-page]').forEach(button=>button.onclick=async()=>{
        const next=button.dataset.settingsPage;
        if (next!==settingsTab && await switchView(next)) page.querySelector('.settings-head [aria-current]')?.focus({preventScroll:true});
      });
    } else if (view === 'overview') {
      page.innerHTML = `<div class="admin-page-head"><div><h2>写作台</h2><p>${escape(data.settings.author)} · ${escape(data.settings.title)}</p></div><div class="compose-actions"><button type="button" class="secondary" data-compose="notes">写笔记</button><button type="button" class="primary" id="quick-post" data-compose="posts">新建文章</button></div></div>
        <div class="admin-metrics">${Object.entries(labels).map(([key,label]) => `<button type="button" class="admin-metric" data-open="${key}"><strong>${data[key].filter(item => item.status === 'published').length}</strong><span>已发布${label}</span><small>${data[key].filter(item => !item.scheduledAt && (item.status === 'draft' || item.draft)).length} 条草稿</small></button>`).join('')}</div>
        ${writingQueues()}
        <div class="studio-links"><a href="/" target="_blank" rel="noopener">查看博客 ↗</a><button type="button" class="admin-back" data-open="settings">编辑站点设置</button></div>`;
      page.querySelectorAll('[data-compose]').forEach(button => button.addEventListener('click', async () => {
        const {compose,entry} = button.dataset;
        if (await switchView(compose)) openEditor(data[compose].find(item => item.id === entry));
      }));
      page.querySelectorAll('[data-open]').forEach(button => button.addEventListener('click', () => switchView(button.dataset.open)));
    } else {
      contentList();
    }
  }

  function writingQueues() {
    const entries = Object.keys(labels).flatMap(key => data[key].map(item => ({key,item})));
    const drafts = entries.filter(({item}) => !item.scheduledAt && (item.status === 'draft' || item.draft));
    const plans = entries.filter(({item}) => item.scheduledAt)
      .sort((a,b) => a.item.scheduledAt.localeCompare(b.item.scheduledAt));
    function queue(title, list, empty) {
      return `<section class="writing-queue"><h3>${title} <span>${list.length}</span></h3>
        ${list.length ? list.map(({key,item}) => `<button type="button" data-compose="${key}" data-entry="${escape(item.id)}">
          <span><strong>${escape((item.draft || item).title)}</strong><small>${labels[key]} · ${item.scheduledAt ? escape(item.scheduledAt.replace('T',' ')) + ' 北京时间' : item.draft ? '未发布修订' : '草稿'}</small></span>
          <span aria-hidden="true">→</span></button>`).join('') : `<p>${empty}</p>`}
      </section>`;
    }
    return `<div class="writing-queues">${queue('继续写作', drafts, '保存的草稿会出现在这里。')}${queue('定时发布', plans, '暂无待发布内容。')}</div>`;
  }

  const categoryOptions = group => group === 'posts' ? Object.entries(data.topics) : data.noteKinds.map(k => [k,k]);
  const categoryField = group => group === 'posts' ? 'topic' : 'kind';
  function inCategory(item, field, key) {
    return item[field] === key || item.draft?.[field] === key;
  }

  function categoryDialog(group, action, done, key, name, count) {
    const removing = action === 'delete';
    const dialog = document.createElement('dialog');
    dialog.className = 'category-dialog';
    dialog.setAttribute('aria-labelledby','category-title');
    const title = {add:'新建',rename:'重命名',delete:'删除'}[action] + labels[group] + '分类';
    dialog.innerHTML = `<form><h2 id="category-title">${title}</h2>
      ${removing ? `<p>确定删除「${escape(name)}」？</p>${count ?
        select('target',`将 ${count} 条内容（含草稿）移至`,[['','请选择分类'],...categoryOptions(group).filter(([k])=>k!==key)]) : ''}` :
        input('name','分类名称',name,40)}
      <span role="alert"></span><footer><button type="button" class="secondary">取消</button>
      <button class="primary">${removing ? count ? '迁移并删除' : '确认删除' : '保存'}</button></footer></form>`;
    document.body.append(dialog);
    const form = dialog.querySelector('form');
    if (form.elements.target) form.elements.target.required = true;
    form.querySelector('.secondary').onclick = () => dialog.close();
    dialog.onclose = () => dialog.remove();
    form.onsubmit = async event => {
      event.preventDefault();
      const submit = form.querySelector('.primary');
      if (submit.disabled) return;
      submit.disabled = true;
      const values = Object.fromEntries(new FormData(form));
      try {
        data = await api({collection:'categories',group,action,key,...values});
        dialog.close();
        delete listFilters[group];
        done(categoryOptions(group).find(([,label])=>label===values.name?.trim())?.[0]);
      } catch (error) {
        form.querySelector('[role=alert]').textContent = error.message;
        submit.disabled = false;
      }
    };
    dialog.showModal();
    form.elements.name?.select();
  }

  function moveCategoryItems(group, key, name) {
    const field = categoryField(group);
    const across = key === undefined;
    const names = new Map(categoryOptions(group));
    const items = data[group].flatMap(item => {
      const keys = new Set([item[field], item.draft?.[field]]);
      return [...keys].filter(k => names.has(k) && (across || k === key)).map(k => ({item,source:k}));
    });
    const options = categoryOptions(group).filter(([id]) => id !== key);
    const dialog = document.createElement('dialog');
    dialog.className = 'category-dialog category-batch';
    dialog.setAttribute('aria-labelledby','batch-title');
    dialog.innerHTML = `<form>
      <h2 id="batch-title">${across ? '批量修改' + labels[group] + '分类' : '移动' + labels[group] + ' · ' + escape(name)}</h2>
      <div class="batch-filters">
      ${across ? select('origin','当前分类',[['','全部分类'],...options]) : ''}
      ${input('query','按标题搜索','',200,'search',false,'输入标题关键词')}</div>
      <div class="batch-items">
        <div class="batch-summary"><label><input type="checkbox" name="all"><span>全选结果</span></label>
          ${across ? '<button type="button" aria-pressed="false">仅看已选</button>' : ''}<output></output></div>
        <section>${items.map(({item,source:key}) => {
          const live = item[field] === key;
          const draft = item.draft?.[field] === key;
          const status = !live ? '仅草稿' : item.scheduledAt ? '待发布' : item.status === 'draft' ? '草稿' :
            draft ? '已发布及草稿' : item.draft ? '仅已发布版' : '已发布';
          return `<label><input type="checkbox"><span>${escape((live ? item.title : item.draft.title) || '未命名')}</span><small>${across ? escape(names.get(key)) + ' · ' : ''}${status}</small></label>`;
        }).join('')}<p hidden>没有匹配的内容，请调整筛选条件。</p></section>
      </div>
      ${select('destination','移至分类',[['','请选择目标分类'],...options])}
      <small>已发布内容会立即更新。${across ? '已在目标分类的内容会跳过。' : ''}不会发布草稿。</small>
      <span role="alert" hidden></span>
      <footer><button type="button" class="secondary">取消</button><button class="primary" disabled>确认移动</button></footer>
    </form>`;
    document.body.append(dialog);
    const form = dialog.querySelector('form');
    const {query,all,destination,origin} = form.elements;
    const boxes = [...form.querySelectorAll('section input')];
    const submit = form.querySelector('.primary');
    const cancel = form.querySelector('.secondary');
    const error = form.querySelector('[role=alert]');
    const review = form.querySelector('.batch-summary button');
    const visible = () => boxes.filter(box => !box.parentElement.hidden);
    const selected = () => items.filter((row,i) => boxes[i].checked && row.source !== destination.value);
    function update() {
      const shown = visible();
      const checked = shown.filter(box => box.checked).length;
      const count = boxes.filter(box => box.checked).length;
      all.disabled = !shown.length;
      all.checked = checked > 0 && checked === shown.length;
      all.indeterminate = checked > 0 && checked < shown.length;
      form.querySelector('output').textContent = `已选 ${count} / ${items.length}`;
      form.querySelector('section p').hidden = !!shown.length;
      const moving = selected().length;
      submit.disabled = !moving || !destination.value;
      submit.textContent = destination.value && count ? (moving ? `确认移动 ${moving} 项` : '已在目标分类') : '确认移动';
    }
    function filterItems() {
      const keyword = query.value.trim().toLowerCase();
      const reviewing = review?.getAttribute('aria-pressed') === 'true';
      boxes.forEach((box,i) => {
        const {item,source} = items[i];
        box.parentElement.hidden = reviewing ? !box.checked : (origin?.value && origin.value !== source) || ![item,item.draft].some(v => v?.[field] === source && (v.title || '').toLowerCase().includes(keyword));
      });
      form.querySelector('section p').textContent = reviewing ? '没有已选内容，点击「返回列表」继续选择。' : '没有匹配的内容，请调整筛选条件。';
      update();
    }
    query.oninput = filterItems;
    if (review) review.onclick = () => {
      const reviewing = review.getAttribute('aria-pressed') !== 'true';
      review.setAttribute('aria-pressed',String(reviewing));
      review.textContent = reviewing ? '返回列表' : '仅看已选';
      query.disabled = origin.disabled = reviewing;
      filterItems();
    };
    form.onchange = event => {
      if (event.target === all) visible().forEach(box => box.checked = all.checked);
      filterItems();
    };
    cancel.onclick = () => dialog.close();
    dialog.onclose = () => dialog.remove();
    dialog.oncancel = event => { if (form.inert) event.preventDefault(); };
    form.onsubmit = async event => {
      event.preventDefault();
      if (submit.disabled || form.inert) return;
      const rows = selected();
      const grouped = new Map();
      for (const {item,source} of rows) {
        if (!grouped.has(source)) grouped.set(source,[]);
        grouped.get(source).push(item.id);
      }
      const sources = Array.from(grouped,([key,ids]) => ({key,ids}));
      const target = destination.value;
      form.inert = true;
      submit.textContent = '移动中…';
      try {
        data = await api({collection:'categories',group,action:'move',target,sources});
        dialog.close();
        categories(group);
        notify(`已移动 ${rows.length} 项至「${options.find(([id]) => id === target)[1]}」`);
      } catch (err) {
        error.textContent = err.message;
        error.hidden = false;
        form.inert = false;
        update();
      }
    };
    update();
    dialog.showModal();
  }

  function categories(group = 'posts') {
    const options = categoryOptions(group);
    const field = categoryField(group);
    const counts = options.map(([key])=>data[group].filter(item=>inCategory(item,field,key)).length);
    page.innerHTML = `<div class="admin-page-head"><h2>分类管理</h2><div class="compose-actions">
      <button class="secondary" id="add-category">＋ 新建分类</button>
      <button class="primary" id="batch-category" ${!data[group].length || options.length<2?'disabled':''}>批量改分类</button></div></div>
      <div class="category-tabs">${['posts','notes'].map(g=>`<button data-group="${g}" aria-pressed="${g===group}">${labels[g]}分类</button>`).join('')}</div>
      <ol class="category-list">${options.map(([,name],i)=>`<li data-index="${i}">
      <span class="category-grip" draggable="true" title="拖动排序">⠿</span>
      <strong>${escape(name)}</strong><small>${counts[i]} ${group==='posts'?'篇':'条'}</small>
      <div><button data-move="-1" aria-label="上移" ${i?'':'disabled'}>↑</button><button data-move="1" aria-label="下移" ${i===options.length-1?'disabled':''}>↓</button>
      <button data-action="move" ${!counts[i] || options.length===1?'disabled':''}>移动${labels[group]}</button><button data-action="rename">编辑</button><button data-action="delete" ${options.length===1?'disabled':''}>删除</button></div></li>`).join('')}</ol>`;
    const refresh = () => categories(group);
    page.querySelector('#batch-category').onclick = () => moveCategoryItems(group);
    page.querySelector('#add-category').onclick = () => categoryDialog(group,'add',refresh);
    page.querySelectorAll('[data-group]').forEach(b=>b.onclick=()=>{ notify(''); categories(b.dataset.group); });
    const list = page.querySelector('.category-list');
    let source;
    async function move(from,to) {
      if (from===to || list.inert) return;
      const order = options.map(([key])=>key);
      order.splice(to,0,...order.splice(from,1));
      list.inert = true;
      try {
        data = await api({collection:'categories',group,action:'order',order});
        if (list.isConnected) refresh();
      } catch (error) { notify(error.message,true); }
      finally { list.inert = false; }
    }
    for (const row of list.children) {
      const i = Number(row.dataset.index);
      row.ondragstart = e => { source=i; e.dataTransfer.setData('text/plain',options[i][1]); };
      row.ondragend = () => { source=undefined; };
      row.ondragover = e => { if (source!==undefined) { e.preventDefault(); row.classList.add('drop'); } };
      row.ondragleave = () => row.classList.remove('drop');
      row.ondrop = e => {
        e.preventDefault();
        row.classList.remove('drop');
        if (source!==undefined) move(source,i);
      };
      row.onclick = e => {
        const b = e.target.closest('button');
        if (!b) return;
        if (b.dataset.move) move(i,i+Number(b.dataset.move));
        else if (b.dataset.action === 'move') moveCategoryItems(group,...options[i]);
        else categoryDialog(group,b.dataset.action,refresh,...options[i],counts[i]);
      };
    }
  }

  function contentList() {
    const label = labels[view];
    const statuses = [['','全部'],['published','已发布'],['draft','草稿']];
    if (view !== 'projects') statuses.push(['scheduled','待发布']);
    if (view === 'posts' || view === 'notes') statuses.push(['revision','有草稿']);
    page.innerHTML = `<div class="admin-page-head"><div><h2>${label}</h2><p>管理已发布内容和草稿。</p></div><button type="button" class="primary" id="new-item">新建${label}</button></div>
      <div class="admin-list"><div class="admin-filters"><label class="admin-query"><span>搜索${label}</span><input type="search" id="item-query" placeholder="输入标题关键词"></label>
      ${view==='projects'?'':select('categoryFilter','分类',[['','全部分类'],...categoryOptions(view)],listFilters[view]?.category)}
      <fieldset id="item-status"><legend>发布状态</legend><div>${statuses.map(([value,name]) => `<label><input type="radio" name="item-status" value="${value}"${value === (listFilters[view]?.status || '') ? ' checked' : ''}><span>${name}</span></label>`).join('')}</div></fieldset><p class="admin-action-status" id="list-result" role="status"></p><p class="subtle" id="item-count" role="status"></p></div><div id="item-rows"></div></div>`;
    const query = page.querySelector('#item-query');
    const state = page.querySelector('#item-status');
    const category = page.querySelector('[name=categoryFilter]');
    category?.addEventListener('change',refresh);
    const rows = page.querySelector('#item-rows');
    const result = page.querySelector('#list-result');
    if (listFilters[view]) {
      query.value = listFilters[view].query;
    }
    function articleMetrics(id) {
      const engagement = data.engagement?.[id];
      return `<small class="admin-article-stats"><span>浏览 ${engagement?.views ?? 0}</span><span>评论 ${data.comments?.[id]?.length ?? 0}</span><span>点赞 ${engagement?.likes.length ?? 0}</span></small>`;
    }
    function refresh() {
      const filter = state.querySelector(':checked').value;
      listFilters[view] = {query:query.value,status:filter,category:category?.value};
      const keyword = query.value.trim().toLowerCase();
      const visible = data[view].filter(item => (!category?.value || inCategory(item,categoryField(view),category.value)) && (!filter || (item.scheduledAt ? 'scheduled' : item.status) === filter || (filter === 'revision' && item.draft)) && [item.title,item.draft?.title].some(title => title?.toLowerCase().includes(keyword)));
      page.querySelector('#item-count').textContent = `共 ${visible.length} 条`;
      rows.innerHTML = visible.length ? `<ul>${[...visible].sort((a,b) => (b.date || '').localeCompare(a.date || '')).map(item => `<li><div><button type="button" class="admin-item-title" data-edit="${item.id}">${escape(item.title)}</button><small>${escape(item.scheduledAt ? item.scheduledAt.replace('T',' ') + ' 北京时间' : item.date || item.kind || '')}${item.topic ? ` · ${escape(data.topics[item.topic])}` : ''}</small>${view === 'posts' ? articleMetrics(item.id) : ''}</div><div class="admin-states"><span class="admin-state ${item.status}">${item.scheduledAt ? '待发布' : item.status === 'published' ? '已发布' : '草稿'}</span>${item.draft ? '<span class="admin-state">有草稿</span>' : ''}</div><div class="admin-row-actions"><button type="button" data-edit="${item.id}" aria-label="编辑 ${escape(item.title)}">编辑</button>${view === 'posts' && item.status === 'published' ? `<a href="/#post/${item.id}" target="_blank" rel="noopener">查看</a>` : ''}<button type="button" data-delete="${item.id}" aria-label="删除 ${escape(item.title)}">删除</button></div></li>`).join('')}</ul>` : `<div class="admin-empty"><p>${query.value || filter || category?.value ? '没有符合条件的内容。' : `还没有${label}。`}</p>${query.value || filter || category?.value ? '<button type="button" class="secondary" id="reset-items">清除筛选</button>' : ''}</div>`;
    }
    query.addEventListener('input',refresh);
    state.addEventListener('change',refresh);
    page.querySelector('#new-item').addEventListener('click', () => openEditor());
    rows.addEventListener('click', async event => {
      const button = event.target.closest('button');
      if (!button || busy) return;
      if (button.id === 'reset-items') {
        query.value = '';
        if (category) category.value = '';
        state.querySelector('input[value=""]').checked = true;
        query.focus();
        refresh();
      } else if (button.dataset.edit) openEditor(data[view].find(item => item.id === button.dataset.edit));
      else if (button.dataset.delete) {
        const item = data[view].find(item => item.id === button.dataset.delete);
        if (await confirmAction(`删除${label}？`,`「${item.title}」将从后台和前台移除。`,'确认删除',true)) {
          const nextRow = button.closest('li').nextElementSibling || button.closest('li').previousElementSibling;
          const nextId = nextRow?.querySelector('[data-edit]').dataset.edit;
          await save({collection:view,id:item.id,item:null},{
            pending:'正在删除…', message:`已删除「${item.title}」。`, status:result, buttons:[button],
            onSaved() {
              refresh();
              ([...rows.querySelectorAll('[data-edit]')].find(button => button.dataset.edit === nextId) || query).focus({preventScroll:true});
            }
          });
        }
      }
    });
    refresh();
  }

  async function save(change, {pending,message,status,form,buttons = [],onSaved}) {
    if (busy) return;
    busy = true;
    const wasDirty = dirty;
    if (form) dirty = false;
    buttons.forEach(button => button.setAttribute('aria-disabled','true'));
    showStatus(status,pending,'pending');
    try {
      data = await api(change);
      const feedback = onSaved?.() || status;
      showStatus(feedback,dirty && form ? `${message}有新的改动待保存。` : message,'success');
    } catch (error) {
      if (form) dirty ||= wasDirty;
      showStatus(status,error.message,'error');
    } finally {
      busy = false;
      buttons.forEach(button => button.removeAttribute('aria-disabled'));
    }
  }

  function trackForm(form, onChange = () => { dirty = true; }) {
    form.addEventListener('input',onChange);
    form.addEventListener('change',onChange);
  }

  function saveBar(buttons, initial = '') {
    return `<div class="admin-save"><p class="admin-action-status" data-save-status role="status">${initial}</p><div class="admin-save-buttons">${buttons}</div></div>`;
  }

  const coverApi = data => api(data, '/admin/cover');

  function bindDesignSettings() {
    const form = page.querySelector('#design-settings');
    const key = form.elements.token;
    const remove = form.querySelector('[data-key-remove]');
    const status = form.querySelector('[role=status]');
    async function update(action) {
      const controls = form.querySelector('fieldset');
      controls.disabled = true;
      showStatus(status, action === 'status' ? '正在读取…' : '正在保存…','pending');
      try {
        const {configured,source,persistent} = await coverApi(action === 'save' ? {action,key:key.value.trim()} : {action});
        key.value = '';
        remove.hidden = !['encrypted','session'].includes(source);
        form.querySelector('[data-key-storage]').textContent = persistent ? '密钥在服务器加密保存，重新登录后仍可使用。' : '当前环境仅支持本次登录。';
        form.querySelector('[data-key-state]').textContent = source === 'encrypted' ? '已加密保存' : source === 'file' ? '服务器已配置' : configured ? '本次登录已配置' : '未配置';
        form.querySelector('[type=submit]').textContent = configured ? '更新密钥' : '保存密钥';
        showStatus(status, action === 'status' ? '' : action === 'save' ? '已保存，生成时验证密钥。' : '已移除后台保存的密钥。','success');
      } catch (error) {
        showStatus(status,error.message,'error');
      } finally {
        controls.disabled = false;
      }
    }
    form.onsubmit = event => { event.preventDefault(); update('save'); };
    remove.onclick = () => { if (confirm('移除后台保存的密钥？已有封面会保留。')) update('remove'); };
    update('status');
  }

  function coverExcerpt(markdown) {
    const chars = Array.from(markdown);
    if (chars.length <= 2400) return chars.join('');
    const middle = Math.floor(chars.length / 2);
    return [chars.slice(0,798),chars.slice(middle-399,middle+399),chars.slice(-798)]
      .map(part => part.join('')).join('\n…\n');
  }

  function openDesigner(form, setCover, readBody) {
    const title = form.elements.title.value.trim();
    if (!title) {
      showStatus(form.querySelector('[data-cover-status]'),'请先填写文章标题。','error');
      form.elements.title.focus();
      return;
    }
    const dialog = document.createElement('dialog');
    dialog.className = 'cover-design';
    const markdown = readBody().trim();
    const body = coverExcerpt(markdown);
    const scope = !body ? '正文为空，本次不发送正文。' : body === markdown
      ? '包含当前完整正文（含未保存的修改）。'
      : '正文仅取开头、中间和结尾，共 2,400 字符。';
    const studio = window.coverStudio;
    let design = studio.suggest(title);
    const choices = (name, caption, values) => select(name,caption,Object.entries(values),design[name]);
    dialog.setAttribute('aria-labelledby','design-title');
    dialog.innerHTML = `<header><h3 id="design-title">设计封面</h3><button type="button" class="admin-back" data-close>关闭</button></header>
      <div class="design-modes" role="group" aria-label="设计模式">
        <button type="button" data-provider="template" aria-pressed="true">智能模板</button>
        <button type="button" data-provider="svg" aria-pressed="false">AI 自由设计</button>
      </div>
      <div class="design-body">
      <div class="design-empty" hidden><strong>用文章内容绘制 SVG</strong><span>可指定画面风格，或让 DeepSeek 自由构图</span></div>
      <canvas width="1320" height="800" aria-label="封面效果预览"></canvas>
      <div class="design-options">
        ${choices('theme','插画',studio.themes)}
        ${choices('layout','版式',studio.layouts)}
        ${choices('palette','配色',studio.palettes)}
      </div>
      <label class="admin-field">补充要求（选填）<input maxlength="200" placeholder="例如，深色版式，突出智能芯片"></label>
      <p>生成时将向 DeepSeek 发送标题、摘要和补充要求，按用量计费。${scope}</p>
      </div><div role="status" class="admin-action-status">切换插画、版式和配色可免费预览。</div>
      <footer><button class="secondary" data-cancel>取消</button><button class="secondary" data-generate>智能选版</button><button class="primary" data-use>使用封面</button></footer>`;
    document.body.append(dialog);
    const canvas = dialog.querySelector('canvas');
    const status = dialog.querySelector('[role=status]');
    const generate = dialog.querySelector('[data-generate]');
    const use = dialog.querySelector('[data-use]');
    const close = dialog.querySelector('[data-close]');
    const cancel = dialog.querySelector('[data-cancel]');
    cancel.onclick = close.onclick = () => dialog.close();
    dialog.onclick = event => {
      if (event.target !== dialog || close.disabled) return;
      const box = dialog.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
    };
    dialog.onclose = () => dialog.remove();
    dialog.oncancel = event => { if (close.disabled) event.preventDefault(); };
    const modes = dialog.querySelectorAll('[data-provider]');
    const hint = dialog.querySelector('input');
    const options = dialog.querySelectorAll('select');
    const controls = [...options,...modes,hint];
    const empty = dialog.querySelector('.design-empty');
    let free = false;
    let artwork = null;
    function preview() {
      empty.hidden = !free || !!artwork;
      canvas.hidden = free && !artwork;
      use.hidden = use.disabled = canvas.hidden;
      generate.className = canvas.hidden ? 'primary' : 'secondary';
      dialog.querySelector('.design-options').hidden = free;
      hint.placeholder = free ? '例如，深蓝夜空与卫星' : '例如，深色版式，突出智能芯片';
      generate.textContent = free ? (artwork ? '重新绘制' : '生成 SVG') : '智能选版';
      if (free) {
        if (artwork) {
          const ctx = canvas.getContext('2d');
          ctx.clearRect(0,0,canvas.width,canvas.height);
          ctx.drawImage(artwork,0,0);
        }
        return;
      }

      for (const option of options) option.value = design[option.name];
      studio.draw(canvas,title,data.settings.title,design);
    }
    for (const mode of modes) mode.onclick = () => {
      free = mode.dataset.provider === 'svg';
      for (const button of modes) button.setAttribute('aria-pressed',String(mode === button));
      preview();
      dialog.querySelector('.design-body').scrollTop = 0;
      showStatus(status,free ? '自由绘制通常更慢，消耗更多 Token。' : '切换插画、版式和配色可免费预览。');
    };
    for (const option of options) option.onchange = () => {
      design[option.name] = option.value;
      if (option.name === 'theme') design.label = studio.themes[design.theme];
      preview();
      showStatus(status,'预览已更新，未调用 AI。');
    };
    preview();
    generate.onclick = async () => {
      generate.disabled = use.disabled = true;
      for (const option of controls) option.disabled = true;
      showStatus(status,free ? 'DeepSeek 正在绘制，请稍候…' : '正在生成封面…','pending');
      try {
        const result = await coverApi({action:'generate',provider:free ? 'svg' : 'template',title,
          summary:form.elements.summary.value,body,hint:hint.value.trim()});
        if (!dialog.open) return;
        if (free) {
          const image = new Image();
          image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(result.svg);
          try { await image.decode(); }
          catch { throw new Error('封面无法显示，请重新生成。'); }
          if (!dialog.open) return;
          artwork = image;
        } else design = result.design;
        preview();
        dialog.querySelector('.design-body').scrollTop = 0;
        showStatus(status,'已生成，点击「使用封面」替换当前封面。','success');
      } catch (error) {
        showStatus(status,error.message + ' 预览保持不变。','error');
      } finally {
        for (const option of controls) option.disabled = false;
        generate.disabled = false;
        use.disabled = free && !artwork;
      }
    };
    use.onclick = async () => {
      for (const option of controls) option.disabled = true;
      cancel.disabled = close.disabled = generate.disabled = use.disabled = true;
      showStatus(status,'正在保存封面…','pending');
      try {
        const blob = await new Promise(resolve => canvas.toBlob(resolve));
        const url = await uploadImage(blob);
        setCover(url, title);
        dialog.close();
        showStatus(form.querySelector('[data-cover-status]'),'已使用新封面。','success');
      } catch (error) {
        showStatus(status,error.message,'error');
      } finally {
        for (const option of controls) option.disabled = false;
        cancel.disabled = close.disabled = generate.disabled = use.disabled = false;
      }
    };
    dialog.showModal();
  }

  function bindCoverUpload(form,field,readBody) {
    const trigger = form.querySelector('[data-cover-upload]');
    const picker = form.querySelector('[data-cover-file]');
    const result = form.querySelector('[data-cover-status]');
    const remove = form.querySelector('[data-cover-remove]');
    function setCover(url, alt = '') {
      if (field.name === 'cover') form.elements.coverAlt.value = alt;
      field.value = url;
      field.dispatchEvent(new Event('input',{bubbles:true}));
      trigger.textContent = field.name === 'cover' ? (url ? '更换封面' : '上传封面') : (url ? '更换图片' : '上传图片');
      remove.hidden = !url;
    }
    const design = form.querySelector('[data-design]');
    if (design) design.onclick = () => openDesigner(form,setCover,readBody);
    trigger.onclick = () => picker.click();
    remove.onclick = () => {
      setCover('');
      showStatus(result,'图片已移除。','success');
      trigger.focus();
    };
    picker.onchange = async () => {
      const file = picker.files[0];
      if (!file) return;
      picker.value = '';
      trigger.disabled = true;
      if (design) design.disabled = true;
      remove.disabled = true;
      showStatus(result,'正在上传图片…','pending');
      try {
        setCover(await uploadImage(file));
        showStatus(result,'图片已添加。','success');
      } catch (error) {
        showStatus(result,error.message,'error');
      } finally {
        trigger.disabled = false;
        if (design) design.disabled = false;
        remove.disabled = false;
      }
    };
    return trigger;
  }

  function openEditor(entry = {}, focus = true) {
    editorEvents?.abort();
    const collection = view;
    const isPost = collection === 'posts';
    const isNote = collection === 'notes';
    const hasPublishActions = isPost || isNote;
    const item = entry.draft || entry;
    let itemId = entry.id || '';
    let published = entry.status === 'published';
    const status = select('status','发布状态', [['draft','草稿'],['published','已发布']], item.status || 'draft');
    const date = '<div class="admin-field">首次发布日期<span class="subtle" data-publication-date></span></div>';
    const kind = input('kind','项目进度',item.kind,40,'text',true,'例如：持续更新中、已归档');
    const field = categoryField(collection);
    const picker = !hasPublishActions ? '' : select(field,labels[collection]+'分类',[...categoryOptions(collection),['','＋ 新建分类']],item[field] || categoryOptions(collection)[0][0]);
    const isProject = collection === 'projects';
    let scheduledAt = entry.scheduledAt || null;
    const scheduleSettings = `<div class="schedule-settings" data-schedule-settings${entry.status === 'published' ? ' hidden' : ''}>
      <fieldset class="schedule-picker" aria-describedby="schedule-help schedule-error">
        <legend>计划发布时间（北京时间）</legend>
        <div class="schedule-date-actions"><button type="button" class="secondary schedule-date" data-calendar-toggle aria-expanded="false" aria-controls="schedule-calendar">选择日期和时间</button><button type="button" class="admin-back" data-calendar-clear hidden>清除时间</button></div>
        <div id="schedule-calendar" class="schedule-calendar" hidden>
          <div class="schedule-dates">
          <div class="schedule-month"><button type="button" class="secondary" data-calendar-month="-1" aria-label="上个月">‹</button><strong aria-live="polite"></strong><button type="button" class="secondary" data-calendar-month="1" aria-label="下个月">›</button></div>
          <div class="schedule-days" aria-hidden="true">${[...'一二三四五六日'].map(day => `<span>${day}</span>`).join('')}</div>
          <div class="schedule-days" data-calendar-days role="group" aria-label="选择日期"></div>
          </div>
          <div class="time-column" role="group" aria-label="小时"><span>小时</span><div data-schedule-hour></div></div>
          <div class="time-column" role="group" aria-label="分钟"><span>分钟</span><div data-schedule-minute></div></div>
          <div class="schedule-footer"><span data-schedule-value aria-live="polite"></span><button type="button" class="primary" data-calendar-done>完成</button></div>
        </div>
      </fieldset>
      <p id="schedule-help">选好时间后，点击底部「定时发布」提交。最早可安排在一小时后，服务器恢复运行后会补发错过的计划。</p>
      <p id="schedule-error" class="form-error" role="status" hidden></p>
      <div class="schedule-actions"><button type="button" class="secondary" data-schedule-cancel hidden>取消定时发布</button></div>
    </div>`;
    const linkedPosts = [...(item.posts ?? (item.post ? [item.post] : []))];
    const fields = isPost ? `${picker}${date}` : isNote ? `${picker}${date}<div class="admin-field">发布状态<span class="subtle" data-note-status></span></div>` : `${kind}${status}`;
    const noteFields = isNote ? `<div class="document-header">${input('title','笔记标题',item.title,150,'text',true,'输入笔记标题')}
      ${textarea('text','笔记摘要',item.text,350,true,'一句话概括这条笔记的要点')}
      <details class="publication-settings"><summary>发布设置</summary><div class="admin-fields">${fields}</div>${scheduleSettings}</details></div>
      <section class="note-workspace" aria-labelledby="note-body-label">
        <h3 id="note-body-label">笔记正文</h3><div id="note-editor"></div>
      </section>` : '';
    const details = `${textarea('text','项目简介',item.text,350,true,'简要介绍项目目标、方案与当前成果')}${input('url','项目链接',item.url,300,'url',false,'https://example.com（选填）')}`;
    const editorFields = isPost ? `<div class="document-header"><label class="admin-field"><span>文章标题 <span class="required-mark" aria-hidden="true">*</span></span><input name="title" type="text" value="${escape(item.title || '')}" maxlength="150" placeholder="输入文章标题" required></label>
        <section class="post-cover" aria-label="文章封面">
          <input type="hidden" name="cover" value="${escape(item.cover || '')}">
          <div class="post-cover-row">
            <div class="post-thumbnail"></div>
            <div class="post-cover-info"><strong>文章封面</strong><span data-cover-kind></span>
              <p>用于首页最近文章 · 支持 JPG、PNG、WebP、GIF，单张不超过 8 MB</p>
            </div>
            <div class="post-cover-actions">
              <button type="button" class="secondary" data-cover-upload>${item.cover ? '更换封面' : '上传封面'}</button>
              <button type="button" class="secondary" data-design>设计封面</button>
              <button type="button" class="admin-back" data-cover-remove>移除</button>
              <input type="file" accept="${imageFormats}" hidden data-cover-file>
            </div>
          </div>
          <label class="admin-field" data-cover-alt>封面替代文字（选填）<input name="coverAlt" maxlength="150" value="${escape(item.coverAlt || '')}" placeholder="简短描述图片内容"></label>
          <span role="status" data-cover-status class="admin-action-status"></span>
        </section>
        <details class="publication-settings"><summary>发布设置</summary><div class="admin-fields">${fields}</div>${textarea('summary','文章摘要',item.summary,350,false,'选填，用于列表与首页卡片展示')}${scheduleSettings}</details></div><section aria-labelledby="article-body-label"><p id="article-body-label">文章正文 <span class="required-mark" aria-hidden="true">*</span>（发布时必填）</p><div id="article-editor"></div></section>` : `${input('title','标题',item.title,150,'text',true,'输入项目名称')}<div class="admin-fields">${fields}</div>${details}`;
    const actions = hasPublishActions ? `${isPost ? '<a class="secondary" data-live-post target="_blank" rel="noopener" hidden>查看前台</a>' : ''}<button type="submit" class="secondary" name="status" value="draft">保存草稿</button><button type="submit" class="primary" name="status" value="published"></button>` : `<button type="submit" class="primary">保存${labels[collection]}</button>`;
    const draftHint = '保存草稿后开启自动保存';
    let autosave = hasPublishActions && !scheduledAt && Boolean(entry.draft || entry.status === 'draft');
    const initial = !hasPublishActions || scheduledAt ? '' : autosave ? '自动保存已开启' : draftHint;
    page.innerHTML = `<div class="admin-editor-nav"><button type="button" class="admin-back" id="return-list">← 返回${labels[collection]}列表</button><div class="admin-page-head"><h2>${itemId ? '编辑' : '新建'}${labels[collection]}</h2>${hasPublishActions ? '<button type="button" class="secondary" id="withdraw-post" hidden>撤回发布</button>' : ''}</div></div>
      <form id="content-form" class="admin-editor"><div class="admin-card ${isPost ? 'document-card' : isNote ? 'note-editor' : ''}">${isNote ? noteFields : editorFields}</div>
      ${isProject ? `<section class="admin-card project-series" aria-labelledby="project-series-title">
        <div class="project-series-head"><div><h3 id="project-series-title">合集文章</h3><p>按阅读顺序排列，前台只显示已发布文章。</p></div><span class="subtle" data-series-count></span></div>
        <ol aria-label="合集阅读顺序"></ol><p data-series-empty>还没有文章。可以从下方添加。</p>
        <details class="project-series-picker"><summary>添加文章</summary>
          <label class="admin-field">搜索文章<input type="search" placeholder="按文章标题搜索" autocomplete="off"></label>
          <p role="status" data-series-results></p><ul aria-label="可添加的文章"></ul>
        </details>
        <p class="sr-only" role="status" data-series-status></p>
      </section><details class="admin-card project-extra"><summary>独立项目详情</summary><p>项目没有公开关联文章时显示。</p>${textarea('detail','项目详情（Markdown）',item.detail,8000,false,'使用 Markdown 补充项目背景、亮点或说明（选填）')}</details>` : ''}
      ${saveBar(actions,initial)}</form>`;
    const form = page.querySelector('#content-form');
    if (hasPublishActions) {
      const control = form.elements[field];
      let previous = control.value;
      control.addEventListener('input', event => {
        if (!control.value) event.stopPropagation();
      });
      control.onchange = event => {
        if (control.value) { previous = control.value; return; }
        event.stopPropagation();
        control.value = previous;
        categoryDialog(collection,'add',key => {
          control.add(new Option(collection==='posts'?data.topics[key]:key,key),control.options.length-1);
          control.value = previous = key;
          control.dispatchEvent(new Event('input',{bubbles:true}));
          control.dispatchEvent(new Event('change',{bubbles:true}));
        });
      };
    }
    const feedback = form.querySelector('[data-save-status]');
    const withdraw = page.querySelector('#withdraw-post');
    const publishButton = form.querySelector('button[value=published]');
    const buttons = [...form.querySelectorAll('[type=submit],[data-schedule-cancel]'),...(withdraw ? [withdraw] : [])];
    let saveTimer;
    let firstEditAt;
    let draftRequest;
    let manualPending = false;
    let setScheduleSelection;
    let submitSchedule;
    let hasScheduleSelection = false;

    function updatePublishLabel() {
      if (publishButton) publishButton.textContent = published ? '发布更新' : hasScheduleSelection ? '定时发布' : '立即发布';
    }

    function updateEditor(saved) {
      itemId = saved.id || '';
      form.dataset.itemId = itemId;
      if (itemId) page.querySelector('.admin-page-head h2').textContent = `编辑${labels[collection]}`;
      const publicationDate = form.querySelector('[data-publication-date]');
      if (publicationDate) {
        publicationDate.textContent = saved.firstPublishedDate || (saved.status === 'published' && saved.date) || '首次发布时自动记录';
      }
      if (isPost || isNote) {
        const settings = form.querySelector('[data-schedule-settings]');
        const nextSchedule = saved.scheduledAt || null;
        if (scheduledAt !== nextSchedule) setScheduleSelection?.(nextSchedule);
        scheduledAt = nextSchedule;
        settings.hidden = saved.status === 'published';
        settings.querySelector('[data-schedule-cancel]').hidden = !scheduledAt;
        const state = scheduledAt ? '待发布' : saved.status === 'published' ? '已发布' : '草稿';
        form.querySelector('.publication-settings summary').textContent = `发布设置 · ${state}`;
        const draftButton = form.querySelector('button[value=draft]');
        draftButton.textContent = scheduledAt ? '保存待发内容' : '保存草稿';
        if (isNote) form.querySelector('[data-note-status]').textContent = state;
        autosave = !scheduledAt && Boolean(saved.draft || saved.status === 'draft');
      }
      if (!hasPublishActions) return;
      published = saved.status === 'published';
      withdraw.hidden = !published;
      updatePublishLabel();
      if (!isPost) return;
      const live = form.querySelector('[data-live-post]');
      live.hidden = !published;
      if (published) live.href = `/#post/${itemId}`;
    }
    if (isPost || isNote) updateEditor(entry);

    function markChanged() {
      dirty = true;
      clearTimeout(saveTimer);
      if (!busy && !manualPending) {
        showStatus(feedback,autosave ? '等待自动保存…' : hasPublishActions && !scheduledAt ? draftHint : '有未保存的更改。');
      }
      if (autosave) {
        firstEditAt ??= Date.now();
        saveTimer = setTimeout(saveDraftWhenReady,Math.min(1200,firstEditAt + 10000 - Date.now()));
      }
    }
    const noteBodyLimit = 8000;
    const editorRoot = form.querySelector(isNote ? '#note-editor' : '#article-editor');
    const editor = editorRoot ? documentEditorControl(editorRoot, {
      markdown: isNote ? item.detail : item.body,
      id: item.id,
      label: isNote ? '笔记正文' : '文章正文',
      limit: isNote ? noteBodyLimit : 180000,
      acceptLegacyDraft: isPost,
      onEdit: markChanged
    }) : null;
    const coverButton = isPost && bindCoverUpload(form,form.elements.cover,editor);
    if (isPost) {
      const thumbnail = form.querySelector('.post-thumbnail');
      const kind = form.querySelector('[data-cover-kind]');
      function refreshCover() {
        const {cover,coverAlt,title,summary} = form.elements;
        const custom = cover.value;
        const src = custom || window.blogMarkdown.suggestedCover({title:title.value,summary:summary.value});
        kind.textContent = custom ? '自定义封面' : src ? '自动配图候选' : '未上传';
        form.querySelector('[data-cover-remove]').hidden = !custom;
        form.querySelector('[data-cover-alt]').hidden = !custom;
        if (thumbnail.dataset.src !== src) {
          thumbnail.dataset.src = src;
          thumbnail.innerHTML = src ? coverImage({cover:src,coverAlt:coverAlt.value},true) : '';
        }
        const image = thumbnail.querySelector('img');
        if (image) image.alt = coverAlt.value;
      }
      refreshCover();
      form.addEventListener('input',event => {
        if (['cover','coverAlt','title','summary'].includes(event.target.name)) refreshCover();
      });
    }
    if (isNote) {
      form.addEventListener('invalid',event => {
        const settings = event.target.closest('.publication-settings');
        if (settings) settings.open = true;
      },true);
    }
    trackForm(form,event => {
      if (event.target.matches('[data-cover-file]')) return;
      if (editorRoot?.contains(event.target) || event.target.closest('.project-series-picker')) return;
      if (event.target.closest('.schedule-picker')) return;
      markChanged();
    });

    if (isProject) {
      const series = form.querySelector('.project-series');
      const picker = series.querySelector('details');
      const query = picker.querySelector('input');
      const results = picker.querySelector('ul');
      const resultStatus = picker.querySelector('[data-series-results]');
      const status = series.querySelector('[data-series-status]');
      const postsById = new Map(data.posts.map(post => [post.id,post]));
      const list = series.querySelector('ol');
      function renderPicker() {
        const term = query.value.trim().toLowerCase();
        const available = data.posts.filter(post => !linkedPosts.includes(post.id));
        const matches = available.filter(post => post.title.toLowerCase().includes(term));
        resultStatus.textContent = !available.length ? '没有可添加的文章。' : matches.length ? `${matches.length} 篇可添加` : '没有匹配的文章，试试其他标题。';
        results.innerHTML = matches.map(post => `<li><div><strong>${escape(post.title)}</strong><small class="subtle">${post.status === 'published' ? '已发布' : '草稿'}</small></div>
          <button type="button" class="secondary" data-series-action="add" data-post-id="${escape(post.id)}" aria-label="添加 ${escape(post.title)}">添加</button></li>`).join('');
      }
      function renderSeries() {
        series.querySelector('[data-series-count]').textContent = `共 ${linkedPosts.length} 篇`;
        series.querySelector('[data-series-empty]').hidden = linkedPosts.length > 0;
        list.hidden = !linkedPosts.length;
        list.innerHTML = linkedPosts.map((id,index) => {
          const post = postsById.get(id);
          return `<li><div class="project-series-row"><div><strong>${escape(post.title)}</strong><small class="subtle">${post.status === 'published' ? '已发布' : '草稿'}</small></div><div class="project-series-actions">${[['up','上移'],['down','下移'],['remove','移除']].map(([action,label]) =>
            `<button class="secondary" type="button" data-series-action="${action}" data-index="${index}" aria-label="${label} ${escape(post.title)}"${(action === 'up' && !index || action === 'down' && index === linkedPosts.length - 1) ? ' disabled' : ''}>${label}</button>`).join('')}</div></div></li>`;
        }).join('');
        renderPicker();
      }
      query.oninput = renderPicker;
      query.onkeydown = event => {
        if (event.key === 'Enter') event.preventDefault();
      };
      const pickerToggle = picker.querySelector('summary');
      picker.addEventListener('toggle', () => { if (picker.open) query.focus(); });
      picker.addEventListener('keydown',event => {
        if (event.key !== 'Escape') return;
        picker.open = false;
        pickerToggle.focus();
      });
      series.addEventListener('click',event => {
        const button = event.target.closest('[data-series-action]');
        if (!button) return;
        const {seriesAction:action,index} = button.dataset;
        let position = Number(index);
        const id = action === 'add' ? button.dataset.postId : linkedPosts[position];
        const title = postsById.get(id).title;
        if (action === 'add') {
          linkedPosts.push(id);
          status.textContent = `已添加「${title}」，位于第 ${linkedPosts.length} 篇。`;
        } else {
          linkedPosts.splice(position,1);
          if (action !== 'remove') {
            position += action === 'up' ? -1 : 1;
            linkedPosts.splice(position,0,id);
          }
          status.textContent = action === 'remove' ? `已从合集移除「${title}」。` : `「${title}」已移到第 ${position + 1} 篇。`;
        }
        dirty = true;
        showStatus(feedback,'有未保存的更改。');
        renderSeries();
        const row = list.children[Math.min(position,linkedPosts.length - 1)];
        const nextFocus = action === 'add' ? query : row?.querySelector(`[data-series-action="${action}"]:not(:disabled)`) || row?.querySelector('[data-series-action=remove]') || pickerToggle;
        nextFocus.focus({preventScroll:action === 'add'});
      });
      renderSeries();
    }

    function readFields(status) {
      const values = Object.fromEntries(new FormData(form));
      delete values.hour;
      delete values.minute;
      if (isProject) values.posts = linkedPosts;
      if (isNote) values.detail = editor();
      if (isPost) values.body = editor();
      if (hasPublishActions) values.status = status;
      return values;
    }

    function submitContent(values, automatic = false, plan = null) {
      firstEditAt = undefined;
      const isPublishing = hasPublishActions && values.status === 'published';
      const change = {collection,id:itemId,item:values};
      if (isNote || isPost) change.expectedSchedule = scheduledAt;
      if (plan) Object.assign(change,{action:'schedule',scheduledAt:plan});
      return save(change,{
        form,status:feedback,buttons:automatic ? [] : buttons,
        pending:automatic ? '正在自动保存…' : isPublishing ? '正在发布…' : '正在保存…',
        message:plan ? `已安排在 ${plan.replace('T',' ')}（北京时间）发布。` : isPublishing ? '已发布到博客。' : scheduledAt && values.status === 'draft' ? '待发内容已保存。' : hasPublishActions ? (automatic ? '草稿已自动保存。' : '草稿已保存，自动保存已开启。') : `${labels[collection]}已保存。`,
        onSaved() {
          updateEditor(itemId ? data[collection].find(item => item.id === itemId) : data[collection].at(-1));
          if (dirty && autosave) markChanged();
        }
      });
    }

    function saveDraftWhenReady() {
      clearTimeout(saveTimer);
      if (!form.isConnected || !dirty || !autosave) return;
      if (busy || manualPending || confirmation.open || coverButton?.disabled) {
        saveTimer = setTimeout(saveDraftWhenReady,1200);
      } else if (!form.elements.title.value.trim()) {
        showStatus(feedback,'填写标题后会自动保存。');
      } else if (isNote && !form.elements.text.value.trim()) {
        showStatus(feedback,'填写笔记摘要后会自动保存。');
      } else if (form.matches(':invalid')) {
        showStatus(feedback,'填写有效的发布设置后会自动保存。');
      } else {
        draftRequest = submitContent(readFields('draft'),true);
      }
    }
    form.addEventListener('invalid', event => {
      const settings = event.target.closest('.publication-settings');
      if (settings) settings.open = true;
    },true);
    page.querySelector('#return-list').addEventListener('click', async () => {
      if (!await switchView(collection)) return;
      window.scrollTo({top:0,behavior:'instant'});
      const heading = page.querySelector('.admin-page-head h2');
      heading.tabIndex = -1;
      heading.focus({preventScroll:true});
    });
    withdraw?.addEventListener('click', async () => {
      if (manualPending) return;
      manualPending = true;
      try {
        await draftRequest;
        if (!form.isConnected || busy || !published) return;
        const detail = `撤回后，${labels[collection]}将保留为草稿，读者将暂时无法访问。`;
        if (!await confirmAction('撤回发布？',detail + (dirty ? ' 尚未保存的改动会丢失。' : ''),'确认撤回',true)) return;
        clearTimeout(saveTimer);
        const discard = dirty;
        await save({collection,id:itemId,action:'withdraw'},{
          form,status:feedback,buttons,pending:'正在撤回…',message:`已撤回发布，${labels[collection]}保留为草稿。`,
          onSaved() {
            const saved = data[collection].find(item => item.id === itemId);
            if (discard && !dirty) {
              openEditor(saved,false);
              const next = page.querySelector('[data-save-status]');
              page.querySelector('#return-list').focus({preventScroll:true});
              return next;
            }
            updateEditor(saved);
            form.querySelector('[value=draft]').focus({preventScroll:true});
          }
        });
      } finally {
        manualPending = false;
      }
    });
    async function saveEditor(status, plan = null) {
      if (manualPending) return;
      manualPending = true;
      try {
        await draftRequest;
        if (!form.isConnected || busy) return;
        if (coverButton && coverButton.disabled) {
          showStatus(feedback,'请等封面上传完成。','pending');
          return;
        }
        const scheduling = plan !== null;
        const values = readFields(status);
        if (scheduling) values.status = 'draft';
        if (isNote && Array.from(values.detail).length > noteBodyLimit) {
          showStatus(feedback,`笔记正文最多 ${noteBodyLimit} 个字符，请缩短后再保存。`,'error');
          return;
        }
        if (isPost && (status === 'published' || scheduling) && !values.body.trim()) {
          showStatus(feedback,'发布前请填写文章正文。','error');
          return;
        }
        if (hasPublishActions && status === 'published' && !scheduling) {
          const action = published ? '发布更新' : `发布${labels[collection]}`;
          const detail = published ? '发布后，读者会看到本次编辑的版本。' : `发布后，读者可以在博客上看到这${isPost ? '篇文章' : '条笔记'}。`;
          if (!await confirmAction(`${action}？`,detail,action)) return;
        }
        if (scheduling && !await confirmAction('确认定时发布？',`内容将在 ${plan.replace('T',' ')}（北京时间）自动发布。`,'确认定时发布')) return;
        clearTimeout(saveTimer);
        await submitContent(values,false,plan);
      } finally {
        manualPending = false;
      }
    }
    form.addEventListener('submit',event => {
      event.preventDefault();
      if (event.submitter === publishButton && !published && hasScheduleSelection) {
        submitSchedule();
        return;
      }
      saveEditor(event.submitter?.value || 'draft');
    });
    if (isPost || isNote) {
      document.addEventListener('visibilitychange', () => {
        if (document.hidden && autosave && dirty) saveDraftWhenReady();
      }, {signal:editorEvents.signal});
      window.addEventListener('online',saveDraftWhenReady,{signal:editorEvents.signal});
      editorEvents.signal.addEventListener('abort', () => clearTimeout(saveTimer));
      const picker = form.querySelector('.schedule-picker');
      const dateButton = picker.querySelector('[data-calendar-toggle]');
      const clearButton = picker.querySelector('[data-calendar-clear]');
      const calendar = picker.querySelector('#schedule-calendar');
      const days = calendar.querySelector('[data-calendar-days]');
      const monthTitle = calendar.querySelector('strong');
      const previous = calendar.querySelector('[data-calendar-month="-1"]');
      const hour = picker.querySelector('[data-schedule-hour]');
      const minute = picker.querySelector('[data-schedule-minute]');
      const scheduleError = form.querySelector('#schedule-error');
      const earliest = () => new Date(Math.ceil(Date.now() / 60000 + 9 * 60) * 60000).toISOString().slice(0,16);
      const pad = value => String(value).padStart(2,'0');
      let selectedDate = '';
      let month;
      const selected = column => column.querySelector(':checked')?.value || '';
      for (const [column,count,name] of [[hour,24,'hour'],[minute,60,'minute']]) {
        column.innerHTML = Array.from({length:count}, (_,i) =>
          `<label><input type="radio" name="${name}" value="${pad(i)}"><span>${pad(i)}</span></label>`
        ).join('');
      }
      function updateTimeOptions(clearInvalid = false) {
        const minimum = earliest();
        for (const column of [hour,minute]) {
          const chosenHour = selected(hour);
          const prefix = selectedDate + 'T' + (column === minute ? chosenHour + ':' : '');
          for (const option of column.querySelectorAll('input')) {
            option.disabled = Boolean(selectedDate && (column === hour || chosenHour)) &&
              prefix + option.value + (column === hour ? ':59' : '') < minimum;
            if (clearInvalid && option.disabled) option.checked = false;
          }
        }
        const time = (selected(hour) || '--') + ':' + (selected(minute) || '--');
        hasScheduleSelection = Boolean(selectedDate || selected(hour) || selected(minute));
        const label = hasScheduleSelection ? (selectedDate || '选择日期') + '  ' + time : '选择日期和时间';
        dateButton.textContent = label;
        clearButton.hidden = !hasScheduleSelection;
        updatePublishLabel();
        calendar.querySelector('[data-schedule-value]').textContent = label;
        calendar.querySelector('[data-calendar-done]').disabled = !selectedDate || !selected(hour) || !selected(minute);
      }
      function alignTime(column) {
        const option = column.querySelector(':checked') || column.querySelector('input:enabled');
        if (option) column.scrollTop = option.parentElement.offsetTop - column.clientHeight / 2 + option.parentElement.offsetHeight / 2;
      }
      function showCalendar(open, restoreFocus = true) {
        calendar.hidden = !open;
        dateButton.setAttribute('aria-expanded',String(open));
        if (open) {
          updateTimeOptions(true);
          alignTime(hour);
          alignTime(minute);
          calendar.scrollIntoView({block:'nearest'});
        }
        else if (restoreFocus) dateButton.focus();
      }
      document.addEventListener('click',event => {
        if (!calendar.hidden && !calendar.contains(event.target) && !dateButton.contains(event.target)) {
          showCalendar(false,false);
        }
      },{capture:true,signal:editorEvents.signal});
      function renderCalendar() {
        const year = month.getUTCFullYear();
        const index = month.getUTCMonth();
        const first = month.toISOString().slice(0,10);
        const minimum = earliest().slice(0,10);
        const today = new Date(Date.now() + 8 * 3600000).toISOString().slice(0,10);
        previous.disabled = first.slice(0,7) <= minimum.slice(0,7);
        monthTitle.textContent = `${year}年${index + 1}月`;
        const offset = (month.getUTCDay() + 6) % 7;
        const count = new Date(Date.UTC(year,index + 1,0)).getUTCDate();
        days.innerHTML = '<span></span>'.repeat(offset) + Array.from({length:count},(_,i) => {
          const date = first.slice(0,8) + pad(i + 1);
          return `<button type="button" data-day="${date}" aria-label="${date}" aria-pressed="${date === selectedDate}"${date === today ? ' aria-current="date"' : ''}${date < minimum ? ' disabled' : ''}>${i + 1}</button>`;
        }).join('');
      }
      function setError(message) {
        scheduleError.textContent = message;
        scheduleError.hidden = !message;
      }
      setScheduleSelection = plan => {
        selectedDate = plan?.slice(0,10) || '';
        for (const input of calendar.querySelectorAll('input')) {
          input.checked = input.value === (input.name === 'hour' ? plan?.slice(11,13) : plan?.slice(14,16));
        }
        updateTimeOptions();
        setError('');
        calendar.hidden = true;
        dateButton.setAttribute('aria-expanded','false');
      };
      setScheduleSelection(scheduledAt);
      clearButton.onclick = () => {
        setScheduleSelection(null);
        dateButton.focus();
      };
      dateButton.onclick = () => {
        if (!calendar.hidden) {
          showCalendar(false);
          return;
        }
        const date = selectedDate >= earliest().slice(0,10) ? selectedDate : earliest().slice(0,10);
        month = new Date(date.slice(0,7) + '-01T00:00:00Z');
        renderCalendar();
        showCalendar(true);
        (days.querySelector('[aria-pressed=true]:not(:disabled)') || days.querySelector('button:not(:disabled)')).focus();
      };
      calendar.onclick = event => {
        const button = event.target.closest('button');
        if (!button) return;
        if (button.dataset.day) {
          if (button.dataset.day < earliest().slice(0,10)) {
            renderCalendar();
            days.querySelector('button:not(:disabled)')?.focus();
            return;
          }
          selectedDate = button.dataset.day;
          for (const day of days.querySelectorAll('button')) day.setAttribute('aria-pressed',String(day === button));
          updateTimeOptions(true);
          setError('');
          alignTime(hour);
          alignTime(minute);
        } else if (button.hasAttribute('data-calendar-done')) {
          showCalendar(false);
        } else {
          month.setUTCMonth(month.getUTCMonth() + Number(button.dataset.calendarMonth));
          renderCalendar();
          if (button.disabled) calendar.querySelector('[data-calendar-month="1"]').focus();
        }
      };
      picker.onkeydown = event => {
        if (event.key === 'Escape' && !calendar.hidden) {
          event.preventDefault();
          showCalendar(false);
        }
      };
      picker.oninput = () => setError('');
      calendar.onchange = event => {
        updateTimeOptions(true);
        if (hour.contains(event.target)) alignTime(minute);
      };
      submitSchedule = () => {
        const invalidTime = [hour,minute].find(column => !selected(column));
        const plan = `${selectedDate}T${selected(hour)}:${selected(minute)}`;
        if (!selectedDate || invalidTime) {
          setError('请选择日期，并填写有效的小时和分钟。');
          if (calendar.hidden) dateButton.click();
          if (selectedDate) invalidTime.querySelector('input:enabled')?.focus();
        } else if (plan < earliest()) {
          setError('计划发布时间至少要比当前北京时间晚一小时。');
          if (calendar.hidden) dateButton.click();
          hour.querySelector('input:enabled')?.focus();
        } else {
          setError('');
          saveEditor('draft',plan);
        }
      };
      form.querySelector('[data-schedule-cancel]').onclick = async () => {
        if (busy || manualPending || !await confirmAction('取消定时发布？','内容会留在草稿里。','确认取消')) return;
        await save({collection,id:itemId,action:'cancel_schedule',expectedSchedule:scheduledAt},{
          status:feedback,buttons,pending:'正在取消…',message:'定时发布已取消，内容保留为草稿。',
          onSaved() {
            updateEditor(data[collection].find(item => item.id === itemId));
          }
        });
        publishButton.focus();
      };
    }
    if (focus) form.querySelector('[name=title]').focus();
  }

  function pageTabs() {
    const pages = {home:'首页',archive:'文章',notes:'笔记',projects:'项目',about:'关于'};
    page.insertAdjacentHTML('afterbegin',`<div class="banner-tabs" role="group" aria-label="选择页面">${Object.entries(pages).map(([id,name]) =>
      `<button type="button" data-banner="${id}" aria-pressed="${id === 'about' && view === 'about'}">${name}</button>`).join('')}</div>`);
  }

  function devicePreview(title, extra = '') {
    return `<aside class="profile-preview ${extra}"><div><strong>实时预览</strong>
          <select aria-label="预览宽度"><option value="1140">桌面</option><option value="375">手机</option></select></div>
          <div class="profile-screen"><iframe title="${title}"></iframe></div>
        </aside>`;
  }

  function bindPreviewSize(frame) {
    const device = frame.closest('.profile-preview').querySelector('select');
    const existing = page.querySelector('.scene-demo select');
    device.value = device !== existing ? existing.value : innerWidth < 800 ? '375' : '1140';
    device.oninput = event => event.stopPropagation();
    function resize() {
      const box = frame.parentElement;
      if (!box.clientWidth) return;
      const scale = Math.min(1,box.clientWidth / Number(device.value));
      frame.style.width = device.value+'px';
      frame.style.height = box.clientHeight/scale+'px';
      frame.style.transform = `scale(${scale})`;
    }
    device.onchange = event => {
      event.stopPropagation();
      for (const other of page.querySelectorAll('.profile-preview select')) other.value = device.value;
      resize();
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(frame.parentElement);
    frame.contentWindow.addEventListener('pagehide',()=>observer.disconnect(),{once:true});
  }

  function aboutManager(host, draft, status, submit) {
    host.innerHTML = `
      <div class="profile-layout">
        <form class="admin-editor site-settings"><p>正在加载配置…</p></form>
        ${devicePreview("关于页预览")}
      </div>`;
    const frame = host.querySelector('iframe');
    const form = host.querySelector('form');
    form.onsubmit = event => { event.preventDefault(); submit(); };
    frame.onload = () => {
      if (!frame.isConnected) return;
      const win = frame.contentWindow;
      if (!win.previewAbout) {
        form.textContent = '预览加载失败，请刷新重试。';
        return;
      }
      bindPreviewSize(frame);
      const {about,github,profile} = data.settings;
      const p = profile || win.aboutDefaults;
      const banner = {...data.settings.banners?.about};
      const groups = {tools:'工具栈', commands:'自定义命令', links:'其他链接'};
      const modules = {clock:'时钟',physics:'工具栈',term:'终端',heat:'发布记录',connect:'联系卡',share:'分享按钮'};
      function row(key,item={}) {
        const fields = key==='tools' ? input('label','名称',item.label,20)+input('bg','颜色',item.bg||'#2563eb',7,'color',false)
          : key==='links' ? input('label','名称',item.label,30)+input('url','网址',item.url,300,'url')
          : input('name','命令',item.name,20)+textarea('reply','回复',item.reply,800);
        return `<div class="profile-row" draggable="true">${fields}<div>
          <button type="button" aria-label="上移" data-act="up">↑</button><button type="button" aria-label="下移" data-act="down">↓</button><button type="button" aria-label="移除" data-act="remove">×</button></div></div>`;
      }
      const list = key=>`<div data-list="${key}">${p[key].map(item=>row(key,item)).join('')}</div><button type="button" class="secondary" data-add="${key}">＋ 添加${groups[key]}</button>`;
      form.innerHTML = `<section class="admin-card">
        <h3>关于页横幅</h3>
        <div class="page-scene-fields">${sceneFields(banner)}</div>
        <div class="banner-tools">
          <button type="button" class="secondary" data-about-upload></button>
          <input type="file" accept="${imageFormats}" hidden data-about-file>
          <button type="button" class="admin-back" data-about-reset>恢复默认图片</button>
        </div>
        ${input('bannerTitle','横幅标题',banner.title,70,'text',false,'你好，我是 '+data.settings.author)}
        ${textarea('bannerDescription','横幅简介',banner.description,350,false)}
        </section><section class="admin-card"><h3>个人资料</h3>
        <div class="profile-avatar"><img width="44" height="44" alt="头像"><input type="file" hidden accept="image/*"><button type="button" class="secondary" data-upload>上传头像</button><button type="button" class="admin-back" data-reset>恢复默认</button></div>
        <div class="admin-fields">${input('signature','签名',p.signature,60,'text',false)}${input('status','当前状态',p.status,30,'text',false)}</div>
        ${textarea('about','关于页正文（Markdown）',about,8000)}
        <h3>显示模块</h3><div class="profile-switches">${Object.entries(modules).map(([k,v])=>`<label><input type="checkbox" value="${k}" ${p.hidden.includes(k)?'':'checked'}> ${v}</label>`).join('')}</div></section>
        <details class="admin-card"><summary>工具栈</summary>${list('tools')}</details>
        <details class="admin-card"><summary>终端</summary>
        ${input('identity','身份 · whoami',p.identity,150,'text',false)}
        ${textarea('now','近期动态 · now',p.now,800,false)}
        ${input('startup','启动命令（空格分隔）',p.startup,200,'text',false)}
        <small>stack 和 contact 自动读取工具栈与联系方式。</small>${list('commands')}</details>
        <details class="admin-card"><summary>联系方式</summary>
        ${input('github','GitHub',github,300,'url',false)}${input('email','公开邮箱',p.email,150,'email',false)}
        ${input('wechat','微信',p.wechat,80,'text',false)}${list('links')}</details>
        `;
      let avatar = p.avatar || '';
      function collect() {
        const item = {avatar,hidden:[...form.querySelectorAll('[type=checkbox]:not(:checked)')].map(n=>n.value)};
        for (const field of form.querySelectorAll('[name]')) {
          if (!field.closest('[data-list]')) item[field.name] = field.value.trim();
        }
        for (const list of form.querySelectorAll('[data-list]')) {
          item[list.dataset.list] = [...list.children].map(el=>Object.fromEntries([...el.querySelectorAll('[name]')].map(n=>[n.name,n.value.trim()])));
        }
        const {bannerTitle:title,bannerDescription:description,bannerSeason:season,bannerPeriod:period,bannerMotion:motion,...profileFields} = item;
        return {...profileFields,banner:{...banner,title,description,season,period,motion}};
      }
      const scene = () => {
        const fields = page.querySelector('#banner-panel').closest('form').elements;
        return {season:fields.season.value,period:fields.period.value,motion:fields.motion.value};
      };
      draft.refreshScene = () => win.previewAboutScene(scene());
      function preview() {
        form.querySelector('img').src = avatar ? '/admin'+avatar : '/assets/itfetter-icon.svg';
        form.querySelector('[data-about-upload]').textContent = banner.image ? '更换图片' : '上传图片';
        form.querySelector('[data-about-reset]').hidden = !banner.image;
        const draft = collect();
        if (!/^https?:\/\//i.test(draft.github)) draft.github='';
        draft.links = draft.links.filter(l=>/^https?:\/\//i.test(l.url));
        draft.commands = draft.commands.filter(c=>/^[a-z][a-z0-9_-]*$/.test(c.name) && !['stack','site','contact','clear','help','whoami','now'].includes(c.name));
        win.previewAbout(draft, scene());
      }
      preview();
      let timer;
      function changed() {
        dirty = true;
        draft.collect = collect;
        showStatus(status,'有未保存的更改。');
        clearTimeout(timer);
        timer = setTimeout(()=>{if(frame.isConnected) preview();},150);
      }
      form.oninput = changed;
      form.addEventListener('invalid',e=>{const panel=e.target.closest('details');if(panel) panel.open=true;},true);
      const file = form.querySelector('.profile-avatar input');
      const bannerFile = form.querySelector('[data-about-file]');
      for (const picker of [file,bannerFile]) {
        picker.onchange = async ()=>{
          if (!picker.files.length) return;
          const controls = form.querySelectorAll('[type=submit],[data-upload],[data-reset],[data-about-upload],[data-about-reset]');
          controls.forEach(b=>b.disabled=true);
          showStatus(status,'正在上传…','pending');
          try {
            const url = await uploadImage(picker.files[0]);
            if (!form.isConnected) return;
            if (picker===file) avatar=url;
            else banner.image=url;
            changed();
          } catch(e){showStatus(status,e.message,'error');}
          finally {picker.value='';controls.forEach(b=>b.disabled=false);}
        };
      }
      form.onclick = e=>{
        const b=e.target.closest('button');
        if (!b || b.type==='submit') return;
        const {act,add} = b.dataset;
        if (b.hasAttribute('data-about-upload')) return bannerFile.click();
        if (b.hasAttribute('data-about-reset')) banner.image='';
        if (b.hasAttribute('data-upload')) return file.click();
        if (b.hasAttribute('data-reset')) avatar='';
        if (add) {
          const list=b.previousElementSibling;
          if (list.children.length>=16) return showStatus(status,'最多添加 16 项。','error');
          list.insertAdjacentHTML('beforeend',row(add));
          list.lastElementChild.querySelector('input').focus();
        }
        if (act) {
          const r=b.closest('.profile-row');
          if (act==='remove' && !confirm('移除这一项？')) return;
          if (act==='remove') r.remove();
          if (act==='up') r.previousElementSibling?.before(r);
          if (act==='down') r.nextElementSibling?.after(r);
        }
        changed();
      };
      let dragging;
      form.ondragstart=e=>{dragging=e.target.closest('.profile-row');};
      form.ondragend=()=>{dragging=null;};
      form.ondragover=e=>{if(dragging)e.preventDefault();};
      form.ondrop=e=>{
        const r=e.target.closest('.profile-row');
        if(!dragging || !r || r===dragging || r.parentNode!==dragging.parentNode)return;
        e.preventDefault();
        if(r.compareDocumentPosition(dragging)&4) r.before(dragging);
        else r.after(dragging);
        changed();
      };
    };
    frame.src='/?preview=about#about';
  }

  function settingsForm() {
    const {settings} = data;
    const banners = structuredClone(settings.banners || {});
    const homeCopy = bannerText('home',settings);
    // 旧横幅文案已带入站点字段，保存后首页只读取站点资料。
    if (banners.home) {
      delete banners.home.title;
      delete banners.home.description;
    }
    const homeCard = `<section class="admin-card scene-panel home-card-panel" aria-labelledby="home-card-title"><div class="scene-options"><h3 id="home-card-title">首页侧栏卡片</h3><p>手机端显示在最近文章下方。留空标题即可隐藏卡片。</p>${input('cardTitle','卡片标题',settings.cardTitle,150,'text',false)}${textarea('cardSummary','卡片概览',settings.cardSummary,350,false)}<div class="admin-fields"><input type="hidden" name="cardImage" value="${escape(settings.cardImage || '')}">${input('cardImageAlt','图片替代文字（选填）',settings.cardImageAlt,150,'text',false)}</div><fieldset class="cover-upload"><legend>卡片图片</legend><div class="cover-upload-box">
      <div class="editor-cover">${coverImage({cover:settings.cardImage,coverAlt:settings.cardImageAlt},true)}</div>
      <button type="button" class="cover-remove" data-cover-remove aria-label="移除图片" title="移除图片"${settings.cardImage ? '' : ' hidden'}>×</button>
      <p class="cover-empty">尚未上传图片</p><p class="cover-preview-error">图片预览加载失败，可以重新上传。</p>
      <div class="admin-export"><button type="button" class="secondary" data-cover-upload>${settings.cardImage ? '更换图片' : '上传图片'}</button><input type="file" accept="${imageFormats}" hidden data-cover-file><span class="admin-action-status" role="status" data-cover-status></span></div>
      </div></fieldset></div>
        <div class="home-aside"><h3>卡片预览</h3><article class="feature"></article><p>标题为空，首页不显示这张卡片。</p></div></section>`;
    const body = `<section class="admin-card scene-panel">
        ${devicePreview('页面预览','scene-demo')}
        <div class="scene-options"><div class="home-identity">
          <h3>博客信息</h3>
          ${input('title','博客名称',homeCopy.title,70)}
          ${input('author','作者名称',settings.author,50)}
          ${textarea('description','站点简介',homeCopy.description,350)}
          <p>博客名称同步到首页横幅、浏览器标签页和页脚。站点简介同步到首页横幅和网页摘要。</p>
        </div>
        <h3>横幅设置</h3><div class="admin-fields lighthouse-fields">
          ${sceneFields(settings,true)}
        </div>
        <div class="page-scene-fields" data-page-scene>${sceneFields({})}</div>
        <p class="lighthouse-hint">自动模式按访客当地时间切换，06:00 天亮，18:00 亮灯。</p>
        <div class="banner-tools">
          <button type="button" class="secondary" data-banner-upload>上传图片</button>
          <input type="file" accept="${imageFormats}" hidden data-banner-file>
          <button type="button" class="admin-back" data-banner-reset>恢复默认图片</button>
          <span class="admin-action-status" role="status" data-banner-status></span>
        </div>
        <div class="banner-copy">
          ${input('bannerTitle','横幅标题','',70,'text',false)}

        </div>
        ${textarea('bannerDescription','横幅简介','',350,false)}</div></section>${homeCard}`;
    page.innerHTML = `<div id="about-panel" hidden></div><form class="admin-editor site-settings"><div id="banner-panel">${body}</div>
      ${saveBar(`<button type="submit" class="primary">保存页面设置</button>`)}</form>`;
    const form = page.querySelector('.admin-editor');
    pageTabs();
    const draft = {};
    const uploads = [bindBanners(form,settings,banners,draft),bindCoverUpload(form,form.elements.cardImage)];
    const saveResult = form.querySelector('[data-save-status]');
    trackForm(form,() => {
      dirty = true;
      if (!busy) showStatus(saveResult,'有未保存的更改。');
    });
    form.addEventListener('submit', event => {
      event.preventDefault();
      const profile = page.querySelector('.profile-layout form');
      if (uploads.some(button => button.disabled) || profile?.querySelector('[data-upload]:disabled')) {
        showStatus(saveResult,'请等图片上传完成。','pending');
        return;
      }
      const fields = new FormData(form);
      for (const name of ['bannerTitle','bannerDescription','bannerMotion','bannerSeason','bannerPeriod']) fields.delete(name);
      if (draft.collect && !profile.reportValidity()) return;
      const change = {collection:'settings',item:{...settings,...Object.fromEntries(fields),banners}};
      if (draft.collect) change.aboutPage = draft.collect();
      save(change,{
        form,status:saveResult,buttons:[form.querySelector('[type=submit]')],pending:'正在保存设置…',message:'已保存，前台已更新。'
      });
    });
  }

  function bindBanners(form,settings,banners,draft) {
    let active = 'home';
    const fields = form.elements;
    const tabs = page.querySelectorAll('[data-banner]');
    const upload = form.querySelector('[data-banner-upload]');
    const reset = form.querySelector('[data-banner-reset]');
    const picker = form.querySelector('[data-banner-file]');
    const status = form.querySelector('[data-banner-status]');
    const frame = form.querySelector('.scene-demo iframe');
    let timer;
    frame.onload = () => {
      if (!frame.isConnected) return;
      if (!frame.contentWindow.previewPage) {
        showStatus(status,'预览加载失败，请刷新重试。','error');
        return;
      }
      bindPreviewSize(frame);
      previewIntro();
    };
    const card = form.querySelector('.home-card-panel');
    const feature = card.querySelector('.feature');
    function previewCard() {
      const title = fields.cardTitle.value.trim();
      const summary = fields.cardSummary.value.trim();
      const image = coverImage({cover:fields.cardImage.value.trim(),coverAlt:fields.cardImageAlt.value.trim()},true);
      card.querySelector('.editor-cover').innerHTML = image;
      feature.hidden = !title;
      feature.nextElementSibling.hidden = !!title;
      feature.innerHTML = title ? `${image}<h2>${escape(title)}</h2>${summary ? `<p>${escape(summary)}</p>` : ''}` : '';
    }
    previewCard();
    function previewIntro() {
      const home = active === 'home';
      const current = banners[active];
      const options = {title:fields.title.value.trim(),description:fields.description.value.trim(),author:fields.author.value.trim(),
        season:fields.season.value,period:fields.period.value,motion:fields.motion.value};
      if (!home) {
        const defaults = bannerText(active,options);
        fields.bannerTitle.placeholder = defaults.title;
        fields.bannerDescription.placeholder = defaults.description || '添加简介（选填）';
        current.title = fields.bannerTitle.value.trim();
        current.description = fields.bannerDescription.value.trim();
        current.season = fields.bannerSeason.value;
        current.period = fields.bannerPeriod.value;
        current.motion = fields.bannerMotion.value;
      }
      options.banners = banners;
      for (const key of ['cardTitle','cardSummary','cardImage','cardImageAlt']) options[key] = fields[key].value.trim();
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (frame.isConnected) frame.contentWindow.previewPage?.(active,options);
      },100);
      reset.hidden = !current.image;
      upload.textContent = current.image ? '更换图片' : '上传图片';
    }
    const aboutPanel = page.querySelector('#about-panel');
    function chooseBanner(id) {
      const about = id === 'about';
      tabs.forEach(tab => tab.setAttribute('aria-pressed', String(tab.dataset.banner === id)));
      form.querySelector('#banner-panel').hidden = about;
      aboutPanel.hidden = !about;
      view = about ? 'about' : 'banners';
      if (location.hash !== '#'+view) history.replaceState(history.state,'','#'+view);
      if (about) {
        if (aboutPanel.firstElementChild) draft.refreshScene?.();
        else aboutManager(aboutPanel,draft,form.querySelector('[data-save-status]'),()=>form.requestSubmit());
        return;
      }
      active = id;
      const home = id === 'home';
      const current = banners[id] ||= {};
      fields.bannerTitle.value = current.title || '';
      fields.bannerDescription.value = current.description || '';
      fields.bannerSeason.value = current.season || 'inherit';
      fields.bannerPeriod.value = current.period || 'inherit';
      fields.bannerMotion.value = childMotion(current.motion);
      form.querySelector('.home-identity').hidden = !home;
      form.querySelector('.banner-copy').hidden = home;
      fields.bannerDescription.closest('label').hidden = home;
      card.hidden = !home;
      form.querySelector('.lighthouse-fields').hidden = !home;
      form.querySelector('[data-page-scene]').hidden = home;
      status.textContent = '';
      previewIntro();
    }
    tabs.forEach(tab => tab.onclick = () => chooseBanner(tab.dataset.banner));
    form.addEventListener('invalid',event => {
      if (!aboutPanel.hidden || event.target.closest('.home-identity')) chooseBanner('home');
    },true);
    aboutPanel.addEventListener('invalid',()=>chooseBanner('about'),true);
    const openAbout = view === 'about';
    chooseBanner(active);
    if (openAbout) chooseBanner('about');
    frame.src = '/?preview=pages#home';
    form.addEventListener('input', event => {
      if (card.contains(event.target)) previewCard();
      previewIntro();
    });
    upload.onclick = () => picker.click();
    reset.onclick = () => {
      banners[active].image = '';
      form.dispatchEvent(new Event('input'));
      showStatus(status,'已恢复默认图片，保存后生效。','success');
      upload.focus();
    };
    picker.onchange = async () => {
      const file = picker.files[0];
      if (!file) return;
      picker.value = '';
      const controls = [upload,reset,...tabs];
      controls.forEach(button => button.disabled = true);
      showStatus(status,'正在上传…','pending');
      try {
        const url = await uploadImage(file);
        const image = new Image();
        image.src = '/admin' + url;
        await image.decode();
        banners[active].image = url;
        form.dispatchEvent(new Event('input'));
        showStatus(status,'图片已添加，保存后生效。','success');
      } catch (error) {
        showStatus(status,error.name === 'EncodingError' ? '无法预览图片，请更换文件。' : error.message,'error');
      } finally {
        controls.forEach(button => button.disabled = false);
      }
    };
    return upload;
  }

  function designPage() {
    page.innerHTML = `<form class="admin-card" id="design-settings">
        <h3>DeepSeek <small data-key-state></small></h3>
        <p>智能模板与 SVG 自由设计共用此密钥。<span data-key-storage>正在读取保存方式…</span></p>
        <fieldset><label class="admin-field">DeepSeek API Key<input type="password" name="token" autocomplete="off" placeholder="输入新密钥" required minlength="16" maxlength="256"></label>
        <div class="admin-export"><button type="submit" class="secondary">保存密钥</button><button type="button" class="admin-back" data-key-remove hidden>移除密钥</button>
        <span role="status" class="admin-action-status"></span></div></fieldset>
      </form>`;
    bindDesignSettings();
  }

  function securityPage() {
    page.innerHTML = `<div class="security-grid"><details class="admin-card password-settings" open>
        <summary>修改登录密码</summary>
        <form id="password-settings" method="post" action="/admin/password">
          <label class="admin-field">当前密码<input type="password" name="current" autocomplete="current-password" required></label>
          <label class="admin-field">新密码<input type="password" name="new" autocomplete="new-password" minlength="6" maxlength="256" required aria-describedby="password-hint"></label>
          <label class="admin-field">确认新密码<input type="password" name="confirm" autocomplete="new-password" minlength="6" maxlength="256" required></label>
          <p id="password-hint">至少 6 位。保存后请使用新密码重新登录。</p>
          <p class="form-error" role="alert" hidden></p>
          <button type="submit" class="primary">保存新密码</button>
        </form>
      </details>
      <section class="admin-card"><h3>导出公开内容</h3><p>导出已发布内容和站点设置，用于更新静态站点。草稿不会写入导出文件。</p><div class="admin-export"><button type="button" class="secondary" id="export-site">下载 content.js</button><span class="admin-action-status" id="export-result" role="status"></span></div></section></div>`;
    const passwordForm = page.querySelector('#password-settings');
    passwordForm.addEventListener('submit', async event => {
      event.preventDefault();
      const button = passwordForm.querySelector('button');
      if (button.disabled) return;
      const error = passwordForm.querySelector('[role=alert]');
      const values = Object.fromEntries(new FormData(passwordForm));
      error.hidden = true;
      if (values.new !== values.confirm) {
        error.textContent = '两次输入的新密码不一致。';
        error.hidden = false;
        passwordForm.elements.confirm.focus();
        return;
      }
      button.disabled = true;
      button.textContent = '正在保存…';
      try {
        await api(values,'/admin/password');
        passwordForm.reset();
        location.assign('/admin?password=changed');
      } catch (reason) {
        error.textContent = reason.message;
        error.hidden = false;
        button.disabled = false;
        button.textContent = '保存新密码';
      }
    });
    page.querySelector('#export-site').addEventListener('click', async event => {
      const button = event.currentTarget;
      if (button.disabled) return;
      const result = page.querySelector('#export-result');
      button.disabled = true;
      showStatus(result,'正在准备导出…','pending');
      try {
        const response = await fetch('/content.js');
        if (!response.ok) throw new Error();
        download('content.js',await response.text(),'text/javascript;charset=utf-8');
        showStatus(result,'已发起下载。','success');
      } catch {
        showStatus(result,'公开内容导出失败，请重试。','error');
      } finally { button.disabled = false; }
    });
  }

  function documentEditorControl(root, {markdown = '', id, label, limit, acceptLegacyDraft, onEdit}) {
    const {signal} = (editorEvents = new AbortController());
    const editorNav = page.querySelector('.admin-editor-nav');
    let mode = 'document';
    let activeRange = null;
    const undoStack = [];
    const redoStack = [];
    let savedDocument = null;
    let beforeInput = null;
    let composing = false;
    let applyingEdit = false;
    let legacy = '';
    if (acceptLegacyDraft && !id) {
      try { legacy = localStorage.getItem('itfetter-draft') || ''; } catch {}
    }
    root.innerHTML = `<div class="editor-toolbar"><div class="editor-modes" role="group" aria-label="正文编辑模式"><button type="button" data-mode="document">文档编辑</button><button type="button" data-mode="source">Markdown</button><button type="button" data-mode="preview">预览</button></div><div class="admin-export"><button type="button" class="secondary" data-image-upload>插入图片</button><input type="file" accept="${imageFormats}" multiple hidden data-image-file><button type="button" class="secondary" data-export>导出 .md</button></div></div>
      <div class="select-all-hint" hidden>
        <span role="status">连续按下 <span data-shortcut>Ctrl+A</span> 以选中全文</span>
        <button type="button">不再提醒</button>
      </div>
      <div class="editor-upload-feedback" data-upload-feedback>
        <div class="editor-upload-head">
          <div class="admin-action-status editor-upload-status" data-editor-status role="status" aria-live="polite"></div>
          <div class="editor-upload-actions" data-upload-actions hidden>
            <button type="button" class="secondary" data-upload-retry hidden>重试失败项</button>
            <button type="button" class="editor-upload-dismiss" data-upload-dismiss hidden>收起提示</button>
          </div>
        </div>
        <ul class="editor-upload-list" data-upload-list aria-label="图片上传结果" hidden></ul>
      </div>
      ${legacy ? '<button type="button" class="secondary" data-restore>带入原浏览器草稿</button>' : ''}<div id="article-canvas"></div>`;
    const canvas = root.querySelector('#article-canvas');
    // 操作栏放在编辑区外，避免按钮文字进入正文、撤销记录和 Markdown。
    const codeBars = new Map();
    const languageNames = {python:'Python',json:'JSON',javascript:'JavaScript',typescript:'TypeScript',sql:'SQL',bash:'Bash',yaml:'YAML',text:'纯文本'};
    function createCodeBar(pre, select) {
      const bar = document.createElement('div');
      bar.className = 'editor-code-bar';
      bar.innerHTML = `<button type="button" data-wrap aria-pressed="false" aria-label="自动换行">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18M3 11h14a4 4 0 0 1 0 8h-5m3-3-3 3 3 3M3 17h4"/></svg>
        <span><span data-cancel hidden>取消</span><span class="wrap-prefix">自动</span>换行</span></button>
        <button type="button" data-copy-code aria-live="polite"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="7" width="13" height="14" rx="2"/><path d="M8 4V3h12v14h-1"/></svg><span>复制</span></button>`;
      bar.prepend(select);
      const wrap = bar.querySelector('[data-wrap]');
      const copy = bar.querySelector('[data-copy-code]');
      const feedback = copy.querySelector('span');
      let timer;
      for (const button of [wrap,copy]) button.onmousedown = event => event.preventDefault();
      function updateWrap() {
        const enabled = pre.classList.contains('code-wrapped');
        wrap.setAttribute('aria-pressed',String(enabled));
        bar.querySelector('[data-cancel]').hidden = !enabled;
      }
      updateWrap();
      wrap.onclick = () => {
        pre.classList.toggle('code-wrapped');
        updateWrap();
        pre.scrollLeft = 0;
        alignNumbers(pre);
      };
      copy.onclick = async () => {
        try {
          await navigator.clipboard.writeText(pre.innerText);
          feedback.textContent = '已复制';
        } catch {
          feedback.textContent = '请手动复制';
        }
        clearTimeout(timer);
        timer = setTimeout(() => { feedback.textContent = '复制'; },1800);
      };
      pre.closest('.document-workspace').append(bar);
      return bar;
    }

    // 用相同宽度的只读行测量折行高度，续行留空，不向可编辑文本插入换行符。
    function alignNumbers(pre) {
      const source = pre.innerText;
      const lines = source.split('\n');
      if (!pre.classList.contains('code-wrapped') || lines.length < 2) {
        pre.dataset.lines = lines.map((_,i) => i+1).join('\n');
        return;
      }
      const width = pre.getBoundingClientRect().width;
      const controls = codeBars.get(pre);
      if (controls?.source === source && controls.width === width) {
        pre.dataset.lines = controls.numbers;
        return;
      }
      const mirror = document.createElement('pre');
      mirror.className = 'code-wrapped code-measure';
      mirror.style.width = width + 'px';
      mirror.setAttribute('aria-hidden','true');
      for (const line of lines) {
        const row = document.createElement('div');
        row.textContent = line || ' ';
        mirror.append(row);
      }
      pre.closest('.document-workspace').append(mirror);
      const height = parseFloat(getComputedStyle(mirror).lineHeight);
      pre.dataset.lines = Array.from(mirror.children,(row,i) =>
        String(i+1) + '\n'.repeat(Math.max(1,Math.round(row.getBoundingClientRect().height / height)))
      ).join('').trimEnd();
      mirror.remove();
      if (controls) Object.assign(controls,{source,width,numbers:pre.dataset.lines});
    }

    function positionLanguages() {
      for (const [pre, {bar}] of codeBars) {
        const box = pre.getBoundingClientRect();
        const origin = bar.parentElement.getBoundingClientRect();
        bar.style.left = (box.left - origin.left + 4) + 'px';
        bar.style.top = (box.top - origin.top + 2) + 'px';
        bar.style.width = Math.max(0,box.width - 10) + 'px';
      }
    }
    const codeSizes = new ResizeObserver(entries => {
      for (const {target} of entries) if (target.classList.contains('code-wrapped')) alignNumbers(target);
      positionLanguages();
    });
    signal.addEventListener('abort', () => codeSizes.disconnect(), {once:true});
    canvas.addEventListener('load',positionLanguages,{capture:true,signal});
    window.blogMarkdown.watchCode(canvas,signal, blocks => {
      for (const [pre,{bar}] of codeBars) {
        if (canvas.contains(pre)) continue;
        codeSizes.unobserve(pre);
        bar.remove();
        codeBars.delete(pre);
      }
      for (const pre of blocks) {
        let select = codeBars.get(pre)?.select;
        const label = pre.dataset.language || '';
        if (!select) {
          select = document.createElement('select');
          select.className = 'code-language';
          select.setAttribute('aria-label','代码语言');
          select.add(new Option('自动识别',''));
          for (const [key,name] of Object.entries(languageNames)) select.add(new Option(name,key));
          if (label && !Object.hasOwn(languageNames,label)) select.add(new Option(label,label));
          select.addEventListener('change', () => applyEdit(() => {
            if (select.value) pre.dataset.language = select.value;
            else delete pre.dataset.language;
          }));
          const bar = createCodeBar(pre,select);
          codeBars.set(pre,{bar,select});
          codeSizes.observe(pre);
        }
        if (pre.classList.contains('code-wrapped')) alignNumbers(pre);
        const detected = languageNames[pre.dataset.caption];
        select.options[0].textContent = !label && detected ? '自动识别 · ' + detected : '自动识别';
        select.value = label;
      }
      positionLanguages();
    });
    const exportButton = root.querySelector('[data-export]');
    const imageButton = root.querySelector('[data-image-upload]');
    const imagePicker = root.querySelector('[data-image-file]');
    const editorStatus = root.querySelector('[data-editor-status]');
    const uploadActions = root.querySelector('[data-upload-actions]');
    const retryButton = root.querySelector('[data-upload-retry]');
    const dismissUploadButton = root.querySelector('[data-upload-dismiss]');
    const uploadList = root.querySelector('[data-upload-list]');
    const typeButtons = Object.entries(types).map(([type,label]) => `<button type="button" data-type="${type}" aria-label="${label}" title="${label}">${blockIcon(type)}</button>`).join('');
    let documentEditor = null;
    let menu = null;
    let menuOptions = null;
    let selectionToolbar = null;
    let imageToolbar = null;
    let selectedImage = null;
    let colorPalette = null;
    let tablePicker = null;
    let tableTools = null;
    let tableMenu = null;
    let activeTable = null;
    let tableTarget = null;
    let tableFormat = null;
    let formatCell = null;
    let rangeCells = [];
    let menuBlock = null;
    let hoverOpened = false;
    let uploading = false;
    let uploadBatch = [];
    let uploadRun = null;

    function positionBlockOptions() {
      const handle = menu.querySelector('summary').getBoundingClientRect();
      const topEdge = editorNav.getBoundingClientRect().bottom + 8;
      const bottomEdge = window.innerHeight - 8;
      const rightEdge = document.documentElement.clientWidth - 8;
      if (handle.bottom <= topEdge || handle.top >= bottomEdge) {
        menu.open = false;
        hoverOpened = false;
        return;
      }
      menuOptions.style.maxHeight = `${bottomEdge - topEdge}px`;
      const {width,height} = menuOptions.getBoundingClientRect();
      const spaceLeft = handle.left - 8;
      const spaceRight = rightEdge - handle.right;
      const beside = Math.max(spaceLeft,spaceRight) >= width;
      const left = spaceLeft >= width ? handle.left - width + 1 : beside ? handle.right - 1 : handle.left;
      const start = beside ? handle.top : handle.bottom - 1;
      const end = beside ? handle.bottom - height : handle.top - height + 1;
      const top = start + height <= bottomEdge ? start : end;
      menuOptions.style.left = `${Math.max(8,Math.min(left,rightEdge - width))}px`;
      menuOptions.style.top = `${Math.max(topEdge,Math.min(top,bottomEdge - height))}px`;
    }

    const linkPanel = document.createElement('div');
    linkPanel.className = 'editor-link-panel';
    linkPanel.hidden = true;
    linkPanel.innerHTML = `
      <div data-link-actions>
        <a target="_blank" rel="noopener noreferrer"><span></span></a>
        <div><button type="button" data-link-copy>复制链接</button><button type="button" data-link-edit>编辑</button><button type="button" data-link-remove>取消链接</button></div>
      </div>
      <form hidden>
        <label>显示文字<input name="caption" autocomplete="off"></label>
        <label>链接地址<input name="address" inputmode="url" placeholder="https://" autocomplete="off" spellcheck="false"></label>
        <p role="alert" hidden></p>
        <div><button type="button" data-link-cancel>取消</button><button class="primary" type="submit">确定</button></div>
      </form>`;
    document.body.append(linkPanel);
    const linkActions = linkPanel.querySelector('[data-link-actions]');
    const linkForm = linkPanel.querySelector('form');
    const linkError = linkForm.querySelector('p');
    const linkOpen = linkActions.querySelector('a');
    const linkCopy = linkActions.querySelector('[data-link-copy]');
    let linkTarget = null;
    let linkRange = null;
    let linkTimer;
    signal.addEventListener('abort',() => {
      clearTimeout(linkTimer);
      linkPanel.remove();
    });

    function hideLink() {
      clearTimeout(linkTimer);
      linkPanel.hidden = true;
      linkTarget = linkRange = null;
    }

    function positionLink() {
      if (linkPanel.hidden) return;
      if (!linkTarget?.isConnected && !linkRange?.startContainer.isConnected) return hideLink();
      const anchor = linkTarget || linkRange;
      const rect = anchor.getBoundingClientRect();
      const viewport = window.visualViewport;
      const top = viewport?.offsetTop || 0;
      const bottom = top + (viewport?.height || innerHeight);
      const {width,height} = linkPanel.getBoundingClientRect();
      const y = rect.bottom + height + 14 < bottom ? rect.bottom + 6 : rect.top - height - 6;
      if (linkForm.hidden && (rect.bottom < top || rect.top > bottom)) return hideLink();
      linkPanel.style.top = Math.max(top+8,Math.min(y,bottom-height-8))+'px';
      linkPanel.style.left = Math.max(8,Math.min(rect.left,document.documentElement.clientWidth-width-8))+'px';
    }

    function showLink(anchor,edit,range) {
      clearTimeout(linkTimer);
      linkTarget = anchor;
      linkRange = range?.cloneRange();
      linkPanel.hidden = false;
      linkActions.hidden = edit;
      linkForm.hidden = !edit;
      linkError.hidden = true;
      if (edit) {
        selectionToolbar.hidden = true;
        showColorPalette(false);
        closeTableMenu();
        linkForm.elements.caption.value = anchor ? anchor.textContent : range.toString();
        linkForm.elements.address.value = anchor?.getAttribute('href') || '';
        linkForm.elements.address.focus({preventScroll:true});
        linkForm.elements.address.select();
      } else {
        linkOpen.href = anchor.href;
        linkOpen.firstElementChild.textContent = anchor.href;
        linkOpen.title = '打开链接 · ' + anchor.href;
        linkCopy.textContent = '复制链接';
      }
      positionLink();
    }

    function editSelectedLink() {
      const range = activeRange;
      if (!range) return;
      const {startContainer:start,endContainer:end} = range;
      const anchor = (start.nodeType === 1 ? start : start.parentElement).closest('a[href]');
      if (anchor?.contains(end)) return showLink(anchor,true);
      const content = range.cloneContents();
      const block = blockAt(start);
      if (content.querySelector('a') && block) {
        const existing = [...block.querySelectorAll('a[href]')].find(a => range.intersectsNode(a));
        if (existing && existing.textContent === range.toString()) return showLink(existing,true);
      }
      if (!block || block !== blockAt(end) || cellAt(start) !== cellAt(end) ||
          block.closest('pre') || content.querySelector('a,img,br,code') || inlineCodeAt(range)) {
        showStatus(editorStatus,'请在同一段内选择普通文字。','error');
        return;
      }
      showLink(null,true,range);
    }

    function cancelLink() {
      const range = linkRange;
      const anchor = linkTarget;
      hideLink();
      if (range) {
        documentEditor.focus({preventScroll:true});
        selectRange(range);
      } else if (anchor) placeCursor(anchor,false,true);
    }

    linkForm.onsubmit = event => {
      event.preventDefault();
      const label = linkForm.elements.caption.value.trim();
      const address = linkForm.elements.address.value.trim();
      let url;
      try { url = new URL(address); } catch {}
      if (!/^https?:\/\//i.test(address) || !url || /[\s<>"]/.test(address) || /[\[\]]/.test(label)) {
        linkError.textContent = /[\[\]]/.test(label) ? '显示文字不能包含方括号。' : '请输入完整的 http:// 或 https:// 网址。';
        linkError.hidden = false;
        positionLink();
        return;
      }
      const range = linkRange;
      const anchor = linkTarget || document.createElement('a');
      const isNew = !linkTarget;
      hideLink();
      documentEditor.focus({preventScroll:true});
      if (range) selectRange(range);
      applyEdit(() => {
        anchor.href = address;
        anchor.target = '_blank';
        anchor.rel = 'noopener noreferrer';
        if (isNew) {
          const selected = range.extractContents();
          if (label && label === selected.textContent) anchor.append(selected);
          else anchor.textContent = label || url.hostname;
          range.insertNode(anchor);
        } else if (label !== anchor.textContent) {
          const first = document.createTreeWalker(anchor,NodeFilter.SHOW_TEXT).nextNode();
          if (first) {
            const tail = document.createRange();
            tail.selectNodeContents(anchor);
            tail.setStartAfter(first);
            tail.deleteContents();
            first.data = label || url.hostname;
          } else anchor.textContent = label || url.hostname;
        }
        const caret = document.createRange();
        caret.setStartAfter(anchor);
        caret.collapse(true);
        selectRange(caret);
      });
    };
    linkActions.querySelector('[data-link-edit]').onclick = () => showLink(linkTarget,true);
    linkForm.querySelector('[data-link-cancel]').onclick = cancelLink;
    linkActions.querySelector('[data-link-remove]').onclick = () => {
      const anchor = linkTarget;
      hideLink();
      documentEditor.focus({preventScroll:true});
      applyEdit(() => {
        const range = document.createRange();
        range.setStartAfter(anchor);
        range.collapse(true);
        anchor.replaceWith(...anchor.childNodes);
        selectRange(range);
      });
    };
    linkCopy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(linkOpen.href);
        linkCopy.textContent = '已复制';
      } catch {
        const range = document.createRange();
        range.selectNodeContents(linkOpen);
        selectRange(range);
        linkCopy.textContent = '请手动复制';
      }
    };
    function delayHideLink() {
      clearTimeout(linkTimer);
      if (linkForm.hidden && !linkPanel.contains(document.activeElement)) linkTimer = setTimeout(hideLink,260);
    }
    linkPanel.onpointerenter = () => clearTimeout(linkTimer);
    linkPanel.onpointerleave = event => { if (event.pointerType === 'mouse') delayHideLink(); };
    canvas.addEventListener('pointerover', event => {
      const a = event.target.closest('a[href]');
      if (event.pointerType !== 'mouse' || event.buttons || !documentEditor?.contains(a) ||
          (!linkPanel.hidden && !linkForm.hidden) || !getSelection().isCollapsed) return;
      showLink(a,false);
    });
    canvas.addEventListener('pointerout',event => {
      if (event.pointerType === 'mouse' && linkTarget?.contains(event.target)) delayHideLink();
    });
    document.addEventListener('pointerdown',event => {
      if (!linkPanel.contains(event.target)) hideLink();
    },{signal});
    document.addEventListener('keydown',event => {
      if (event.key === 'Escape' && !linkPanel.hidden) {
        event.preventDefault();
        event.stopPropagation();
        if (linkForm.hidden) hideLink();
        else cancelLink();
      }
    },{capture:true,signal});
    window.visualViewport?.addEventListener('resize',positionLink,{signal});
    window.visualViewport?.addEventListener('scroll',positionLink,{signal});

    function inlineCodeAt(range) {
      const code = range.startContainer.parentElement?.closest('code');
      return code?.contains(range.endContainer) ? code : null;
    }

    function showColorPalette(show) {
      colorPalette.hidden = !show;
      const trigger = selectionToolbar.querySelector('[data-color-toggle]');
      trigger.setAttribute('aria-expanded',String(show));
      if (!show) return;
      const bounds = trigger.getBoundingClientRect();
      const {width,height} = colorPalette.getBoundingClientRect();
      const topEdge = editorNav.getBoundingClientRect().bottom + 8;
      const bottomEdge = window.innerHeight - 8;
      const below = bounds.bottom + 9;
      const above = bounds.top - height - 9;
      const top = below + height <= bottomEdge || above < topEdge ? below : above;
      colorPalette.style.left = `${Math.max(8,Math.min(bounds.right - width,document.documentElement.clientWidth - width - 8))}px`;
      colorPalette.style.top = `${Math.max(topEdge,Math.min(top,bottomEdge - height))}px`;
    }

    function positionSelectionToolbar() {
      if (tableTarget || !activeRange || activeRange.collapsed || !activeRange.toString().trim() || menu.open) {
        selectionToolbar.hidden = true;
        showColorPalette(false);
        return;
      }
      const block = blockAt(activeRange.startContainer);
      const endBlock = blockAt(activeRange.endContainer);
      const rangeBounds = activeRange.getBoundingClientRect();
      const topEdge = editorNav.getBoundingClientRect().bottom + 8;
      if (block?.closest('pre') || endBlock?.closest('pre') || !rangeBounds.width ||
          rangeBounds.bottom < topEdge || rangeBounds.top >= window.innerHeight) {
        selectionToolbar.hidden = true;
        showColorPalette(false);
        return;
      }
      selectionToolbar.hidden = false;
      const {width,height} = selectionToolbar.getBoundingClientRect();
      const right = document.documentElement.clientWidth - width - 8;
      const above = rangeBounds.top - height - (tableTarget?.hasAttribute('data-table-all') ? 44 : 8);
      const below = rangeBounds.bottom + 8;
      selectionToolbar.style.left = `${Math.max(8,Math.min(rangeBounds.left,right))}px`;
      selectionToolbar.style.top = `${Math.max(topEdge,Math.min(above >= topEdge ? above : below,window.innerHeight - height - 8))}px`;
      for (const button of selectionToolbar.querySelectorAll('[data-format]')) {
        const command = button.dataset.format;
        button.setAttribute('aria-pressed',String(command === 'code' ? Boolean(inlineCodeAt(activeRange)) : document.queryCommandState(command)));
      }
      selectionToolbar.querySelector('[data-format=code]').disabled = !block || block !== endBlock ||
        cellAt(activeRange.startContainer) !== cellAt(activeRange.endContainer);
      if (!colorPalette.hidden) showColorPalette(true);
    }

    function cellAt(node) {
      return (node?.nodeType === 3 ? node.parentElement : node)?.closest?.('td,th');
    }

    function blockAt(node) {
      if (node?.nodeType === 3) node = node.parentElement;
      if (!node || node === documentEditor || !documentEditor?.contains(node)) return null;
      const block = node.closest('[data-block-type=table],[data-block-type=callout]') || node.closest('li,pre,blockquote,h1,h2,h3,h4,h5,h6,p,div');
      return block === documentEditor ? null : block;
    }

    function positionMenu(block) {
      if (menuBlock !== block) menuBlock?.classList.remove('block-menu-target');
      menuBlock = block;
      menu.hidden = !block;
      positionTableTools(block?.matches('[data-block-type=table]') ? block : null);
      if (!block) return;
      menu.style.top = `${block.getBoundingClientRect().top - documentEditor.getBoundingClientRect().top}px`;
      const type = block.dataset.blockType || ({li:block.parentElement.localName,pre:'code',blockquote:'quote'})[block.localName] || block.localName;
      menu.querySelector('.block-type').innerHTML = blockIcon(type);
      menu.querySelector('summary').setAttribute('aria-label',`当前块操作，${type === 'table' ? '表格' : types[type] || '正文'}`);
      for (const button of menu.querySelectorAll('[data-type]')) {
        button.disabled = type === 'table';
        button.classList.toggle('current-type',button.dataset.type === type);
      }
      menu.querySelector('[data-action=up]').disabled = !block.previousElementSibling;
      menu.querySelector('[data-action=down]').disabled = !block.nextElementSibling;
      menu.querySelector('[data-action=remove]').disabled = false;
    }

    function trackSelection(showHandle = true) {
      const selection = window.getSelection();
      if (!selection.rangeCount || !documentEditor?.contains(selection.anchorNode) || !documentEditor.contains(selection.focusNode)) return;
      activeRange = selection.getRangeAt(0).cloneRange();
      if (showHandle && !menu.open) {
        const {startContainer,startOffset} = activeRange;
        const block = blockAt(startContainer) || (startContainer === documentEditor &&
          (blockAt(documentEditor.childNodes[startOffset]) || blockAt(documentEditor.childNodes[startOffset - 1]))) ||
          documentEditor.firstElementChild;
        positionMenu(block);
      }
    }

    function startImageResize(event) {
      const handle = event.target.closest('[data-corner]');
      if (!handle || !selectedImage || event.button !== 0) return;
      event.preventDefault();
      const img = selectedImage;
      const {width,height} = img.getBoundingClientRect();
      const original = img.style.width;
      const align = img.dataset.align || 'left';
      const corner = handle.dataset.corner;
      const container = img.parentElement.clientWidth;
      let next = original;
      handle.setPointerCapture(event.pointerId);
      handle.onpointermove = move => {
        const dx = (move.clientX - event.clientX) * (corner.endsWith('e') ? 1 : -1);
        const dy = (move.clientY - event.clientY) * (corner.startsWith('s') ? 1 : -1);
        const delta = (dx * width + dy * height) * width / (width * width + height * height);
        next = Math.min(100, Math.max(10, Math.round((width + delta) * 100 / container))) + '%';
        img.style.width = next;
        positionImageToolbar();
      };
      handle.onlostpointercapture = end => {
        handle.onpointermove = handle.onlostpointercapture = null;
        img.style.width = original;
        if (!cancelled && next !== original) applyEdit(() => {
          img.dataset.align = align;
          img.style.width = next;
        });
        positionImageToolbar();
      };
      let cancelled = false;
      handle.onpointercancel = () => { cancelled = true; };
    }

    function positionImageToolbar() {
      if (!selectedImage || !selectedImage.isConnected || !documentEditor?.contains(selectedImage)) {
        selectImage(null);
        return;
      }
      const bounds = selectedImage.getBoundingClientRect();
      const topEdge = editorNav.getBoundingClientRect().bottom + 8;
      const bottomEdge = window.innerHeight - 8;
      if (!bounds.width || !bounds.height || bounds.bottom < topEdge || bounds.top >= bottomEdge) {
        imageToolbar.hidden = true;
        return;
      }
      imageToolbar.hidden = false;
      const frame = imageToolbar.querySelector('.image-corners');
      Object.assign(frame.style, {left:bounds.left+'px',top:bounds.top+'px',width:bounds.width+'px',height:bounds.height+'px'});
      for (const button of imageToolbar.querySelectorAll('[data-align]')) {
        button.setAttribute('aria-pressed',button.dataset.align === (selectedImage.dataset.align || 'left'));
      }
      const {width,height} = imageToolbar.getBoundingClientRect();
      const right = document.documentElement.clientWidth - width - 8;
      const above = bounds.top - height - 8;
      const below = bounds.bottom + 8;
      const top = above >= topEdge ? above : below + height <= bottomEdge ? below : Math.max(topEdge,bounds.top + 8);
      imageToolbar.style.left = `${Math.max(8,Math.min(bounds.left,right))}px`;
      imageToolbar.style.top = `${Math.max(topEdge,Math.min(top,bottomEdge - height))}px`;
    }

    let imageViewer;
    let previewCandidate;
    function previewImage(img) {
      const viewer = document.createElement('dialog');
      imageViewer = viewer;
      viewer.className = 'editor-viewer';
      viewer.setAttribute('aria-label', '图片预览');
      viewer.innerHTML = `<button type="button" aria-label="关闭预览" autofocus>×</button>
        <div class="viewer-stage"><img alt=""></div>
        <div class="viewer-controls">
          <button type="button" aria-label="缩小">−</button>
          <output></output>
          <button type="button" aria-label="放大">+</button>
          <button type="button">1:1</button>
          <button type="button">适应窗口</button>
        </div>`;
      const stage = viewer.querySelector('.viewer-stage');
      const photo = stage.querySelector('img');
      const [close, minus, plus, actual, fit] = viewer.querySelectorAll('button');
      let scale;
      function zoom(value) {
        scale = value;
        photo.style.width = photo.naturalWidth * scale + 'px';
        viewer.querySelector('output').textContent = Math.round(scale * 100) + '%';
        stage.scrollLeft = (stage.scrollWidth - stage.clientWidth) / 2;
        stage.scrollTop = (stage.scrollHeight - stage.clientHeight) / 2;
        minus.disabled = scale <= 0.1;
        plus.disabled = scale >= 5;
      }
      const resize = new ResizeObserver(() => {
        if (photo.naturalWidth && viewer.open) fit.click();
      });
      fit.onclick = () => zoom(Math.min(stage.clientWidth / photo.naturalWidth, stage.clientHeight / photo.naturalHeight));
      minus.onclick = () => zoom(scale / 1.25);
      plus.onclick = () => zoom(scale * 1.25);
      actual.onclick = () => zoom(1);
      close.onclick = () => viewer.close();
      stage.onclick = event => { if (event.target === stage) viewer.close(); };
      viewer.onclose = () => {
        resize.disconnect();
        viewer.remove();
        imageViewer = null;
        selectImage(img);
      };
      document.body.append(viewer);
      viewer.showModal();
      photo.alt = img.alt;
      photo.onload = () => resize.observe(viewer);
      photo.src = img.src;
    }

    function selectImage(img) {
      if (selectedImage && selectedImage !== img) selectedImage.classList.remove('is-selected-image');
      selectedImage = img?.isConnected && documentEditor?.contains(img) ? img : null;
      if (!imageToolbar) return;
      const actions = imageToolbar.querySelector('[data-image-actions]');
      const altEditor = imageToolbar.querySelector('[data-image-alt-editor]');
      if (!selectedImage) {
        actions.hidden = false;
        altEditor.hidden = true;
        imageToolbar.hidden = true;
        return;
      }
      const range = document.createRange();
      range.setStartBefore(selectedImage);
      range.collapse(true);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      selectedImage.classList.add('is-selected-image');
      selectionToolbar.hidden = true;
      showColorPalette(false);
      hoverOpened = false;
      menu.open = false;
      closeTableMenu();
      const meta = imageToolbar.querySelector('[data-image-meta]');
      meta.textContent = selectedImage.naturalWidth && selectedImage.naturalHeight ?
        `${selectedImage.naturalWidth} × ${selectedImage.naturalHeight}` : '图片';
      actions.hidden = false;
      altEditor.hidden = true;
      if (!documentEditor.contains(document.activeElement)) documentEditor.focus({preventScroll:true});
      positionImageToolbar();
    }

    document.addEventListener('selectionchange', () => {
      if (dragEnd) return;
      if (!hint.hidden && (!getSelection().rangeCount || getSelection().getRangeAt(0) !== selectedCodeRange)) hideHint();
      if (imageViewer || !documentEditor || selectionToolbar.contains(document.activeElement) || imageToolbar?.contains(document.activeElement)) return;
      const selection = window.getSelection();
      if (documentEditor.contains(selection.anchorNode) && documentEditor.contains(selection.focusNode)) {
        if (selectedImage) {
          const anchorBlock = blockAt(selection.anchorNode);
          if (selection.toString().trim() || (anchorBlock && !anchorBlock.contains(selectedImage))) {
            selectImage(null);
          }
        }
        if (formatCell && (!selection.isCollapsed || !formatCell.contains(selection.anchorNode))) closeTableMenu();
        if (tableTarget?.hasAttribute('data-table-all') && (selection.isCollapsed || selection.anchorNode !== activeTable)) closeTableMenu();
        trackSelection();
        positionSelectionToolbar();
      } else {
        selectImage(null);
        selectionToolbar.hidden = true;
        showColorPalette(false);
      }
    }, {signal});
    function positionOverlays() {
      positionLink();
      if (!documentEditor) return;
      positionLanguages();
      if (menu.open) positionBlockOptions();
      if (!selectionToolbar.hidden) positionSelectionToolbar();
      if (selectedImage) positionImageToolbar();
      if (activeTable && !tableTools.hidden) positionTableTools(activeTable);
      else if (formatCell) positionTableFormat();
    }
    window.addEventListener('scroll',positionOverlays,{signal,passive:true});
    window.addEventListener('resize',positionOverlays,{signal});
    document.addEventListener('sidebarresize',positionOverlays,{signal});
    canvas.addEventListener('scroll',positionOverlays,{capture:true,passive:true});

    function paintTableSize(choice) {
      const row = Number(choice.dataset.rows);
      const column = Number(choice.dataset.columns);
      tablePicker.querySelector('output').value = `${row} 行 × ${column} 列`;
      for (const tile of tablePicker.querySelectorAll('[data-rows]')) {
        tile.classList.toggle('picked',Number(tile.dataset.rows) <= row && Number(tile.dataset.columns) <= column);
        tile.tabIndex = tile === choice ? 0 : -1;
      }
    }

    function createTableFormatBar() {
      const bar = document.createElement('div');
      bar.className = 'table-format';
      bar.hidden = true;
      bar.setAttribute('role','group');
      bar.setAttribute('aria-label','单元格格式');
      const icons = [
        ['left','左对齐','M4 5h16M4 10h10M4 15h16M4 20h10'],
        ['center','居中','M4 5h16M7 10h10M4 15h16M7 20h10'],
        ['right','右对齐','M4 5h16M10 10h10M4 15h16M10 20h10'],
        ['top','顶端对齐','M3 4h18M12 20V8m-4 4 4-4 4 4'],
        ['middle','垂直居中','M3 12h18M12 2v6m-3-3 3 3 3-3M12 22v-6m-3 3 3-3 3 3'],
        ['bottom','底端对齐','M3 20h18M12 4v12m-4-4 4 4 4-4']
      ];
      bar.innerHTML = `<button type="button" data-fill-toggle aria-label="单元格背景颜色" title="单元格背景颜色" aria-expanded="false">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 11 8-8 8 8-8 8zM4 2l7 7M3 11h16"/><path fill="currentColor" d="M20 14q-4 6 0 6t0-6"/></svg><i></i></button>
        <div class="cell-colors" role="group" aria-label="单元格背景颜色" hidden>
        ${['default',...Object.keys(highlightColors)].map(key=>{
          const label = key==='default' ? '清除底色' : colorLabels[key];
          return `<button type="button" data-cell-fill="${key}" title="${label}" aria-label="${label}"><i style="background:${key==='default'?'':schemeColor(highlightColors[key])}"></i></button>`;
        }).join('')}</div>
        ${icons.map(([value,title,path],i)=>`<button type="button" data-cell-prop="${i<3?'horizontal':'vertical'}" value="${value}" title="${title}" aria-label="${title}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg></button>`).join('')}`;
      bar.onmousedown = event => event.preventDefault();
      bar.onclick = event => {
        const button = event.target.closest('button');
        if (!button) return;
        event.stopPropagation();
        if (button.hasAttribute('data-fill-toggle')) {
          showCellColors(bar.querySelector('.cell-colors').hidden);
          return;
        }
        const cells = selectedCells();
        applyEdit(() => {
          for (const cell of cells) {
            if (button.dataset.cellProp) cell.dataset[button.dataset.cellProp] = button.value;
            else {
              const fill = button.dataset.cellFill;
              if (fill === 'default') delete cell.dataset.fill;
              else cell.dataset.fill = fill;
              cell.style.backgroundColor = fill==='default' ? '' : schemeColor(highlightColors[fill]);
            }
          }
        });
        showCellColors(false);
        positionTableTools(activeTable);
        refreshTableFormat();
      };
      return bar;
    }

    function selectedCells() {
      if (rangeCells.length) return rangeCells;
      if (formatCell) return [formatCell];
      const table = activeTable.querySelector('table');
      const {axis,index} = tableTarget.dataset;
      if (axis === 'row') return [...table.rows[index].cells];
      if (axis === 'column') return [...table.rows].map(row => row.cells[index]);
      return [...table.querySelectorAll('td,th')];
    }

    function showCellColors(open) {
      tableFormat.querySelector('.cell-colors').hidden = !open;
      tableFormat.querySelector('[data-fill-toggle]').setAttribute('aria-expanded',String(open));
    }

    function refreshTableFormat() {
      const cells = selectedCells();
      const common = key => {
        const value = cell => cell.dataset[key] || (key==='horizontal' ? cell.dataset.align || 'left' : key==='vertical' ? 'top' : 'default');
        const first = value(cells[0]);
        return cells.every(cell=>value(cell)===first) ? first : '';
      };
      const state = {fill:common('fill'),horizontal:common('horizontal'),vertical:common('vertical')};
      for (const b of tableFormat.querySelectorAll('[data-cell-prop],[data-cell-fill]')) {
        b.setAttribute('aria-pressed',String(b.dataset.cellProp ? state[b.dataset.cellProp]===b.value : state.fill===b.dataset.cellFill));
      }
      tableFormat.querySelector('[data-fill-toggle] i').style.background = highlightColors[state.fill] ? schemeColor(highlightColors[state.fill]) : '';
      positionTableFormat();
    }

    function positionTableFormat() {
      if (!tableTarget && !formatCell) return;
      const rect = activeTable.getBoundingClientRect();
      const edge = editorNav.getBoundingClientRect().bottom + 6;
      tableFormat.hidden = rect.bottom < edge || rect.top > innerHeight;
      if (tableFormat.hidden) return;
      const {width,height} = tableFormat.getBoundingClientRect();
      const left = Math.max(6,Math.min(rect.left,document.documentElement.clientWidth-width-6));
      const top = Math.max(edge,rect.top-height-39);
      tableFormat.style.left = left+'px';
      tableFormat.style.top = top+'px';
      tableFormat.querySelector('.cell-colors').classList.toggle('above',top > edge+100);
    }


    function closeTableMenu() {
      for (const cell of rangeCells) cell.classList.remove('range-cell');
      rangeCells = [];
      if (formatCell) formatCell.classList.remove('format-cell');
      formatCell = null;
      tableFormat.hidden = true;
      showCellColors(false);
      tableMenu.hidden = true;
      if (tableTarget?.hasAttribute('data-table-all')) tableTarget.setAttribute('aria-pressed','false');
      else tableTarget?.setAttribute('aria-expanded','false');
      tableTarget = null;
      tableTools.querySelector('.table-guide').hidden = true;
    }

    function sizeColumns(table, widths) {
      table.toggleAttribute('data-sized',!!widths);
      table.style.width = widths ? widths.reduce((a,b)=>a+b,0)+'px' : '';
      [...table.rows[0].cells].forEach((cell,i) => cell.style.width = widths ? widths[i]+'px' : '');
    }

    function startTableResize(event) {
      if (event.button !== 0 || !event.isPrimary) return;
      event.preventDefault();
      const handle = event.currentTarget;
      closeTableMenu();
      const block = activeTable;
      const table = block.querySelector('table');
      const column = handle.dataset.resize === 'column';
      const index = Number(handle.dataset.index);
      const cells = [...table.rows[0].cells];
      const widths = cells.map(cell => Math.round(cell.getBoundingClientRect().width));
      const row = table.rows[column ? 0 : index];
      const start = column ? widths[index] : Math.round(row.getBoundingClientRect().height);
      const before = snapshot();
      const oldHeight = row.style.height;
      const previous = table.hasAttribute('data-sized') ? widths.slice() : null;
      const coordinate = column ? 'clientX' : 'clientY';
      let moved = false;
      handle.setPointerCapture(event.pointerId);
      handle.classList.add('dragging');
      handle.onpointermove = move => {
        const delta = Math.round(move[coordinate] - event[coordinate]);
        if (!moved && Math.abs(delta)<2) return;
        moved = true;
        const value = Math.min(4096, Math.max(column ? 64 : 40,start+delta));
        if (column) {
          widths[index] = value;
          sizeColumns(table,widths);
        } else row.style.height = value+'px';
        positionTableTools(block);
      };
      function finish(end) {
        handle.onpointermove = handle.onlostpointercapture = handle.onpointercancel = null;
        handle.classList.remove('dragging');
        if (!moved) return;
        if (end.type === 'pointercancel') {
          if (column) sizeColumns(table,previous);
          else row.style.height = oldHeight;
        } else {
          sync();
          record(before);
        }
        positionTableTools(block);
        positionLanguages();
      }
      handle.onpointercancel = handle.onlostpointercapture = finish;
    }

    function columnName(index) {
      let name = '';
      for (let n = index + 1; n > 0; n = Math.floor((n-1)/26)) {
        name = String.fromCharCode(65+(n-1)%26) + name;
      }
      return name;
    }

    function positionTableTools(block, rebuild = false) {
      if (!tableTools || !tableMenu) return;
      const changed = block !== activeTable;
      activeTable = block?.isConnected ? block : null;
      tableTools.hidden = !activeTable;
      if (changed || !activeTable || rebuild) closeTableMenu();
      if (!activeTable) return;
      const table = activeTable.querySelector('table');
      const columns = [...table.rows[0].cells];
      const rows = [...table.rows];
      if (changed || rebuild || tableTools.querySelectorAll('[data-axis]').length !== rows.length + columns.length) {
        for (const [axis,items,label] of [['column',columns,'列'],['row',rows,'行']]) {
          tableTools.querySelector(`[data-rail=${axis}]`).innerHTML = items.map((_,index) =>
            `<button type="button" data-axis="${axis}" data-index="${index}" aria-controls="table-axis-menu" aria-expanded="false" aria-label="第 ${index + 1} ${label}操作" title="第 ${index + 1} ${label}操作">${axis === 'column' ? columnName(index) : index+1}</button><span aria-hidden="true" data-resize="${axis}" data-index="${index}"></span>`).join('');
        }
        for (const handle of tableTools.querySelectorAll('[data-resize]')) handle.onpointerdown = startTableResize;
      }
      const origin = tableTools.getBoundingClientRect();
      const bounds = activeTable.getBoundingClientRect();
      const corner = tableTools.querySelector('[data-table-all]');
      corner.style.left = (bounds.left - origin.left - 32)+'px';
      corner.style.top = (bounds.top - origin.top - 32)+'px';
      for (const button of tableTools.querySelectorAll('[data-axis]')) {
        const column = button.dataset.axis === 'column';
        const rect = (column ? columns : rows)[button.dataset.index].getBoundingClientRect();
        const left = Math.max(rect.left,bounds.left);
        const width = Math.min(rect.right,bounds.right) - left;
        button.hidden = column && width < 18;
        button.style.left = (column ? left - origin.left : bounds.left - origin.left - 32)+'px';
        button.style.top = (column ? bounds.top - origin.top - 32 : rect.top - origin.top)+'px';
        if (column) button.style.width = Math.max(0,width)+'px';
        else button.style.height = rect.height+'px';
        const handle = button.nextElementSibling;
        handle.hidden = column && (rect.right < bounds.left || rect.right > bounds.right+1);
        handle.style.left = column ? (rect.right - origin.left)+'px' : button.style.left;
        handle.style.top = column ? button.style.top : (rect.bottom - origin.top)+'px';
      }
      if (tableTarget) {
        if (tableTarget.hidden) closeTableMenu();
        else if (tableTarget === corner) tableGuide(corner);
        else positionTableMenu();
      }
      positionTableFormat();
    }

    function positionTableMenu() {
      const anchor = tableTarget.getBoundingClientRect();
      const rect = tableMenu.getBoundingClientRect();
      const topEdge = editorNav.getBoundingClientRect().bottom + 8;
      const bottomEdge = window.innerHeight - 8;
      if (anchor.bottom < topEdge || anchor.top > bottomEdge) {
        closeTableMenu();
        return;
      }
      const top = anchor.bottom + rect.height <= bottomEdge ? anchor.bottom : anchor.top - rect.height;
      tableMenu.style.top = `${Math.max(topEdge,top)}px`;
      const maxLeft = document.documentElement.clientWidth - rect.width - 8;
      let left = anchor.left;
      if (tableTarget.dataset.axis === 'column' && top >= anchor.bottom) {
        left = anchor.right + 4 <= maxLeft ? anchor.right + 4 : anchor.left - rect.width - 4;
        if (left < 8) left = anchor.right + 4;
      }
      tableMenu.style.left = `${Math.max(8,Math.min(left,maxLeft))}px`;
      tableGuide(tableTarget);
    }

    function tableGuide(button) {
      const guide = tableTools.querySelector('.table-guide');
      guide.hidden = !button;
      if (!button) return;
      const table = activeTable.querySelector('table');
      const column = button.dataset.axis === 'column';
      const index = Number(button.dataset.index);
      const target = (button.hasAttribute('data-table-all') ? table : column ? table.rows[0].cells[index] : table.rows[index]).getBoundingClientRect();
      const bounds = activeTable.getBoundingClientRect();
      const origin = tableTools.getBoundingClientRect();
      const left = column ? Math.max(target.left,bounds.left) : bounds.left;
      const top = column ? bounds.top : target.top;
      guide.style.left = `${left - origin.left}px`;
      guide.style.top = `${top - origin.top}px`;
      guide.style.width = `${(column ? Math.min(target.right,bounds.right) : bounds.right) - left}px`;
      guide.style.height = `${(column ? bounds.top + activeTable.clientHeight : target.bottom) - top}px`;
    }

    function syncExportState() {
      const empty = !markdown.trim();
      exportButton.disabled = empty;
      exportButton.title = empty ? '输入正文内容后即可导出 .md' : '';
    }

    function sync() {
      markdown = markdownSource(readDocument(documentEditor));
      syncExportState();
      onEdit();
    }

    function selectRange(range) {
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
    }

    function writeBelow(block) {
      selectImage(null);
      applyEdit(() => {
        const p = document.createElement('p');
        p.append(document.createElement('br'));
        block.after(p);
        placeCursor(p);
        p.scrollIntoView({block:'nearest'});
      });
    }

    root.addEventListener('click', event => {
      const last = documentEditor?.lastElementChild;
      if (event.target === documentEditor && last?.matches('.table-scroll,table,pre') &&
          event.clientY >= last.getBoundingClientRect().bottom) writeBelow(last);
    });

    function placeCursor(node, atStart = true, preventScroll = false) {
      const range = document.createRange();
      range.selectNodeContents(node);
      range.collapse(atStart);
      documentEditor.focus({preventScroll});
      selectRange(range);
      trackSelection();
    }

    function snapshot() {
      trackSelection(false);
      const content = documentEditor.cloneNode(true);
      content.querySelectorAll('.block-menu-target,.is-selected-image,.format-cell,.range-cell,[class=""]').forEach(node => {
        node.classList.remove('block-menu-target','is-selected-image','format-cell','range-cell');
        if (!node.className) node.removeAttribute('class');
      });
      const point = (node, offset) => {
        if (!documentEditor.contains(node)) return null;
        const path = [];
        for (; node !== documentEditor; node = node.parentNode) {
          path.unshift([...node.parentNode.childNodes].indexOf(node));
        }
        return {path,offset};
      };
      return {html:content.innerHTML,markdown,start:point(activeRange?.startContainer,activeRange?.startOffset),end:point(activeRange?.endContainer,activeRange?.endOffset)};
    }

    function record(previous, current = snapshot()) {
      if (!previous) return;
      if (previous.html === current.html && previous.markdown === current.markdown) return;
      undoStack.push(previous);
      if (undoStack.length > 60) undoStack.shift();
      redoStack.length = 0;
    }

    function applyEdit(edit) {
      const previous = snapshot();
      applyingEdit = true;
      try { edit(); } finally { applyingEdit = false; }
      const current = snapshot();
      if (previous.html === current.html) return;
      sync();
      trackSelection();
      current.markdown = markdown;
      record(previous,current);
    }

    function restoreSnapshot(state) {
      selectImage(null);
      hoverOpened = false;
      menu.open = false;
      positionMenu(null);
      documentEditor.innerHTML = state.html;
      activeRange = null;
      documentEditor.focus();
      const endpoint = point => point?.path.reduce((node,index) => node?.childNodes[index],documentEditor);
      const start = endpoint(state.start);
      const end = endpoint(state.end);
      if (start && end) {
        const range = document.createRange();
        const limit = node => node.nodeType === 3 ? node.length : node.childNodes.length;
        range.setStart(start,Math.min(state.start.offset,limit(start)));
        range.setEnd(end,Math.min(state.end.offset,limit(end)));
        selectRange(range);
      } else {
        placeCursor(documentEditor.lastElementChild || documentEditor,false);
      }
      markdown = state.markdown;
      syncExportState();
      onEdit();
      trackSelection();
    }

    function stepHistory(isUndo) {
      const from = isUndo ? undoStack : redoStack;
      const to = isUndo ? redoStack : undoStack;
      const state = from.pop();
      if (!state) return;
      to.push(snapshot());
      restoreSnapshot(state);
    }

    function paint() {
      hideLink();
      root.querySelectorAll('[data-mode]').forEach(button => button.setAttribute('aria-pressed',String(button.dataset.mode === mode)));
      syncExportState();
      syncUploadControls();
      documentEditor = null;
      menuBlock = null;
      selectedImage = null;
      imageToolbar = null;
      activeTable = null;
      tableTarget = null;
      formatCell = null;
      rangeCells = [];
      finishCellDrag();
      hoverOpened = false;
      activeRange = null;
      beforeInput = null;
      composing = false;
      if (mode === 'source') {
        canvas.innerHTML = `<label class="admin-field editor-source">Markdown 正文<textarea maxlength="${limit}" placeholder="支持标准 Markdown 语法…">${escape(markdown)}</textarea></label>`;
      } else if (mode === 'preview') {
        canvas.innerHTML = `<div class="editor-preview reading">${renderMarkdown(parseMarkdown(markdown),true) || '<p class="subtle">还没有正文。</p>'}</div>`;
      } else {
        canvas.innerHTML = `<div class="document-workspace"><details class="block-menu" hidden><summary aria-label="当前块操作"><span class="block-type" aria-hidden="true">T</span><span aria-hidden="true">⋮⋮</span></summary><div class="block-options"><div class="block-type-grid" role="group" aria-label="块类型">${typeButtons}</div><p>格式</p><button type="button" data-command="bold">加粗</button><p>块操作</p><button type="button" data-action="add">在下方添加</button><button type="button" data-action="up" disabled>上移</button><button type="button" data-action="down" disabled>下移</button><button type="button" data-action="remove" disabled>删除此块</button>
          <div class="table-picker" hidden><div class="table-picker-head"><button type="button" data-table-back aria-label="返回块类型">←</button><span>插入表格</span><output></output></div><div class="table-size-grid" role="group" aria-label="选择表格行列数">
            ${Array.from({length:64},(_,i) => {
              const rows = Math.floor(i / 8) + 1;
              const columns = i % 8 + 1;
              return `<button type="button" data-rows="${rows}" data-columns="${columns}" aria-label="${rows} 行 ${columns} 列" tabindex="-1"></button>`;
            }).join('')}
          </div></div></div></details>
          <div class="document-editor reading" contenteditable="true" role="textbox" aria-label="${label}" aria-multiline="true" spellcheck="false">${renderMarkdown(parseMarkdown(markdown)) || '<p><br></p>'}</div>
          <div class="table-tools" hidden><div class="table-guide" hidden></div><button type="button" data-table-all aria-pressed="false" title="选中整个表格" aria-label="选中整个表格"></button><div data-rail="column" role="group" aria-label="表格列操作"></div><div data-rail="row" role="group" aria-label="表格行操作"></div></div>
          <div id="table-axis-menu" class="table-axis-menu" role="group" aria-label="表格行列操作" hidden><button type="button" data-axis-action="before"></button><button type="button" data-axis-action="after"></button><button type="button" data-axis-action="delete"></button></div>
          </div><p class="subtle editor-hint">指向正文块可打开左侧菜单，空白块也可以按 /。</p>`;
        documentEditor = canvas.querySelector('.document-editor');
        menu = canvas.querySelector('.block-menu');
        menuOptions = menu.querySelector('.block-options');
        tablePicker = menuOptions.querySelector('.table-picker');
        tableTools = canvas.querySelector('.table-tools');
        tableMenu = canvas.querySelector('.table-axis-menu');
        tableFormat = createTableFormatBar();
        tableMenu.after(tableFormat);
        selectionToolbar = document.createElement('div');
        selectionToolbar.className = 'selection-toolbar';
        selectionToolbar.hidden = true;
        selectionToolbar.setAttribute('role','group');
        selectionToolbar.setAttribute('aria-label','选中文字格式');
        selectionToolbar.innerHTML = '<button type="button" data-format="bold" aria-label="加粗" title="加粗"><b>B</b></button><button type="button" data-format="italic" aria-label="斜体" title="斜体"><i>I</i></button><button type="button" data-format="strikeThrough" aria-label="删除线" title="删除线"><s>S</s></button><button type="button" data-format="code" aria-label="行内代码" title="行内代码">&lt;/&gt;</button>';
        selectionToolbar.insertAdjacentHTML('beforeend',`<button type="button" data-link-add title="编辑链接 (Ctrl+K)" aria-label="编辑链接"><svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 15l6-6M8 10l-3 3a4.25 4.25 0 0 0 6 6l3-3M16 14l3-3a4.25 4.25 0 0 0-6-6l-3 3"/></svg></button><button type="button" class="color-trigger" data-color-toggle aria-label="文字颜色" title="文字颜色" aria-expanded="false" aria-controls="selection-colors"><span aria-hidden="true">A</span><i aria-hidden="true"></i></button>
          <div id="selection-colors" class="color-palette" role="group" aria-label="文字配色" hidden>
            <div>字体颜色</div><div class="color-swatches">${swatches('ink',inkColors,'字体颜色')}</div>
            <div>背景颜色</div><div class="color-swatches">${swatches('highlight',highlightColors,'背景颜色')}</div>
            <button type="button" class="color-reset" data-color-reset>恢复默认</button>
          </div><button type="button" data-clear-format aria-label="清除格式" title="清除格式"><i>T</i><sub>×</sub></button>`);
        colorPalette = selectionToolbar.querySelector('.color-palette');
        documentEditor.after(selectionToolbar);
        imageToolbar = document.createElement('div');
        imageToolbar.className = 'image-toolbar';
        imageToolbar.hidden = true;
        imageToolbar.setAttribute('role','group');
        imageToolbar.setAttribute('aria-label','图片操作');
        imageToolbar.innerHTML = `<span class="image-toolbar-meta mono" data-image-meta></span>
          <div class="image-corners" aria-hidden="true">${['nw','ne','sw','se'].map(c => `<span data-corner="${c}"></span>`).join('')}</div>
          <div class="image-toolbar-actions" data-image-actions>
            <div class="image-align">${[['left','左对齐'],['center','居中'],['right','右对齐']].map(([value,label]) =>
              `<button type="button" data-align="${value}" aria-label="${label}" title="${label}"><i></i></button>`).join('')}</div>
            <button type="button" data-image-action="alt">替代文字</button>
            <button type="button" data-image-action="below">下方换行</button>
            <button type="button" class="image-toolbar-danger" data-image-action="delete">删除图片</button>
          </div>
          <div class="image-alt-editor" data-image-alt-editor hidden>
            <input type="text" maxlength="150" placeholder="输入图片说明（alt）" aria-label="图片替代文字" data-image-alt-input>
            <button type="button" data-image-action="save-alt">确定</button>
            <button type="button" data-image-action="cancel-alt">取消</button>
          </div>`;
        imageToolbar.addEventListener('pointerdown',startImageResize);
        selectionToolbar.after(imageToolbar);
        menu.addEventListener('toggle', event => {
          if (event.currentTarget !== menu) return;
          menuBlock?.classList.toggle('block-menu-target',menu.open);
          if (menu.open) {
            selectionToolbar.hidden = true;
            showColorPalette(false);
            closeTableMenu();
            positionBlockOptions();
          } else tablePicker.hidden = true;
        });
        if (savedDocument?.markdown === markdown) documentEditor.innerHTML = savedDocument.html;
        else if (savedDocument) record(savedDocument);
        savedDocument = null;
      }
    }

    function insertTableRow(table, index = table.rows.length) {
      const row = table.tBodies[0].insertRow(index - 1);
      [...table.rows[0].cells].forEach(cell => {
        const next = row.insertCell();
        if (cell.dataset.align) next.dataset.align = cell.dataset.align;
        next.append(document.createElement('br'));
      });
      return row.cells[0];
    }

    function moveCell(from,to) {
      to.replaceChildren(...from.childNodes);
      for (const key of ['fill','horizontal','vertical']) {
        if (from.dataset[key]) to.dataset[key] = from.dataset[key];
        else delete to.dataset[key];
        delete from.dataset[key];
      }
      to.style.backgroundColor = from.style.backgroundColor;
      from.style.backgroundColor = '';
    }

    function changeTable(axis, index, action) {
      const block = activeTable;
      const table = block.querySelector('table');
      const after = action === 'after' ? 1 : 0;
      let target;
      if (axis === 'column') {
        for (const row of table.rows) {
          if (action === 'delete') row.deleteCell(index);
          else {
            const cell = document.createElement(row === table.rows[0] ? 'th' : 'td');
            if (cell.localName === 'th') cell.scope = 'col';
            cell.append(document.createElement('br'));
            row.insertBefore(cell,row.cells[index + after] || null);
          }
        }
        if (table.hasAttribute('data-sized')) sizeColumns(table,[...table.rows[0].cells].map(cell=>parseInt(cell.style.width,10)||148));
        target = table.rows[0].cells[Math.min(index + after,table.rows[0].cells.length - 1)];
      } else if (action === 'delete' && index) {
        table.deleteRow(index);
        target = table.rows[Math.min(index,table.rows.length - 1)].cells[0];
      } else if (action === 'delete') {
        const header = table.rows[0];
        const firstRow = table.rows[1];
        [...header.cells].forEach((cell,i) => moveCell(firstRow.cells[i],cell));
        header.style.height = firstRow.style.height;
        firstRow.remove();
        target = header.cells[0];
      } else if (index || after) {
        target = insertTableRow(table,index + after);
      } else {
        const header = table.rows[0];
        const firstRow = insertTableRow(table,1).parentElement;
        firstRow.style.height = header.style.height;
        header.style.height = '';
        [...header.cells].forEach((cell,i) => {
          moveCell(cell,firstRow.cells[i]);
          cell.append(document.createElement('br'));
        });
        target = header.cells[0];
      }
      closeTableMenu();
      placeCursor(target);
      positionTableTools(block,true);
    }

    function replaceBlock(block, replacement) {
      if (block.localName !== 'li') {
        block.replaceWith(replacement);
        return;
      }
      const list = block.parentElement;
      const rest = list.cloneNode(false);
      if (list.localName === 'ol') rest.start = list.start + [...list.children].indexOf(block) + 1;
      while (block.nextElementSibling) rest.append(block.nextElementSibling);
      list.after(replacement);
      if (rest.children.length) replacement.after(rest);
      block.remove();
      if (!list.children.length) list.remove();
    }

    function changeBlock(button, block) {
      hoverOpened = false;
      menu.open = false;
      if (!block) return;
      const action = button.dataset.action;
      if (action === 'remove') {
        const parent = block.parentElement;
        const container = parent === documentEditor ? block : parent;
        const next = block.nextElementSibling || container.nextElementSibling;
        const previous = block.previousElementSibling || container.previousElementSibling;
        block.remove();
        if (parent !== documentEditor && !parent.children.length) parent.remove();
        if (!documentEditor.children.length) documentEditor.innerHTML = '<p><br></p>';
        const neighbor = next || previous || documentEditor.firstElementChild;
        const cells = neighbor.querySelectorAll('th,td');
        placeCursor((next ? cells[0] : cells[cells.length - 1]) || neighbor, !previous || Boolean(next), true);
        return;
      }
      const range = activeRange?.cloneRange() || document.createRange();
      if (!block.contains(range.startContainer) || (!button.dataset.command && !block.contains(range.endContainer))) {
        range.selectNodeContents(block);
        range.collapse(true);
      }
      documentEditor.focus();
      selectRange(range);
      if (action === 'add' && block) {
        const after = block.localName === 'li' ? block.parentElement : block;
        const paragraph = document.createElement('p');
        paragraph.append(document.createElement('br'));
        after.after(paragraph);
        placeCursor(paragraph);
        return;
      }
      if (action === 'up' || action === 'down') {
        if (action === 'up') block.previousElementSibling.before(block);
        else block.nextElementSibling.after(block);
        placeCursor(block);
        return;
      }

      const type = button.dataset.rows ? 'table' : button.dataset.type;
      if (type === 'callout') {
        if (block.dataset.blockType !== 'callout') {
          const callout = document.createElement('div');
          callout.className = 'markdown-callout';
          callout.dataset.blockType = 'callout';
          if (block.localName === 'pre') callout.textContent = block.innerText;
          else callout.append(...block.childNodes);
          replaceBlock(block,callout);
          placeCursor(callout,false);
        }
        return;
      }
      if (block.matches('pre') && type === 'p') {
        // formatBlock leaves the nested code element active for subsequent typing.
        const paragraph = document.createElement('p');
        paragraph.innerText = block.innerText;
        if (!paragraph.hasChildNodes()) paragraph.append(document.createElement('br'));
        replaceBlock(block,paragraph);
        placeCursor(paragraph,false);
        return;
      }
      if (block.dataset.blockType === 'callout' && type && type !== 'table' && type !== 'code') {
        const paragraph = document.createElement('p');
        paragraph.append(...block.childNodes);
        block.replaceWith(paragraph);
        placeCursor(paragraph);
        block = paragraph;
      }
      if (type === 'table') {
        const after = block.localName === 'li' ? block.parentElement : block;
        const width = Number(button.dataset.columns);
        const rows = Array.from({length:Number(button.dataset.rows)},() => Array(width).fill(''));
        after.insertAdjacentHTML('afterend',renderMarkdown([{type:'table',rows,alignment:Array(width).fill('---')}]));
        const table = after.nextElementSibling;
        if (block.localName === 'p' && !block.textContent.trim()) block.remove();
        placeCursor(table.querySelector('th'));
      } else if (type === 'code' && block.localName !== 'pre') {
        const code = document.createElement('code');
        code.textContent = block.innerText;
        const pre = document.createElement('pre');
        pre.append(code);
        const prefix = document.createRange();
        prefix.selectNodeContents(block);
        prefix.setEnd(range.startContainer,range.startOffset);
        const start = prefix.toString().length;
        prefix.setEnd(range.endContainer,range.endOffset);
        const end = prefix.toString().length;
        replaceBlock(block,pre);
        if (code.firstChild) {
          range.setStart(code.firstChild,Math.min(start,code.textContent.length));
          range.setEnd(code.firstChild,Math.min(end,code.textContent.length));
          selectRange(range);
        } else {
          pre.append(document.createElement('br'));
          placeCursor(pre);
        }
      } else if (type === 'ul' || type === 'ol') document.execCommand(type === 'ul' ? 'insertUnorderedList' : 'insertOrderedList');
      else if (type) document.execCommand('formatBlock',false,({quote:'blockquote',code:'pre'})[type] || type);
      else if (button.dataset.command) document.execCommand(button.dataset.command);
      trackSelection();
    }

    root.addEventListener('click', async event => {
      if (event.target.closest('[data-link-add]')) return editSelectedLink();
      const link = event.target.closest('a[href]');
      if (documentEditor?.contains(link)) {
        event.preventDefault();
        if (getSelection().isCollapsed) showLink(link,false);
        return;
      }
      if (menu?.contains(event.target) && event.target.closest('summary')) {
        event.preventDefault();
        if (hoverOpened) hoverOpened = false;
        else {
          menu.open = !menu.open;
          if (menu.open) positionBlockOptions();
        }
        return;
      }
      if (documentEditor?.contains(event.target) && event.target.matches('img.article-image')) {
        event.preventDefault();
        const preview = previewCandidate === event.target;
        previewCandidate = null;
        if (preview && event.target.naturalWidth) {
          if (selectedImage !== event.target) selectImage(event.target);
          return previewImage(event.target);
        }
        selectImage(event.target);
        positionMenu(blockAt(event.target));
        return;
      }
      const button = event.target.closest('button');
      if (selectedImage && !imageToolbar?.contains(event.target)) selectImage(null);
      if (!button) {
        if (documentEditor?.contains(event.target)) {
          hoverOpened = false;
          menu.open = false;
          trackSelection();
          const cell = event.target.closest('th,td');
          if (cell && !rangeCells.length && getSelection().isCollapsed) {
            positionMenu(cell.closest('.table-scroll'));
            formatCell = cell;
            cell.classList.add('format-cell');
            refreshTableFormat();
          }
        }
        return;
      }
      if (button.dataset.align && selectedImage && imageToolbar.contains(button)) {
        applyEdit(() => { selectedImage.dataset.align = button.dataset.align; });
        positionImageToolbar();
        return;
      }
      if (button.dataset.imageAction && selectedImage) {
        const action = button.dataset.imageAction;
        const actions = imageToolbar.querySelector('[data-image-actions]');
        const altEditor = imageToolbar.querySelector('[data-image-alt-editor]');
        const altInput = imageToolbar.querySelector('[data-image-alt-input]');
        if (action === 'alt') {
          actions.hidden = true;
          altEditor.hidden = false;
          altInput.value = selectedImage.alt === '正文图片' ? '' : selectedImage.alt;
          positionImageToolbar();
          altInput.focus();
          altInput.select();
        } else if (action === 'cancel-alt') {
          altEditor.hidden = true;
          actions.hidden = false;
          positionImageToolbar();
          imageToolbar.querySelector('[data-image-action=alt]').focus();
        } else if (action === 'save-alt') {
          const nextAlt = altInput.value.trim() || '正文图片';
          applyEdit(() => { selectedImage.alt = nextAlt; });
          altEditor.hidden = true;
          actions.hidden = false;
          positionImageToolbar();
          imageToolbar.querySelector('[data-image-action=alt]').focus();
        } else if (action === 'below') {
          const block = blockAt(selectedImage) || selectedImage.closest('p,div') || documentEditor.lastElementChild;
          selectImage(null);
          const next = block?.nextElementSibling;
          if (next?.matches('p') && !next.querySelector('img')) {
            placeCursor(next,true);
          } else {
            applyEdit(() => {
              const paragraph = document.createElement('p');
              paragraph.append(document.createElement('br'));
              (block || documentEditor).insertAdjacentElement(block ? 'afterend' : 'beforeend',paragraph);
              placeCursor(paragraph,true);
            });
          }
        } else if (action === 'delete') {
          const img = selectedImage;
          const block = blockAt(img);
          selectImage(null);
          applyEdit(() => {
            const parent = img.parentElement;
            img.remove();
            if (parent && parent !== documentEditor && !parent.textContent.trim() && !parent.querySelector('img,table,pre')) {
              const next = parent.nextElementSibling;
              const previous = parent.previousElementSibling;
              parent.remove();
              if (!documentEditor.children.length) documentEditor.innerHTML = '<p><br></p>';
              placeCursor(next || previous || documentEditor.firstElementChild,Boolean(next));
            } else {
              placeCursor(block || documentEditor.firstElementChild,false);
            }
          });
        }
        return;
      }
      if ('readWrap' in button.dataset && canvas.contains(button)) return window.blogMarkdown.toggleCodeWrap(button);
      if ('copy' in button.dataset && canvas.contains(button)) {
        try {
          await navigator.clipboard.writeText(button.closest('.code-panel').querySelector('code').textContent);
          button.textContent = '已复制';
        } catch { button.textContent = '请手动复制'; }
        return;
      }
      if (button.dataset.mode) {
        if (mode === button.dataset.mode) return;
        if (documentEditor) savedDocument = snapshot();
        mode = button.dataset.mode;
        paint();
      } else if ('restore' in button.dataset) {
        if (markdown.trim() && !await confirmAction('替换当前正文？','将用原浏览器草稿替换当前正文。','替换正文')) return;
        if (documentEditor) savedDocument = snapshot();
        markdown = legacy;
        onEdit();
        paint();
      } else if ('export' in button.dataset) {
        download(`${root.closest('form').dataset.itemId || id || 'itfetter-draft'}.md`,markdown,'text/markdown;charset=utf-8');
        showStatus(editorStatus,'已发起下载。','success');
      } else if (button.hasAttribute('data-table-all')) {
        closeTableMenu();
        menu.open = false;
        const range = document.createRange();
        range.selectNode(activeTable.querySelector('table'));
        documentEditor.focus({preventScroll:true});
        selectRange(range);
        tableTarget = button;
        button.setAttribute('aria-pressed','true');
        tableGuide(button);
        refreshTableFormat();
      } else if (button.dataset.axis) {
        if (tableTarget === button) {
          closeTableMenu();
          return;
        }
        closeTableMenu();
        menu.open = false;
        selectionToolbar.hidden = true;
        showColorPalette(false);
        if (!getSelection().isCollapsed) getSelection().removeAllRanges();
        tableTarget = button;
        const row = button.dataset.axis === 'row';
        const table = activeTable.querySelector('table');
        const label = row ? '行' : '列';
        const [before,after,remove] = tableMenu.querySelectorAll('button');
        before.textContent = `在${row ? '上方' : '左侧'}插入${label}`;
        after.textContent = `在${row ? '下方' : '右侧'}插入${label}`;
        remove.textContent = `删除此${label}`;
        remove.disabled = (row ? table.rows.length : table.rows[0].cells.length) === 1;
        remove.title = remove.disabled ? `表格至少保留一${label}` : '';
        tableMenu.hidden = false;
        button.setAttribute('aria-expanded','true');
        positionTableMenu();
        if (tableTarget) refreshTableFormat();
        if (event.detail === 0 && !tableMenu.hidden) before.focus();
      } else if (button.dataset.axisAction && tableTarget) {
        const {axis,index} = tableTarget.dataset;
        applyEdit(() => changeTable(axis,Number(index),button.dataset.axisAction));
      } else if (menu?.contains(button)) {
        const block = menuBlock;
        if (button.dataset.type === 'table') {
          hoverOpened = false;
          tablePicker.hidden = false;
          const choice = tablePicker.querySelector('[data-rows="3"][data-columns="3"]');
          paintTableSize(choice);
          positionBlockOptions();
          if (event.detail === 0) choice.focus();
          return;
        }
        if ('tableBack' in button.dataset) {
          tablePicker.hidden = true;
          positionBlockOptions();
          menuOptions.querySelector('[data-type=table]').focus();
          return;
        }
        if (button.dataset.action === 'remove') {
          const top = window.scrollY;
          if (block?.textContent.trim() &&
              !await confirmAction('删除正文块？','可以在编辑器中撤销这次删除。','删除正文块',true)) return;
          applyEdit(() => changeBlock(button,block));
          window.scrollTo({top,behavior:'instant'});
        } else applyEdit(() => changeBlock(button,block));
      } else if ('colorToggle' in button.dataset) {
        showColorPalette(colorPalette.hidden);
        if (!colorPalette.hidden && event.detail === 0) colorPalette.querySelector('button').focus();
      } else if ((button.dataset.colorKind || 'colorReset' in button.dataset) && activeRange) {
        const {colorKind,color} = button.dataset;
        const swatch = getComputedStyle(button);
        const ink = color && color !== 'default' ? swatch.color : getComputedStyle(documentEditor).color;
        const background = color && color !== 'default' ? swatch.backgroundColor : 'transparent';
        const range = activeRange.cloneRange();
        documentEditor.focus();
        selectRange(range);
        applyEdit(() => {
          document.execCommand('styleWithCSS',false,true);
          if (!colorKind || colorKind === 'ink') document.execCommand('foreColor',false,ink);
          if (!colorKind || colorKind === 'highlight') document.execCommand('hiliteColor',false,background);
          document.execCommand('styleWithCSS',false,false);
        });
        showColorPalette(false);
        positionSelectionToolbar();
      } else if ('clearFormat' in button.dataset && activeRange) {
        const range = activeRange.cloneRange();
        documentEditor.focus();
        selectRange(range);
        applyEdit(() => {
          document.execCommand('unlink');
          document.execCommand('removeFormat');
        });
        showColorPalette(false);
        positionSelectionToolbar();
      } else if (button.dataset.format && activeRange) {
        const range = activeRange.cloneRange();
        documentEditor.focus();
        selectRange(range);
        applyEdit(() => {
          if (button.dataset.format !== 'code') {
            document.execCommand(button.dataset.format);
            return;
          }
          const existing = inlineCodeAt(range);
          if (existing) {
            const text = document.createTextNode(existing.textContent);
            existing.replaceWith(text);
            range.selectNodeContents(text);
            selectRange(range);
            return;
          }
          const code = document.createElement('code');
          code.textContent = range.toString();
          range.deleteContents();
          range.insertNode(code);
          range.selectNodeContents(code);
          selectRange(range);
        });
        positionSelectionToolbar();
      }
    });

    canvas.addEventListener('beforeinput', event => {
      if (applyingEdit || !documentEditor?.contains(event.target)) return;
      if (event.inputType === 'historyUndo' || event.inputType === 'historyRedo') {
        event.preventDefault();
        stepHistory(event.inputType === 'historyUndo');
      } else if (!composing) beforeInput = snapshot();
    });
    canvas.addEventListener('compositionstart', event => {
      if (!documentEditor?.contains(event.target)) return;
      beforeInput = snapshot();
      composing = true;
    });
    canvas.addEventListener('compositionend', () => {
      if (!composing) return;
      composing = false;
      sync();
      record(beforeInput);
      beforeInput = null;
    });
    canvas.addEventListener('input', event => {
      if (mode === 'source') {
        markdown = event.target.value;
        syncExportState();
        onEdit();
      } else if (!applyingEdit && !composing && documentEditor?.contains(event.target)) {
        sync();
        trackSelection();
        record(beforeInput);
        beforeInput = null;
      }
    });

    function changeListDepth(outdent) {
      const selection = getSelection();
      if (!selection.rangeCount) return false;
      const {startContainer,startOffset,endContainer,endOffset} = selection.getRangeAt(0);
      const first = blockAt(startContainer)?.closest('li');
      const last = blockAt(endContainer)?.closest('li');
      if (!first || first.parentElement !== last?.parentElement) return false;
      const list = first.parentElement;
      const parent = list.parentElement.closest('li');
      const previous = first.previousElementSibling;
      if (outdent ? !parent : !previous) return false;
      const siblings = [...list.children];
      const items = siblings.slice(siblings.indexOf(first),siblings.indexOf(last)+1);
      applyEdit(() => {
        if (outdent) {
          if (last.nextElementSibling) {
            const tail = document.createElement(list.localName);
            tail.append(...siblings.slice(siblings.indexOf(last)+1));
            last.append(tail);
          }
          parent.after(...items);
          if (!list.children.length) list.remove();
        } else {
          let child = previous.lastElementChild;
          if (child?.localName !== list.localName) {
            child = document.createElement(list.localName);
            previous.append(child);
          }
          child.append(...items);
        }
        const range = document.createRange();
        range.setStart(startContainer,startOffset);
        range.setEnd(endContainer,endOffset);
        selectRange(range);
      });
      return true;
    }

    function insertBlocks(blocks, range) {
      // Only normalize the blocks touched by the paste. Markdown omits empty paragraphs.
      const affected = range.cloneRange();
      for (const side of ['start','end']) {
        let node = range[side + 'Container'];
        if (node === documentEditor) continue;
        while (node.parentNode !== documentEditor) node = node.parentNode;
        if (side === 'start') affected.setStartBefore(node);
        else affected.setEndAfter(node);
      }
      const beforeRange = affected.cloneRange();
      beforeRange.setEnd(range.startContainer,range.startOffset);
      const afterRange = affected.cloneRange();
      afterRange.setStart(range.endContainer,range.endOffset);
      const before = readDocument(beforeRange.cloneContents());
      const after = readDocument(afterRange.cloneContents());
      const fragment = affected.createContextualFragment(renderMarkdown([...before,...blocks,...after]));
      const last = fragment.children[before.length + blocks.length - 1];
      affected.deleteContents();
      affected.insertNode(fragment);
      placeCursor(last,false);
    }

    function syncUploadControls() {
      const previewMode = mode === 'preview';
      const failedCount = uploadBatch.filter(item => item.status === 'error' && !item.inserted).length;
      const retrying = uploading && Boolean(uploadRun?.retry);
      imageButton.disabled = previewMode;
      if (!previewMode && uploading) {
        imageButton.setAttribute('aria-disabled','true');
        imageButton.setAttribute('aria-busy','true');
        imageButton.textContent = '上传中…';
      } else {
        imageButton.removeAttribute('aria-disabled');
        imageButton.removeAttribute('aria-busy');
        imageButton.textContent = '插入图片';
      }
      retryButton.hidden = !retrying && !failedCount;
      retryButton.disabled = previewMode;
      retryButton.title = previewMode && failedCount ? '切换到文档编辑或 Markdown 模式后可重试' : '';
      if (!previewMode && retrying) {
        retryButton.setAttribute('aria-disabled','true');
        retryButton.setAttribute('aria-busy','true');
        retryButton.textContent = '正在重试…';
      } else {
        retryButton.removeAttribute('aria-disabled');
        retryButton.removeAttribute('aria-busy');
        retryButton.textContent = failedCount > 1 ? `重试失败项（${failedCount}）` : '重试失败项';
      }
      dismissUploadButton.hidden = uploading || !uploadBatch.length;
      uploadActions.hidden = retryButton.hidden && dismissUploadButton.hidden;
    }

    function renderUploadList() {
      uploadList.hidden = !uploadBatch.length;
      uploadList.innerHTML = uploadBatch.map(item => {
        const detail = item.status === 'uploading' ? '上传中…' :
          item.status === 'uploaded' ? '已上传，待插入' :
          item.status === 'success' ? '已插入' :
          `失败：${item.error}`;
        return `<li class="editor-upload-item" data-upload-state="${item.status}"><span class="editor-upload-name">${escape(item.name)}</span><span class="editor-upload-detail">${escape(detail)}</span></li>`;
      }).join('');
      syncUploadControls();
    }

    function showUploadingStatus() {
      if (!uploadRun) return;
      const {retry, total, completed, duplicateNotice} = uploadRun;
      const progress = total > 1 ? `（已完成 ${completed} / ${total}）` : '';
      const base = retry ? `正在重试失败图片${progress}` : `正在上传图片${progress}`;
      showStatus(editorStatus, duplicateNotice ? `${base}，请等待当前上传完成后再操作。` : `${base}…`, 'pending');
    }

    function makeBatchItems(files) {
      const seen = new Map();
      return files.map((file, index) => {
        const rawName = file.name?.trim() || `粘贴图片 ${index + 1}`;
        const count = (seen.get(rawName) || 0) + 1;
        seen.set(rawName, count);
        return {
          file,
          name: count === 1 ? rawName : `${rawName} (${count})`,
          status: 'uploading',
          url: '',
          inserted: false,
          error: ''
        };
      });
    }

    function insertImageBlocks(blocks, target, range, sourceValue, sourceSelection) {
      if (!blocks.length) return;
      if (!target?.isConnected) {
        const insertedMarkdown = markdownSource(blocks);
        markdown = markdown.trimEnd() ? `${markdown.trimEnd()}\n\n${insertedMarkdown}` : insertedMarkdown;
        savedDocument = null;
        onEdit();
        paint();
        return;
      }
      if (sourceSelection) {
        const [start,end] = target.value === sourceValue ? sourceSelection : [target.selectionStart,target.selectionEnd];
        target.setRangeText(`\n\n${markdownSource(blocks)}\n\n`,start,end,'end');
        target.dispatchEvent(new Event('input',{bubbles:true}));
        return;
      }
      applyEdit(() => {
        const block = blockAt(range?.startContainer);
        if (!range || !documentEditor.contains(range.commonAncestorContainer) || block?.matches('pre,.code-panel,.table-scroll,table')) {
          const next = block?.nextElementSibling;
          (block || documentEditor).insertAdjacentHTML(block ? 'afterend' : 'beforeend',renderMarkdown(blocks) + (next ? '' : '<p><br></p>'));
          placeCursor(next || documentEditor.lastElementChild);
          return;
        }
        insertBlocks(blocks,range);
        const selection = window.getSelection();
        const inserted = blockAt(selection.anchorNode);
        if (!inserted?.matches('p') || !inserted.querySelector('img')) return;
        let next = inserted.nextElementSibling;
        if (!next) {
          inserted.insertAdjacentHTML('afterend','<p><br></p>');
          next = inserted.nextElementSibling;
        }
        placeCursor(next);
      });
    }

    async function runUpload(items, {retry = false} = {}) {
      if (!items.length || mode === 'preview') return;
      if (uploading) {
        if (uploadRun) uploadRun.duplicateNotice = true;
        showUploadingStatus();
        return;
      }
      const target = documentEditor || canvas.querySelector('textarea');
      const range = activeRange?.cloneRange();
      const sourceValue = documentEditor ? null : target.value;
      const sourceSelection = documentEditor ? null : [target.selectionStart,target.selectionEnd];
      items.forEach(item => {
        item.status = 'uploading';
        item.error = '';
      });
      uploading = true;
      uploadRun = {retry, total: items.length, completed: 0, duplicateNotice: false};
      showUploadingStatus();
      renderUploadList();
      try {
        await Promise.allSettled(items.map(async item => {
          try {
            const url = await uploadImage(item.file);
            if (signal.aborted) return;
            item.url = url;
            item.status = 'uploaded';
          } catch (error) {
            if (signal.aborted) return;
            item.status = 'error';
            item.error = error.message || '图片上传失败，请重试。';
          } finally {
            if (!signal.aborted && uploadRun) {
              uploadRun.completed += 1;
              showUploadingStatus();
              renderUploadList();
            }
          }
        }));
        if (signal.aborted) return;
        const ready = items.filter(item => item.status === 'uploaded' && !item.inserted && item.url);
        const blocks = ready.map(item => ({type:'p',text:`![正文图片](${item.url})`}));
        if (blocks.length) {
          insertImageBlocks(blocks,target,range,sourceValue,sourceSelection);
          ready.forEach(item => {
            item.inserted = true;
            item.status = 'success';
          });
        }
        const failed = uploadBatch.filter(item => item.status === 'error' && !item.inserted);
        const totalInserted = uploadBatch.filter(item => item.inserted).length;
        const newlyInserted = ready.length;
        let message;
        if (failed.length) {
          message = totalInserted
            ? `${retry && newlyInserted ? `重试成功 ${newlyInserted} 张，` : ''}已插入 ${totalInserted} 张，${failed.length} 张失败（${failed[0].error}）。`
            : `${failed.length > 1 ? `${failed.length} 张图片上传失败：` : ''}${failed[0].error}`;
        } else {
          message = retry
            ? `已重试插入 ${newlyInserted} 张，共 ${totalInserted} 张图片全部插入成功。`
            : `已插入 ${totalInserted} 张图片。`;
        }
        showStatus(editorStatus,message,failed.length ? 'error' : 'success');
      } finally {
        uploading = false;
        uploadRun = null;
        if (!signal.aborted) renderUploadList();
      }
    }

    function insertImages(files) {
      if (!files.length || mode === 'preview') return;
      if (uploading) {
        if (uploadRun) uploadRun.duplicateNotice = true;
        showUploadingStatus();
        return;
      }
      uploadBatch = makeBatchItems(files);
      return runUpload(uploadBatch, {retry: false});
    }

    function retryFailedImages() {
      if (mode === 'preview') return;
      if (uploading) {
        if (uploadRun) uploadRun.duplicateNotice = true;
        showUploadingStatus();
        return;
      }
      const failed = uploadBatch.filter(item => item.status === 'error' && !item.inserted);
      return runUpload(failed, {retry: true});
    }

    imageButton.onclick = () => {
      if (mode === 'preview') return;
      if (uploading) {
        if (uploadRun) uploadRun.duplicateNotice = true;
        showUploadingStatus();
        return;
      }
      imagePicker.click();
    };
    imagePicker.onchange = () => {
      const files = [...imagePicker.files];
      imagePicker.value = '';
      insertImages(files);
    };
    retryButton.onclick = () => retryFailedImages();
    dismissUploadButton.onclick = () => {
      if (uploading) return;
      uploadBatch = [];
      showStatus(editorStatus,'','idle');
      renderUploadList();
      imageButton.focus();
    };

    canvas.addEventListener('paste', event => {
      if (mode !== 'preview') {
        let files = [...(event.clipboardData?.files || [])].filter(file => file.type.startsWith('image/'));
        if (!files.length && event.clipboardData?.items) {
          files = [...event.clipboardData.items]
            .filter(item => item.kind === 'file' && item.type.startsWith('image/'))
            .map(item => item.getAsFile())
            .filter(Boolean);
        }
        if (files.length) {
          event.preventDefault();
          if (documentEditor) trackSelection(false);
          insertImages(files);
          return;
        }
      }
      if (!documentEditor?.contains(event.target)) return;
      const text = event.clipboardData.getData('text/plain');
      const html = event.clipboardData.getData('text/html');
      if (!text && !html) return;
      event.preventDefault();
      applyEdit(() => {
        const current = blockAt(activeRange?.startContainer);
        if (current?.closest('pre') || cellAt(activeRange?.startContainer)) {
          if (text) document.execCommand('insertText',false,text);
          return;
        }
        const blocks = clipboardBlocks(html,text);
        if (blocks.length === 1 && blocks[0].type === 'p') {
          document.execCommand('insertHTML',false,renderMarkdown(blocks).slice(3,-4));
        } else if (blocks.length && activeRange) {
          insertBlocks(blocks,activeRange);
        }
      });
    });

    document.addEventListener('pointermove', event => {
      if (!documentEditor || !menu || menu.open || tableTarget || event.buttons || event.pointerType === 'touch') return;
      if (tableTools.contains(event.target)) return;
      const table = event.target.closest('table');
      if (activeTable) {
        const bounds = activeTable.getBoundingClientRect();
        tableTools.hidden = !(table && activeTable.contains(table)) &&
          !(event.clientX >= bounds.left-32 && event.clientX <= bounds.right &&
            event.clientY >= bounds.top-32 && event.clientY <= bounds.bottom && !tableTools.hidden);
      }
      if (!documentEditor.contains(event.target) || (formatCell && !table)) return;
      const block = blockAt(event.target);
      if (block?.matches('.table-scroll') && !table) return;
      if (block && block !== menuBlock) positionMenu(block);
    },{signal});
    canvas.addEventListener('pointerover', event => {
      const choice = event.target.closest('[data-rows]');
      if (choice && event.pointerType !== 'touch') paintTableSize(choice);
      const axis = event.target.closest('[data-axis]');
      if (axis && !tableTarget && !menu.open) tableGuide(axis);
      if (event.pointerType === 'touch' || !menuBlock || menu.open || !menu.contains(event.target) || !event.target.closest('summary')) return;
      trackSelection(false);
      menu.open = true;
      positionBlockOptions();
      hoverOpened = true;
    });
    canvas.addEventListener('pointerout', event => {
      if (event.target.closest('[data-axis]') && !tableTarget) tableGuide(null);
      if (hoverOpened && menu.contains(event.target) && !menu.contains(event.relatedTarget)) {
        hoverOpened = false;
        menu.open = false;
      }
      if (event.pointerType === 'touch' && event.target.closest('[data-resize]')) return;
      if (dragStart || !documentEditor || !menu || menu.open || tableTarget || formatCell || !documentEditor.parentElement.contains(event.target)) return;
      if (!documentEditor.parentElement.contains(event.relatedTarget)) {
        positionMenu(null);
      }
    });
    canvas.addEventListener('mousedown', event => {
      if ((event.target.matches('img.article-image') || menu?.contains(event.target) || selectionToolbar?.contains(event.target) ||
           (imageToolbar?.contains(event.target) && !event.target.matches('input')) ||
           tableTools?.contains(event.target) || tableMenu?.contains(event.target)) && event.button === 0) {
        trackSelection(false);
        // Keep the browser's text selection while the pointer operates either toolbar.
        event.preventDefault();
      }
    });
    // Leave native text selection alone until the mouse crosses a cell boundary.
    let dragStart = null;
    let dragEnd = null;
    canvas.addEventListener('dragstart', event => {
      if (dragStart) event.preventDefault();
    });
    document.addEventListener('mousemove', event => {
      if (!dragStart || !(event.buttons & 1)) return;
      const cell = cellAt(event.target);
      const table = dragStart.closest('table');
      if (dragEnd) event.preventDefault();
      if (!cell || !table || cell.closest('table') !== table || cell === (dragEnd || dragStart)) return;
      event.preventDefault();
      if (!dragEnd) {
        positionMenu(dragStart.closest('.table-scroll'));
        placeCursor(dragStart,true,true);
        selectionToolbar.hidden = true;
        formatCell = dragStart;
      }
      dragEnd = cell;
      const r = dragStart.parentElement.rowIndex;
      const c = dragStart.cellIndex;
      const endRow = cell.parentElement.rowIndex;
      const endCol = cell.cellIndex;
      for (const item of rangeCells) item.classList.remove('range-cell');
      rangeCells = [];
      for (let row = Math.min(r,endRow); row <= Math.max(r,endRow); row++) {
        for (let col = Math.min(c,endCol); col <= Math.max(c,endCol); col++) {
          const item = table.rows[row].cells[col];
          item.classList.add('range-cell');
          rangeCells.push(item);
        }
      }
      refreshTableFormat();
    },{signal});
    function finishCellDrag() {
      dragStart = dragEnd = null;
    }
    document.addEventListener('mouseup',() => {
      if (dragEnd && formatCell) placeCursor(formatCell,true,true);
      finishCellDrag();
    },{signal});
    window.addEventListener('blur',finishCellDrag,{signal});
    document.addEventListener('pointerdown',event => {
      if ((tableTarget || formatCell) && !tableFormat.contains(event.target) && !tableTools.contains(event.target) && !tableMenu.contains(event.target)) {
        if (tableTarget?.hasAttribute('data-table-all') && activeTable.contains(event.target)) getSelection().removeAllRanges();
        closeTableMenu();
      }
      if (event.pointerType === 'mouse' && event.button === 0 && documentEditor?.contains(event.target)) {
        dragStart = cellAt(event.target);
      }
      // Touch selection can change between pointerdown and click.
      previewCandidate = event.target === selectedImage ? selectedImage : null;
      if (!imageViewer && selectedImage && !selectedImage.contains(event.target) && !imageToolbar?.contains(event.target)) selectImage(null);
    },{signal});
    for (const eventType of ['focusin','keyup','pointerup']) {
      canvas.addEventListener(eventType, event => {
        if (documentEditor?.contains(event.target)) trackSelection();
      });
    }
    let selectedCodeRange = null;
    const hint = root.querySelector('.select-all-hint');
    const hintKey = 'itfetter-hide-select-all-hint';
    let hintTimer;
    function hideHint() {
      clearTimeout(hintTimer);
      hint.hidden = true;
    }
    signal.addEventListener('abort',hideHint,{once:true});
    const dismiss = hint.querySelector('button');
    dismiss.onmousedown = event => event.preventDefault();
    dismiss.onclick = () => {
      hideHint();
      try { localStorage.setItem(hintKey,'1'); } catch {}
    };
    function showHint(shortcut) {
      try { if (localStorage.getItem(hintKey)) return; } catch {}
      hint.querySelector('[data-shortcut]').textContent = shortcut;
      hint.hidden = false;
      hintTimer = setTimeout(hideHint,4500);
    }
    root.addEventListener('keydown', event => {
      if (event.isComposing || !documentEditor) return;
      if (event.target === documentEditor && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        trackSelection(false);
        editSelectedLink();
        return;
      }
      if (documentEditor.contains(event.target) && !linkPanel.hidden) hideLink();
      if (rangeCells.length && event.target === documentEditor && !['Control','Meta','Shift','Alt','Escape'].includes(event.key)) closeTableMenu();
      if (event.target.matches?.('[data-image-alt-input]')) {
        if (event.key === 'Enter') {
          event.preventDefault();
          imageToolbar.querySelector('[data-image-action=save-alt]').click();
        } else if (event.key === 'Escape') {
          event.preventDefault();
          imageToolbar.querySelector('[data-image-action=cancel-alt]').click();
        }
        return;
      }
      const key = event.key.toLowerCase();
      if (key === 'a' && (event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey &&
          event.target === documentEditor) {
        const selection = window.getSelection();
        const current = selection.rangeCount ? selection.getRangeAt(0) : null;
        const pre = current && blockAt(current.startContainer);
        if (pre?.matches('pre') && pre.contains(current.endContainer)) {
          event.preventDefault();
          if (event.repeat) return;
          const range = document.createRange();
          const expand = current === selectedCodeRange;
          range.selectNodeContents(expand ? documentEditor : pre);
          selectedCodeRange = expand ? null : range;
          hideHint();
          if (!expand) showHint(event.metaKey ? '⌘A' : 'Ctrl+A');
          selectRange(range);
          trackSelection(false);
          return;
        }
      }
      const undo = key === 'z' && !event.shiftKey;
      const redo = key === 'y' || (key === 'z' && event.shiftKey);
      if ((event.ctrlKey || event.metaKey) && (undo || redo)) {
        event.preventDefault();
        stepHistory(undo);
        return;
      }
      if (selectedImage) {
        if (event.key === 'Escape') {
          event.preventDefault();
          const block = blockAt(selectedImage);
          selectImage(null);
          if (block) placeCursor(block,false);
          return;
        }
        if (event.key === 'Backspace' || event.key === 'Delete') {
          event.preventDefault();
          imageToolbar.querySelector('[data-image-action=delete]').click();
          return;
        }
        if (event.key === 'Enter') {
          event.preventDefault();
          writeBelow(blockAt(selectedImage) || selectedImage);
          return;
        }
        if (event.key === 'ArrowDown') {
          event.preventDefault();
          imageToolbar.querySelector('[data-image-action=below]').click();
          return;
        }
        if (event.key === 'ArrowUp') {
          event.preventDefault();
          const block = blockAt(selectedImage);
          const previous = block?.previousElementSibling;
          selectImage(null);
          if (previous) placeCursor(previous,false);
          else if (block) placeCursor(block,true);
          return;
        }
      }
      const tile = event.target.closest('[data-rows]');
      const gridMovement = {arrowup:[-1,0],arrowdown:[1,0],arrowleft:[0,-1],arrowright:[0,1]}[key];
      if (tile && gridMovement) {
        event.preventDefault();
        const row = Number(tile.dataset.rows) + gridMovement[0];
        const column = Number(tile.dataset.columns) + gridMovement[1];
        const choice = tablePicker.querySelector(`[data-rows="${row}"][data-columns="${column}"]`);
        if (choice) {
          paintTableSize(choice);
          choice.focus();
        }
        return;
      }
      if (key === 'enter' && (event.ctrlKey || event.metaKey) && documentEditor.contains(event.target)) {
        const cell = cellAt(window.getSelection()?.anchorNode);
        if (cell) {
          event.preventDefault();
          writeBelow(cell.closest('.table-scroll') || cell.closest('table'));
          return;
        }
      }
      if (key === 'tab' && !event.altKey && !event.ctrlKey && !event.metaKey && documentEditor.contains(event.target)) {
        const cell = cellAt(window.getSelection()?.anchorNode);
        if (cell) {
          const table = cell.closest('table');
          const cells = [...table.querySelectorAll('th,td')];
          const next = cells[cells.indexOf(cell) + (event.shiftKey ? -1 : 1)];
          if (next || !event.shiftKey) {
            event.preventDefault();
            if (next) placeCursor(next);
            else applyEdit(() => placeCursor(insertTableRow(table)));
          }
          return;
        }
        if (changeListDepth(event.shiftKey)) event.preventDefault();
      }
      if (event.key === '/' && documentEditor.contains(event.target)) {
        trackSelection();
        const block = blockAt(activeRange?.startContainer);
        if (activeRange?.collapsed && !(block || documentEditor).textContent.trim()) {
          event.preventDefault();
          menu.open = true;
          positionBlockOptions();
          menu.querySelector('button').focus();
        }
      } else if (event.key === 'Escape' && formatCell) {
        finishCellDrag();
        closeTableMenu();
      } else if (event.key === 'Escape' && tableTarget) {
        event.preventDefault();
        const selected = tableTarget;
        closeTableMenu();
        if (selected.hasAttribute('data-table-all')) placeCursor(activeTable.querySelector('th'));
        else selected.focus();
      } else if (event.key === 'Escape' && !tablePicker.hidden) {
        event.preventDefault();
        tablePicker.hidden = true;
        positionBlockOptions();
        menuOptions.querySelector('[data-type=table]').focus();
      } else if (event.key === 'Escape' && menu.open && activeRange) {
        hoverOpened = false;
        menu.open = false;
        documentEditor.focus();
        selectRange(activeRange);
      } else if (event.key === 'Escape' && !selectionToolbar.hidden) {
        event.preventDefault();
        if (!colorPalette.hidden) {
          showColorPalette(false);
          selectionToolbar.querySelector('[data-color-toggle]').focus();
        } else {
          selectionToolbar.hidden = true;
          documentEditor.focus();
        }
      } else if (event.key === 'Escape' && activeTable && documentEditor.contains(event.target)) {
        const cell = cellAt(window.getSelection()?.anchorNode);
        if (cell) {
          event.preventDefault();
          tableTools.querySelector(`[data-axis=row][data-index="${cell.parentElement.rowIndex}"]`).focus();
        }
      }
    });
    paint();
    return () => markdown;
  }
  function setupSidebar() {
    const layout = document.querySelector('.admin-layout');
    const handle = layout.querySelector('.sidebar-resizer');
    const key = 'itfetter-sidebar-width';
    const toggle = layout.querySelector('.sidebar-toggle');
    const expandedKey = 'itfetter-sidebar-expanded-width';
    let width = 170;
    let expandedWidth = 170;
    function resize(value) {
      width = Math.max(60, Math.min(170, Math.round(value)));
      layout.style.setProperty('--sidebar-width', width + 'px');
      const compact = width < 128;
      layout.classList.toggle('is-compact', compact);
      toggle.title = compact ? '展开侧栏' : '收起侧栏';
      toggle.setAttribute('aria-label', toggle.title);
      toggle.setAttribute('aria-expanded', String(!compact));
      handle.setAttribute('aria-valuenow', width);
      document.dispatchEvent(new Event('sidebarresize'));
    }
    function save() {
      if (width >= 128) expandedWidth = width;
      try {
        localStorage.setItem(key, String(width));
        localStorage.setItem(expandedKey, String(expandedWidth));
      } catch {}
    }
    try {
      width = Number(localStorage.getItem(key)) || 170;
      expandedWidth = width >= 128 ? width : Number(localStorage.getItem(expandedKey)) || 170;
    } catch {}
    resize(width);
    toggle.onclick = () => {
      resize(width < 128 ? expandedWidth : 60);
      save();
    };
    for (const button of layout.querySelectorAll('.admin-nav button')) {
      button.title = button.textContent.trim();
    }
    handle.onpointerdown = event => {
      if (event.button !== 0) return;
      const start = width;
      handle.setPointerCapture(event.pointerId);
      handle.onpointermove = move => resize(start + move.clientX - event.clientX);
      handle.onlostpointercapture = () => {
        handle.onpointermove = null;
        save();
      };
    };
    handle.ondblclick = () => { resize(170); save(); };
    handle.onkeydown = event => {
      const sizes = {ArrowLeft:width - 10,ArrowRight:width + 10,Home:60,End:170};
      if (!Object.hasOwn(sizes,event.key)) return;
      event.preventDefault();
      resize(sizes[event.key]);
      save();
    };
  }
  setupSidebar();
  document.querySelectorAll('.admin-nav button').forEach(button => button.addEventListener('click', () => {
    if (data) switchView(button.dataset.view);
  }));
  document.addEventListener('keydown', event => {
    const form = event.target.closest('.admin-editor');
    if (form && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
      event.preventDefault();
      form.requestSubmit(form.querySelector('button[value=draft]') || undefined);
    }
  });
  window.addEventListener('beforeunload', event => {
    if (dirty || (busy && document.querySelector('#content-form'))) event.preventDefault();
  });
  api().then(content => {
    data = content;
    render();
    checkAlerts();
    setInterval(checkAlerts, 60000);
    document.addEventListener('visibilitychange', checkAlerts);
  }).catch(error => {
    page.innerHTML = '<h2>未能加载内容</h2><p><a class="secondary" href="/admin">重新加载</a></p>';
    notify(error.message,true);
  });
})();
