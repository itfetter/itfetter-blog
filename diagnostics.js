(() => {
  function route() {
    const section = location.hash.slice(1).split('/')[0];
    if(location.pathname==='/admin') return 'admin/'+(['settings','posts','notes','projects','categories','logs'].includes(section)?section:'overview');
    return ['archive','post','notes','projects','about','note','project'].includes(section)?section:'home';
  }
  let current=route(), previous;
  function trackRoute() {
    const next=route();
    if(next!==current){previous=current;current=next}
  }
  window.addEventListener('hashchange',trackRoute);
  let click, remaining = 4;
  document.addEventListener('click', event => {
    const target = event.target.closest('button,a,input');
    if (!target) return;
    const action = target.id === 'open-search' ? 'search' : target.querySelector('[data-like-label]') ? 'like' :
      target.matches('a') ? 'link' : target.type === 'submit' ? 'submit' : target.matches('input') ? 'input' : 'button';
    click = {id:Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>n.toString(16).padStart(2,"0")).join(""),action, time:performance.now()};
  }, true);
  function recent(){return click && performance.now()-click.time < 5000 ? click : null}
  function report(kind, info={}, context=recent()) {
    if (!remaining || !navigator.sendBeacon) return;
    remaining--;
    trackRoute();
    const action = context?.action || 'load';
    const data = {kind,clickId:context?.id,action,page:current,previous,...info};
    navigator.sendBeacon('/api/client-error',new Blob([JSON.stringify(data)],{type:'application/json'}));
  }
  // Never send raw URLs, arbitrary error text or stack strings.
  const files = new Set(['index.html','content.js','editor.js','markdown.js','search.js','cover.js','lighthouse.js','diagnostics.js','styles.css']);
  function fileName(src) {
    if (!src) return;
    const url = new URL(src,location.href);
    if (url.origin !== location.origin) return;
    const file = url.pathname.split('/').pop() || 'index.html';
    if (files.has(file)) return file;
    if (url.pathname === '/admin') return 'admin';
  }
  function exception(error,event) {
    const frames = [];
    for (const line of String(error?.stack || '').split('\n').slice(1,12)) {
      const match = line.match(/(https?:\/\/[^\s()]+):(\d+):(\d+)\)?$/);
      if (!match) continue;
      const file = fileName(match[1]);
      if (file) frames.push(file+':'+match[2]+':'+match[3]);
      if (frames.length === 5) break;
    }
    const message = error?.message;
    const safe = typeof message === 'string' && /^(?:[a-zA-Z_$][\w$]{0,39}(?:\.[\w$]{1,30})? is (?:not defined|not a function)|Cannot read properties of (?:null|undefined)|Failed to fetch|Script error\.)$/.test(message);
    const kind = ['TypeError','ReferenceError','SyntaxError','RangeError'].includes(error?.name) ? error.name : event ? 'Error' : 'rejection';
    report(kind,{file:fileName(event?.filename),line:event?.lineno,column:event?.colno,frames,
      message:safe ? message : typeof message==='string' ? message.match(/^Cannot read properties of (?:null|undefined)/)?.[0] : undefined});
  }
  window.addEventListener('error',event=>{
    const target = event.target;
    if (target instanceof HTMLScriptElement || (target instanceof HTMLLinkElement && target.rel === 'stylesheet')) {
      const file = fileName(target.src || target.href);
      if (file) report('resource',{file});
    } else if (event instanceof ErrorEvent) exception(event.error,event);
  },true);
  window.addEventListener('unhandledrejection',event=>exception(event.reason));
  const fetchRequest = window.fetch.bind(window);
  window.fetch = async (...args) => {
    const endpoint = String(args[0]).replace(/^\./,'').split('?')[0];
    if (!['/api/post-stats','/api/comments','/admin/content','/admin/media','/admin/cover'].includes(endpoint)) return fetchRequest(...args);
    const context = recent();
    trackRoute();
    {
      const headers = new Headers(args[1]?.headers);
      if(context) headers.set('X-Click-ID',context.id);
      headers.set('X-Blog-Page',current);
      if(previous) headers.set('X-Blog-Previous',previous);
      args[1] = {...args[1],headers};
    }
    try {return await fetchRequest(...args)}
    catch (error) {
      report('network',{endpoint},context);
      throw error;
    }
  };
})();
