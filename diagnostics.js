(() => {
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
    const page = location.pathname === '/admin' ? 'admin' : location.hash.slice(1).split('/')[0] || 'home';
    const action = context?.action || 'load';
    const data = {kind,clickId:context?.id,action,page:['admin','home','post','notes','projects','archive','about'].includes(page) ? page : undefined,...info};
    navigator.sendBeacon('/api/client-error',new Blob([JSON.stringify(data)],{type:'application/json'}));
  }
  window.addEventListener('error',event=>{
    const file = event.filename?.split('/').pop() || 'index.html';
    report(['TypeError','ReferenceError','SyntaxError'].includes(event.error?.name) ? event.error.name : 'Error',
      {file:['index.html','editor.js','markdown.js','search.js','cover.js','lighthouse.js'].includes(file) ? file : undefined,line:event.lineno});
  });
  window.addEventListener('unhandledrejection',()=>report('rejection'));
  const fetchRequest = window.fetch.bind(window);
  window.fetch = async (...args) => {
    const endpoint = String(args[0]).replace(/^\./,'').split('?')[0];
    if (!['/api/post-stats','/api/comments','/admin/content','/admin/media','/admin/cover'].includes(endpoint)) return fetchRequest(...args);
    const context = recent();
    if (context) {
      const headers = new Headers(args[1]?.headers);
      headers.set('X-Click-ID',context.id);
      args[1] = {...args[1],headers};
    }
    try {return await fetchRequest(...args)}
    catch (error) {
      report('network',{endpoint},context);
      throw error;
    }
  };
})();
