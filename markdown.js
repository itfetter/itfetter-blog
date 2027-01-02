(() => {
  const escape = text => text.replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
  const inkColors = {gray:['#626d7e','#bbc5d4'],red:['#bc454b','#ff9a9d'],orange:['#a95a18','#ffb380'],green:['#327641','#96d49d'],blue:['#3565bc','#abc5ff'],purple:['#8651b8','#d5b6fa']};
  const highlightColors = {gray:['#e6e9ee','#343c49'],red:['#fbd8da','#512c36'],orange:['#ffe1c0','#543825'],yellow:['#fff1a8','#48401e'],green:['#d4efcc','#274635'],blue:['#d7e5ff','#2b3d60'],purple:['#eadbff','#413151']};
  const schemeColor = colors => `light-dark(${colors.join(', ')})`;

  function colorName(value, colors) {
    value = value.match(/^light-dark\((#[\da-f]{6}|rgb\([^)]+\))/i)?.[1] || value;
    const rgb = value.match(/^rgb\(\s*(\d+),\s*(\d+),\s*(\d+)\s*\)$/);
    const hex = rgb ? '#' + rgb.slice(1).map(part => Number(part).toString(16).padStart(2,'0')).join('') : value.toLowerCase();
    return Object.keys(colors).find(name => colors[name].includes(hex));
  }

  function tableCells(line) {
    return line.trim().replace(/^\|/,'').replace(/(?<!\\)\|$/,'')
      .split(/(?<!\\)\|/).map(cell => cell.trim().replace(/\\\|/g,'|'));
  }

  function tableAt(lines, index) {
    if (!lines[index]?.includes('|') || !lines[index + 1]) return null;
    const header = tableCells(lines[index]);
    const alignment = tableCells(lines[index + 1]);
    if (alignment.length !== header.length || !alignment.every(cell => /^:?-{3,}:?$/.test(cell))) return null;
    return {type:'table',rows:[header],alignment};
  }

  // Both clipboard HTML and Markdown feed the same list tree.
  function listBlocks(rows) {
    const roots = [], stack = [];
    for (const {indent,type,text,number} of rows) {
      if (!text.trim()) continue;
      while (stack.length && stack.at(-1).indent > indent) stack.pop();
      if (stack.at(-1)?.indent === indent && stack.at(-1).type !== type) stack.pop();
      if (stack.at(-1)?.indent !== indent) {
        const list = {type,indent,items:[],start:number ?? 1};
        (stack.at(-1)?.items.at(-1).children || roots).push(list);
        stack.push(list);
      }
      const list = stack.at(-1);
      const expected = list.items.length ? list.items.at(-1).number + 1 : list.start;
      list.items.push({text:text.trim(),number:number ?? expected,children:[]});
    }
    for (const root of roots) root.text = listContent(root,true);
    return roots;
  }

  function listContent(list, plain = false, prefix = '') {
    return list.items.map(item => {
      const marker = plain ? '' : list.type === 'ol' ? item.number + '. ' : '- ';
      const line = prefix + marker + item.text;
      return [line,...item.children.map(child => listContent(child,plain,prefix+'    '))].join('\n');
    }).join('\n');
  }

  function listHtml({type,start,items}) {
    let next = start;
    const body = items.map(item => {
      const value = type === 'ol' && next !== item.number ? ` value="${item.number}"` : '';
      next = item.number + 1;
      return `<li${value}>${inline(item.text)}${item.children.map(listHtml).join('')}</li>`;
    }).join('');
    return `<${type}${type === 'ol' && start !== 1 ? ` start="${start}"` : ''}>${body}</${type}>`;
  }

  const listMarker = /^([ \t]*)(?:([-*+•])|(\d{1,9})[.)])[ \t]+(.*)$/;

  function blocks(markdown) {
    const result = [];
    const lines = markdown.replaceAll('\r\n', '\n').split('\n');
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (!line.trim()) continue;
      const fence = line.match(/^```\s*([^`]*)$/);
      if (fence) {
        const body = [];
        while (++i < lines.length && !/^```\s*$/.test(lines[i])) body.push(lines[i]);
        result.push({type:'code', text:body.join('\n'), language:fence[1].trim()});
        continue;
      }
      const heading = line.match(/^(#{1,6}) (.+)$/);
      if (heading) {
        result.push({type:`h${heading[1].length}`, text:heading[2]});
        continue;
      }
      const table = tableAt(lines,i);
      if (table) {
        i++;
        while (lines[i + 1]?.includes('|') && lines[i + 1].trim()) {
          const cells = tableCells(lines[++i]);
          table.rows.push(table.alignment.map((_,column) => cells[column] ?? ''));
        }
        const size = /^<!--table-size:([\d,]*);([\d,]*)-->$/.exec(lines[i + 1] || '');
        if (size) {
          i++;
          const widths = size[1].split(',').map(Number);
          const heights = size[2].split(',').map(Number);
          if (widths.length === table.alignment.length && widths.every(n => n >= 64 && n <= 4096)) table.widths = widths;
          if (heights.length === table.rows.length && heights.every(n => n >= 0 && n <= 4096)) table.heights = heights;
        }
        const format = /^<!--table-format:([a-z.,]+)-->$/.exec(lines[i + 1] || '');
        if (format) {
          i++;
          table.formats = format[1].split(',');
        }
        result.push(table);
        continue;
      }
      if (listMarker.test(line)) {
        const rows = [];
        let match;
        while (i < lines.length && (match = lines[i].match(listMarker))) {
          const [,space,bullet,digits,text] = match;
          rows.push({indent:space.replaceAll('\t','    ').length,type:bullet ? 'ul' : 'ol',
            number:digits && (digits !== '1' || !rows.length) ? Number(digits) : undefined,text});
          i++;
          if (!lines[i]?.trim() && listMarker.test(lines[i+1]) && (space || /^[ \t]/.test(lines[i+1]))) i++;
        }
        i--;
        result.push(...listBlocks(rows));
        continue;
      }
      const type = line.startsWith('> ') ? 'quote' : 'p';
      const pattern = type === 'quote' ? /^> / : null;
      const body = [pattern ? line.slice(2) : line];
      while (i + 1 < lines.length) {
        const next = lines[i + 1];
        if (pattern ? !pattern.test(next) : !next.trim() || listMarker.test(next) || /^(?:```|#{1,6} |> )/.test(next) || tableAt(lines,i + 1)) break;
        body.push(pattern ? next.replace(pattern,'') : next);
        i++;
      }
      if (type === 'quote' && /^\[!NOTE\]$/i.test(body[0].trim())) result.push({type:'callout',text:body.slice(1).join('\n')});
      else result.push({type,text:body.join('\n')});
    }
    return result;
  }

  function source(blocks) {
    return blocks.filter(block => ['table','callout'].includes(block.type) || block.text.trim()).map(({type,text,language,items,start = 1,rows,alignment,widths = [],heights = [],formats = []}) => {
      if (items) return listContent({type,items});
      if (type === 'table') {
        const row = cells => `| ${cells.map(cell => cell.replaceAll('|','\\|').replaceAll('\n','<br>')).join(' | ')} |`;
        const lines = [row(rows[0]),row(alignment),...rows.slice(1).map(row)];
        if (widths.length || heights.some(Boolean)) lines.push(`<!--table-size:${widths.join(',')};${heights.join(',')}-->`);
        if (formats.some(Boolean)) lines.push(`<!--table-format:${formats.join(',')}-->`);
        return lines.join('\n');
      }
      if (type === 'code') return `\`\`\`${language || ''}\n${text}\n\`\`\``;
      if (type === 'callout') return text ? ['> [!NOTE]',...text.split('\n').map(line => `> ${line}`)].join('\n') : '> [!NOTE]';
      if (/^h[1-6]$/.test(type)) return `${'#'.repeat(Number(type[1]))} ${text}`;
      if (type === 'quote' || type === 'ul' || type === 'ol') {
        return text.split('\n').map((line, i) => `${type === 'quote' ? '> ' : type === 'ul' ? '- ' : (i + start) + '. '}${line}`).join('\n');
      }
      return text;
    }).join('\n\n');
  }

  function validImageSource(src) {
    return /^(?:https?:\/\/|assets\/|\/media\/[a-f0-9]{32}\.(?:png|jpe?g|webp|gif)$)/i.test(src || '');
  }

  function inline(text) {
    const tokens = [];
    const stash = html => `\uE000${tokens.push(html) - 1}\uE001`;
    const restore = value => value.replace(/\uE000(\d+)\uE001/g,(token,index) => tokens[index] ?? token);
    let escaped = escape(text).replace(/\x60([^\x60\n]+)\x60/g,(_,code) => stash(`<code>${code}</code>`));
    escaped = escaped.replace(/!\[([^\]\n]*)\]\(([^)\s]+)\)(?:\{width=(auto|100%|[1-9][0-9]?%) align=(left|center|right)\})?/g,(match,alt,src,width,align) =>
      validImageSource(src) ? stash(`<img class="article-image"${align ? ` data-align="${align}" style="width:${width}"` : ''} src="${src}" alt="${alt}" loading="lazy" decoding="async">`) : match);
    escaped = escaped.replace(/\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/gi,(_,label,url) =>
      stash(`<a href="${url}" target="_blank" rel="noopener noreferrer">${formatInline(label)}</a>`));
    const span = /&lt;span(?: data-ink=&quot;([a-z]+)&quot;)?(?: data-highlight=&quot;([a-z]+)&quot;)?&gt;((?:(?!&lt;\/?span\b)[^\n])*)&lt;\/span&gt;/g;
    let previous;
    do {
      previous = escaped;
      escaped = escaped.replace(span,(match,ink,highlight,body) => {
        if ((!ink && !highlight) || (ink && !Object.hasOwn(inkColors,ink)) ||
            (highlight && !Object.hasOwn(highlightColors,highlight))) return match;
        const color = ink ? ` data-ink="${ink}"` : '';
        const marker = highlight ? ` data-highlight="${highlight}"` : '';
        const style = [ink && `color:${schemeColor(inkColors[ink])}`,highlight && `background-color:${schemeColor(highlightColors[highlight])}`].filter(Boolean).join(';');
        return stash(`<span${color}${marker} style="${style}">${restore(formatInline(body))}</span>`);
      });
    } while (escaped !== previous);
    return restore(formatInline(escaped));
  }

  function formatInline(text) {
    return text.replace(/\x60([^\x60\n]+)\x60|\*\*\*([^*\n]+)\*\*\*|\*\*([^*\n]+)\*\*|(?<!\*)\*([^*\s](?:[^*\n]*[^*\s])?)\*(?!\*)|~~([^~\n]+)~~/g,
      (_, code, both, bold, italic, crossed) => code ? `<code>${code}</code>` : both ? `<strong><em>${formatInline(both)}</em></strong>` :
        bold ? `<strong>${formatInline(bold)}</strong>` : italic ? `<em>${formatInline(italic)}</em>` : `<del>${formatInline(crossed)}</del>`);
  }

  const itemKey = text => text.replace(/[\s\u200B\uFEFF]/g,'');

  function fromDocument(root, markers) {
    const result = [];
    const blockSelector = 'p,div,section,article,h1,h2,h3,h4,h5,h6,ul,ol,li,blockquote,pre,table,[data-block-type]';
    const plain = node => {
      if (node.nodeType === 3) return node.textContent.replace(/[\u200B\uFEFF]/g,'');
      if (node.nodeType !== 1 || node.matches('script,style,button,[hidden]')) return '';
      if (node.matches('br')) return '\n';
      return [...node.childNodes].map(plain).join('');
    };
    const formatted = node => {
      if (node.nodeType !== 1 || node.matches('br,script,style,button,[hidden]')) return plain(node);
      if (node.matches('img')) {
        const src = node.getAttribute('src')?.replace(/^\/admin\/media\//,'/media/');
        const layout = node.dataset.align ? `{width=${node.style.width || 'auto'} align=${node.dataset.align}}` : '';
        return validImageSource(src) && !/[)\s]/.test(src) ? `![${node.alt.replace(/[\[\]\n]/g,'')}](${src})${layout}` : '';
      }
      let text = [...node.childNodes].map(formatted).join('');
      if (!text.trim()) return text;
      if (node.matches('code,[data-inline-code]')) text = `\x60${plain(node)}\x60`;
      else {
        const bold = node.matches('b,strong') || /^(bold|[6-9]00)$/.test(node.style.fontWeight);
        const italic = node.matches('i,em') || node.style.fontStyle === 'italic';
        const emphasis = bold && italic ? '***' : bold ? '**' : italic ? '*' : '';
        if (emphasis) text = `${emphasis}${text}${emphasis}`;
        if (node.matches('s,strike,del') || node.style.textDecorationLine.includes('line-through')) text = `~~${text}~~`;
      }
      if (node.matches('a[href]') && /^https?:\/\//i.test(node.getAttribute('href'))) {
        const href = node.href.replaceAll(')', '%29');
        return `[${text.replaceAll(']', '')}](${href})`;
      }
      const ink = colorName(node.style.color || node.getAttribute('color') || '',inkColors);
      const highlight = node.matches('td[data-fill],th[data-fill]') ? '' : colorName(node.style.backgroundColor,highlightColors);
      if (ink || highlight) {
        const attrs = (ink ? ` data-ink="${ink}"` : '') + (highlight ? ` data-highlight="${highlight}"` : '');
        text = text.split('\n').map(line => line.trim() ? `<span${attrs}>${line}</span>` : line).join('\n');
      }
      return text;
    };
    function append(type, text, language) {
      text = type === 'code' ? text.replace(/\n$/,'') : text.trim();
      if (text.trim()) result.push({type,text,language});
    }
    const itemSelector = 'li,[data-block-type="ordered"],[data-block-type="bullet"],[data-block-type="unordered"]';
    const listSelector = 'ol,ul,' + itemSelector;
    function readItem(item, type, indent, rows, number) {
      const copy = item.cloneNode(true);
      const children = [...copy.querySelectorAll(listSelector)].filter(el =>
        el.parentElement.closest(listSelector) === copy);
      children.forEach(child => child.remove());
      const content = copy.querySelector('.text-editor') || copy;
      const text = formatted(content).trim().replace(/\s*\n\s*/g,' ');
      if (text) {
        const hint = markers?.get(itemKey(plain(content)))?.pop();
        const style = item.style.listStyleType || item.parentElement?.style.listStyleType;
        const ordered = type === 'ol' || hint?.number != null || item.dataset.list === 'ordered' ||
          item.dataset.blockType === 'ordered' || /^decimal(?:-leading-zero)?$/.test(style);
        rows.push({type:ordered ? 'ol' : 'ul',indent,text,
          number:ordered ? (number ?? hint?.number) : undefined, hint});
      }
      for (const child of children) readList(child,indent+1,rows);
      return !!text;
    }
    function readList(node, indent, rows) {
      if (node.matches(itemSelector)) {
        const ordered = node.dataset.blockType === 'ordered' || node.localName === 'li' && node.hasAttribute('value');
        readItem(node,ordered ? 'ol' : 'ul',indent,rows,node.localName === 'li' && node.hasAttribute('value') ? node.value : undefined);
        return;
      }
      let number = node.localName === 'ol' ? node.start : undefined;
      for (const item of node.children) {
        if (item.matches('ol,ul')) readList(item,indent+1,rows);
        else if (item.matches('li')) {
          if (item.hasAttribute('value')) number = item.value;
          if (readItem(item,node.localName,indent,rows,number) && number != null) number++;
        }
      }
    }
    function visit(parent) {
      let run = '';
      const rows = [];
      function flushItems() {
        if (!rows.length) return;
        // Only infer depth when HTML is flat and every item has a matched marker.
        if (rows.every(row => !row.indent && row.hint)) {
          for (const row of rows) row.indent = row.hint.indent;
        }
        result.push(...listBlocks(rows.splice(0)));
      }
      for (const node of parent.childNodes) {
        if (node.nodeType !== 1 || (!node.matches(blockSelector) && !node.querySelector(blockSelector))) {
          run += formatted(node);
          continue;
        }
        if (run.trim() || !node.matches(itemSelector)) flushItems();
        append('p',run);
        run = '';
        const tag = node.localName;
        const kind = node.dataset.blockType;
        const heading = kind?.match(/^heading([1-6])$/);
        if (node.matches('script,style,[hidden]') || kind === 'image') continue;
        if (tag === 'table' || kind === 'table' && node.querySelector('table')) {
          const table = tag === 'table' ? node : node.querySelector('table');
          const rows = [...table.rows].map(row => [...row.cells].flatMap(cell => [formatted(cell).trim(),...Array(cell.colSpan - 1).fill('')]));
          const width = Math.max(0,...rows.map(row => row.length));
          if (width) {
            rows.forEach(row => { while (row.length < width) row.push(''); });
            const alignment = rows[0].map((_,i) => {
              const cell = table.rows[0].cells[i];
              return ({left:':---',center:':---:',right:'---:'})[cell?.dataset.align || cell?.style.textAlign] || '---';
            });
            const widths = table.hasAttribute('data-sized') ? [...table.rows[0].cells].map(cell => parseInt(cell.style.width,10)) : [];
            const heights = [...table.rows].map(row => /^\d+px$/.test(row.style.height) ? Math.min(4096,parseInt(row.style.height,10)) : 0);
            const formats = [...table.rows].flatMap(row => [...row.cells].map(cell => {
              const {fill = '',horizontal = '',vertical = ''} = cell.dataset;
              return fill || horizontal || vertical ? [fill,horizontal,vertical].join('.') : '';
            }));
            result.push({type:'table',rows,alignment,widths,heights,formats});
          }
        } else if (heading || /^h[1-6]$/.test(tag)) {
          const inner = node.querySelector('.text-editor') || node;
          append(heading ? `h${heading[1]}` : tag,formatted(inner));
        } else if (tag === 'pre' || kind === 'code') {
          const code = node.querySelector('pre,code,.code-content,.text-editor') || node;
          const lines = [...code.querySelectorAll('.ace-line')];
          const language = node.dataset.language || code.className.match?.(/(?:^|\s)language-([\w+-]+)/)?.[1] || '';
          append('code', lines.length ? lines.map(plain).join('\n') : plain(code),language);
        } else if (node.matches(listSelector)) {
          readList(node,0,rows);
        } else if (kind === 'callout') {
          const text = [...node.childNodes].map(child => (child.matches?.('div,p') && child.previousSibling ? '\n' : '') + formatted(child)).join('');
          result.push({type:'callout',text:text.trim()});
        } else if (tag === 'blockquote' || kind === 'quote') {
          append('quote',formatted(node.querySelector('.text-editor') || node));
        } else if (kind === 'text' || tag === 'p') {
          append('p',formatted(node.querySelector('.text-editor') || node));
        } else {
          visit(node);
        }
      }
      flushItems();
      append('p',run);
    }
    visit(root);
    return result;
  }

  function clipboardBlocks(html, plainText) {
    if (html) {
      const template = document.createElement('template');
      template.innerHTML = html;
      // Keep semantic formatting, without carrying document-specific text colors.
      for (const node of template.content.querySelectorAll('[style],font[color]')) {
        node.style.removeProperty('color');
        node.style.removeProperty('background-color');
        node.removeAttribute('color');
      }
      // Some editors export numbered steps as ul. Match item text, not global
      // positions: headings and unmarked children can shift every later number.
      const markers = new Map();
      const label = document.createElement('template');
      const lines = plainText.replace(/(^|\n)(\d+\.)[ \t]*\r?\n[ \t]*(?=\S)/g,'$1$2 ').split(/\r?\n/);
      for (const line of lines.reverse()) {
        const match = line.match(/^([ \t]*)(?:[-*+•●▪◦]|(\d{1,9})[.)、．）])[ \t\u00a0]*(.+)$/);
        if (!match) continue;
        const [,space,digits,body] = match;
        // Clipboard text can contain Markdown while HTML only exposes the visible label.
        label.innerHTML = inline(body.replace(/&#(?:x0*20|0*32);|&nbsp;/gi,' '));
        const key = itemKey(label.content.textContent);
        if (!markers.has(key)) markers.set(key,[]);
        markers.get(key).push({indent:space.replaceAll('\t','    ').length,number:digits && Number(digits)});
      }
      const rich = fromDocument(template.content,markers);
      if (markers.size && rich.every(block => block.type === 'p')) {
        const lines = rich.flatMap(block => block.text.split('\n'));
        if (lines.some(line => listMarker.test(line))) return blocks(lines.join('\n'));
      }
      if (rich.length > 1 || (rich.length === 1 && rich[0].type !== 'p')) return rich;
      if (rich.length && (!plainText.includes('\n') || rich[0].text.includes('\n'))) return rich;
    }
    return blocks(plainText.replace(/(^|\n)(\d+\.)[ \t]*\n[ \t]*(?=\S)/g,'$1$2 ')).flatMap(block =>
      block.type === 'p' ? block.text.split('\n').filter(line => line.trim()).map(text => ({type:'p',text})) : [block]);
  }

  const names = {py:'python',js:'javascript',jsx:'javascript',ts:'typescript',tsx:'typescript',sh:'bash',shell:'bash',yml:'yaml'};
  const jsWords = 'const let var function new this throw catch switch case default export extends typeof of try finally if else while do for return in break continue class import from async await yield delete void instanceof';
  const keywords = Object.fromEntries(Object.entries({
    python:'from import as def class return if else elif for in while break continue try except finally raise with yield lambda and or not is pass async await global nonlocal assert del',
    javascript:jsWords,
    typescript:jsWords + ' interface type public private static string number boolean enum implements declare',
    sql:'select insert update delete from where order by group join on left right inner outer into values create table limit distinct having set asc desc as and or not is',
    bash:'if else do then fi done echo for while in case esac export function'
  }).map(([lang,words]) => [lang,new Set(words.split(' '))]));

  function identifyCode(text, label) {
    const key = (label || '').trim().toLowerCase().split(/\s/)[0];
    if (key) return Object.hasOwn(names,key) ? names[key] : key;
    const sample = text.trimStart();
    if (/^(?:\{|\[)/.test(sample)) {
      try { JSON.parse(sample); return 'json'; } catch {}
      if (/^\{\s*"[^"]+"\s*:/.test(sample)) return 'json';
    }
    if (/^\s*(?:from [\w.]+ import |import [\w.]+(?:\s+as \w+)?\s*$|(?:async )?def \w+\(|print\(|(?:if|for|class|while) .+:\s*$)/m.test(sample)) return 'python';
    if (/^\s*(?:interface \w+|type \w+ =|(?:const|let) \w+:\s*\w+)/m.test(sample)) return 'typescript';
    if (/^\s*(?:(?:export )?(?:const|let|var|function) [\w$]+|console\.|import .+ from )/m.test(sample)) return 'javascript';
    if (/^(?:SELECT\b[\s\S]*?\bFROM\b|INSERT INTO |UPDATE \w+ SET |CREATE TABLE |DELETE FROM )/i.test(sample)) return 'sql';
    if (/^(?:#!.*\b(?:ba)?sh\b|(?:git|npm|pip|curl|docker|sudo|echo) )/.test(sample)) return 'bash';
    if (/^[\w.-]+:\s/m.test(sample) && /\n\s*[\w.-]+:\s/.test(sample)) return 'yaml';
    return '';
  }

  function scanCode(text, language, emit) {
    if (!/^(python|json|javascript|typescript|bash|sql|yaml)$/.test(language)) return;
    const comments = {python:'#',yaml:'#',bash:'#',sql:'--',javascript:'//',typescript:'//'};
    const pattern = /"(?:\\[^\n]|[^"\\\n])*"|'(?:\\[^\n]|[^'\\\n])*'|\x60(?:\\[\s\S]|[^\x60\\])*\x60|\/\/|\/\*|#|--|\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b|[a-zA-Z_$][\w$]*/g;
    let match;
    while ((match = pattern.exec(text))) {
      const word = match[0];
      const block = word === '/*' && ['sql','javascript','typescript'].includes(language);
      if (word === comments[language] || block) {
        const end = text.indexOf(block ? '*/' : '\n',pattern.lastIndex);
        pattern.lastIndex = end < 0 ? text.length : end + (block ? 2 : 0);
        emit(match.index,pattern.lastIndex - match.index,'comment');
        continue;
      }
      const value = language === 'sql' ? word.toLowerCase() : word;
      let end = match.index + word.length;
      while (end < text.length && /\s/.test(text[end])) end++;
      const next = text[end];
      let kind;
      if (/^["'\x60]/.test(word)) kind = next === ':' ? 'key' : 'string';
      else if (/^(?:\d|true$|false$|null$|none$|undefined$)/i.test(value)) kind = 'literal';
      else if (language === 'yaml' && next === ':') kind = 'key';
      else if (keywords[language]?.has(value)) kind = 'keyword';
      else if (next === '(') kind = 'call';
      if (kind) emit(match.index, word.length, kind);
    }
  }

  function toggleCodeWrap(button) {
    const pre = button.closest('.code-panel').querySelector('pre');
    const enabled = pre.classList.toggle('code-wrapped');
    button.setAttribute('aria-pressed', String(enabled));
    button.querySelector('span').textContent = enabled ? '取消自动换行' : '自动换行';
    pre.scrollLeft = 0;
  }

  function codePanel(text, language) {
    const lang = identifyCode(text, language);
    let html = '', offset = 0;
    scanCode(text, lang, (start, length, kind) => {
      html += escape(text.slice(offset,start)) + '<span class="syntax-' + kind + '">' + escape(text.slice(start,start + length)) + '</span>';
      offset = start + length;
    });
    // 行号跟随每个原始行的开头，折行和容器宽度变化不改变代码文本。
    const numbered = (html + escape(text.slice(offset))).split('\n').map((line,i) =>
      '<span class="code-index" aria-hidden="true" data-number="' + (i+1) + '"></span>' + line
    ).join('\n');
    return '<div class="code-panel"><div class="code-bar"><span class="subtle mono">' + escape(language || lang || '代码') +
      '</span><button type="button" data-read-wrap aria-pressed="false">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18M3 11h14a4 4 0 0 1 0 8h-5m3-3-3 3 3 3M3 17h4"/></svg>' +
      '<span>自动换行</span></button><button type="button" data-copy>复制</button></div><pre tabindex="0" data-language="' + escape(language || lang) +
      '" data-lines=""><code>' + numbered + '</code></pre></div>';
  }

  // 用浏览器的高亮层保留 contenteditable 的光标、撤销栈和原始文本。
  function watchCode(editor, signal, updateLanguages) {
    const palette = new Map();
    function refresh() {
      for (const highlight of palette.values()) highlight.clear();
      for (const pre of editor.querySelectorAll('.document-editor pre')) {
        const source = pre.innerText;
        const lang = identifyCode(source, pre.dataset.language);
        pre.dataset.lines = source.split('\n').map((_,i) => i + 1).join('\n');
        pre.dataset.caption = lang;
        if (!window.Highlight || !CSS.highlights) continue;
        const nodes = document.createTreeWalker(pre, NodeFilter.SHOW_TEXT);
        while (nodes.nextNode()) {
          const node = nodes.currentNode;
          scanCode(node.data,lang,(start,length,kind) => {
            if (!palette.has(kind)) {
              const highlight = new Highlight();
              palette.set(kind,highlight);
              CSS.highlights.set('syntax-' + kind,highlight);
            }
            const range = new Range();
            range.setStart(node,start);
            range.setEnd(node,start + length);
            palette.get(kind).add(range);
          });
        }
      }
      updateLanguages(editor.querySelectorAll('.document-editor pre'));
    }
    const observer = new MutationObserver(records => {
      if (records.some(({target}) => target === editor || target.closest?.('.document-editor') || target.parentElement?.closest('.document-editor'))) refresh();
    });
    observer.observe(editor,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['data-language']});
    refresh();
    signal.addEventListener('abort', () => {
      observer.disconnect();
      for (const key of palette.keys()) CSS.highlights.delete('syntax-' + key);
    }, {once:true});
  }

  function render(blocks, article = false, copyCode = article) {
    let headingIndex = 0;
    return blocks.map(({type,text,language,items,start = 1,rows,alignment,widths = [],heights = [],formats = []}) => {
      if (type === 'table') {
        const cells = (row, tag, rowIndex) => row.map((cell,i) => {
          const format = formats[rowIndex * alignment.length + i] || '';
          const [fill,horizontal,vertical] = format.split('.');
          let attrs = '';
          const styles = [];
          if (tag === 'th' && widths[i]) styles.push(`width:${Number(widths[i])}px`);
          if (Object.hasOwn(highlightColors,fill)) {
            attrs += ` data-fill="${fill}"`;
            styles.push(`background-color:${schemeColor(highlightColors[fill])}`);
          }
          if (['left','center','right'].includes(horizontal)) attrs += ` data-horizontal="${horizontal}"`;
          if (['top','middle','bottom'].includes(vertical)) attrs += ` data-vertical="${vertical}"`;
          const align = ({':---':'left',':---:':'center','---:':'right'})[alignment[i].replace(/-{3,}/,'---')];
          return `<${tag}${tag === 'th' ? ' scope="col"' : ''}${styles.length ? ` style="${styles.join(';')}"` : ''}${align ? ` data-align="${align}"` : ''}${attrs}>${inline(cell).replaceAll('&lt;br&gt;','<br>') || '<br>'}</${tag}>`;
        }).join('');
        const size = widths.length ? ` data-sized style="width:${widths.reduce((sum,w)=>sum+Number(w),0)}px"` : '';
        const rowHtml = (row,i) => `<tr${heights[i] ? ` style="height:${Number(heights[i])}px"` : ''}>${cells(row,i ? 'td' : 'th',i)}</tr>`;
        return `<div class="table-scroll" data-block-type="table"${copyCode ? ' tabindex="0"' : ''}><table${size}><thead>${rowHtml(rows[0],0)}</thead><tbody>${rows.slice(1).map((row,i)=>rowHtml(row,i+1)).join('')}</tbody></table></div>`;
      }
      if (/^h[1-6]$/.test(type)) {
        const tag = `h${article ? Math.max(2,Number(type[1])) : type[1]}`;
        const attrs = article ? ` id="section-${++headingIndex}" tabindex="-1" data-heading-level="${type[1]}"` : '';
        return `<${tag}${attrs}>${inline(text)}</${tag}>`;
      }
      if (type === 'code') {
        if (copyCode) return codePanel(text,language);
        return `<pre${language ? ` data-language="${escape(language)}"` : ''}><code>${escape(text)}</code></pre>`;
      }
      if (items) return listHtml({type,start,items});
      if (type === 'ul' || type === 'ol') return `<${type}${type === 'ol' && start !== 1 ? ` start="${start}"` : ''}>${text.split('\n').map(line => `<li>${inline(line)}</li>`).join('')}</${type}>`;
      if (type === 'callout') return `<div class="markdown-callout" data-block-type="callout">${inline(text).replaceAll('\n','<br>') || '<br>'}</div>`;
      const tag = type === 'quote' ? 'blockquote' : 'p';
      return `<${tag}>${inline(text).replaceAll('\n','<br>')}</${tag}>`;
    }).join('');
  }

  const storyCovers = [
    [/审一遍改动|代码审查|代码评审/, 'assets/code-review.jpg'],
    [/留一份笔记|整理笔记|笔记整理/, 'assets/notes-keeping.jpg'],
    [/两种提示|提示词.{0,6}(对比|比较)|对比.{0,6}提示词/, 'assets/prompt-comparison.jpg'],
    [/书签.{0,6}(整理|导出|去重)|整理.{0,6}书签/, 'assets/bookmark-export.jpg'],
    [/周末.{0,8}复盘|项目复盘|每周回顾/, 'assets/weekly-review.jpg'],
    [/发布前清单|上线检查|发布检查|发布前.{0,8}检查/, 'assets/release-checklist.jpg'],
    [/Markdown.{0,8}(预览|导出)/i, 'assets/markdown-preview.jpg'],
    [/页面加载|网站性能|网页性能/, 'assets/local-metrics.jpg'],
    [/AI.{0,6}(编程|代码审查|审一遍改动)/i, 'assets/ai-workflow.jpg'],
    [/首次发布|第一个可用版本/, 'assets/first-release.jpg']
  ];

  function suggestedCover(post) {
    return storyCovers.find(([pattern]) => pattern.test(post.title + ' ' + post.summary))?.[1] || '';
  }

  function coverImage({cover, coverAlt}, admin = false, thumbnail = false) {
    if (!validImageSource(cover)) return '';
    let src = admin && cover.startsWith('/media/') ? '/admin' + cover : cover;
    if (thumbnail && cover.startsWith('/media/')) src += '?size=thumbnail';
    if (thumbnail && /^assets\/[\w-]+\.jpg$/.test(cover)) src = cover.replace('assets/', 'assets/thumbs/');
    const fallback = thumbnail && src.startsWith('assets/thumbs/') ? ` data-full-cover="${escape(cover)}"` : '';
    const sourceAttribute = thumbnail ? 'data-thumbnail' : 'src';
    return `<img class="cover-image" ${sourceAttribute}="${escape(src)}" alt="${escape(coverAlt || '')}" width="900" height="600" decoding="async"${fallback}>`;
  }

  window.addEventListener('error', event => {
    const image = event.target;
    if (!image.matches?.('img.cover-image')) return;
    if (image.dataset.fullCover) {
      image.src = image.dataset.fullCover;
      delete image.dataset.fullCover;
      return;
    }
    image.hidden = true;
  }, true);

  window.blogMarkdown = {suggestedCover, toggleCodeWrap, watchCode, escape, blocks, source, render, fromDocument, clipboardBlocks, coverImage, inkColors, highlightColors, schemeColor};
})();
