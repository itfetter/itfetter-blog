// Cover artwork uses a fixed 1320 × 800 print area, independent of the preview size.
window.coverStudio = (() => {
  const themes = {checklist:'发布清单',code:'代码窗口',chart:'数据看板',orbit:'行星轨道',books:'阅读手记',server:'云端机房',chip:'智能芯片',peak:'山间日出'};
  const layouts = {split:'左文右图',night:'夜色反排',poster:'居中海报',folio:'装帧书封',signal:'数据曲线',plan:'工程图纸',vista:'山海长卷',record:'黑胶唱片',ticket:'入场票根',gazette:'报刊头版'};
  const colors = {
    jade:['松石绿','#ebfaf4','#063e40','#078375','#58dac0','#ffb855'],
    blue:['海湾蓝','#eff6ff','#112957','#255fd1','#75caff','#ffb35b'],
    violet:['鸢尾紫','#f5f1ff','#302054','#724cc4','#b5a3ff','#ffc479'],
    amber:['琥珀橙','#fff4df','#502711','#b74e24','#ffa65b','#68d9c5'],
    rose:['山茶红','#fff1ee','#531c35','#bb3950','#ff9e97','#ffce65'],
    slate:['墨灰蓝','#eef3f5','#172c3c','#42637b','#9dbfd6','#f1c873']
  };
  const palettes = Object.fromEntries(Object.entries(colors).map(([id,[name]]) => [id,name]));

  function suggest(title) {
    const theme = [
      [/清单|检查|发布|上线/,'checklist'], [/性能|统计|分析|监控/,'chart'],
      [/服务器|部署|云端|Docker|运维/i,'server'], [/AI|模型|智能|DeepSeek/i,'chip'],
      [/读|笔记|书|写作|Markdown/i,'books'], [/旅行|生活|成长|随笔/,'peak'],
      [/探索|未来|空间/,'orbit']
    ].find(([re]) => re.test(title))?.[1] || 'code';
    const [palette,layout] = {checklist:['jade','split'],chart:['blue','signal'],server:['blue','plan'],
      chip:['violet','night'],books:['jade','folio'],peak:['rose','vista'],orbit:['violet','poster'],code:['blue','split']}[theme];
    return {theme,palette,layout,label:themes[theme]};
  }

  function illustrate(c,theme,ink,accent,light,gold,paper) {
    const white = '#ffffff';
    function box(x,y,w,h,r,fill) {
      c.fillStyle = fill;
      c.beginPath();
      c.roundRect(x,y,w,h,r);
      c.fill();
    }
    function dot(x,y,r,fill) {
      c.fillStyle = fill;
      c.beginPath();
      c.arc(x,y,r,0,2*Math.PI);
      c.fill();
    }
    function line(d,color,width=8) {
      c.strokeStyle = color;
      c.lineWidth = width;
      c.stroke(new Path2D(d));
    }
    function shape(d,color) {
      c.fillStyle = color;
      c.fill(new Path2D(d));
    }
    function sheen(a,b) {
      const g = c.createLinearGradient(-120,-165,115,180);
      g.addColorStop(0,a);
      g.addColorStop(1,b);
      return g;
    }
    function spark(x,y,r,fill) {
      c.save(); c.translate(x,y); c.scale(r/20,r/20);
      shape('M0 -20 Q1 -1 20 0 Q1 1 0 20 Q-1 1 -20 0 Q-1 -1 0 -20',fill);
      c.restore();
    }
    c.lineCap = c.lineJoin = 'round';
    dot(0,0,222,light+'42');
    for (let i=0;i<50;i++) {
      const a = i*Math.PI/25;
      dot(248*Math.cos(a),248*Math.sin(a),i%5 ? 2 : 4,light);
    }
    spark(182,-174,33,gold);
    spark(-209,119,22,light);
    dot(-176,-187,10,gold);
    dot(212,121,9,accent);
    c.save();
    c.shadowColor = ink+'36';
    c.shadowBlur = 34;
    c.shadowOffsetY = 20;
    function flat() { c.shadowColor = 'transparent'; }
    switch (theme) {
      case 'checklist':
        c.rotate(-.14);
        box(-141,-178,282,370,25,sheen(accent,ink));
        flat();
        box(-123,-162,246,330,14,white);
        box(-65,-192,130,47,13,ink);
        dot(0,-192,23,ink); dot(0,-193,10,light);
        box(-90,-109,150,15,7,ink);
        for(let i=0;i<3;i++) {
          const y = -62+i*72;
          box(-92,y,38,38,9,i===2?paper:accent);
          if(i<2) line('M-83 '+(y+19)+' l8 8 14 -17',white,6);
          box(-33,y+4,121-i*14,10,5,ink);
          box(-33,y+24,85-i*9,8,4,light);
        }
        c.translate(129,81); c.rotate(.74);
        box(-17,-124,34,222,7,gold);
        box(-17,-100,34,12,0,ink);
        box(2,-88,7,182,3,white+'70');
        shape('M-17 96 H17 L0 143 Z','#ffdfb8');
        shape('M-6 126 H6 L0 143 Z',ink);
        break;
      case 'code':
        c.rotate(-.08);
        box(-168,-166,359,252,24,sheen(light,accent));
        flat();
        box(-201,-124,378,262,24,ink);
        [gold,light,white].forEach((s,i)=>dot(-167+i*27,-93,7,s));
        box(-181,-66,338,2,1,light+'55');
        [155,223,186,114,170].forEach((w,i)=>{
          const x = -163+(i%4)*15, y = -38+i*33;
          box(x,y,47,13,6,i%2?gold:light);
          box(x+59,y,w-59,13,6,white+'bd');
        });
        box(49,42,152,134,26,sheen(accent,light));
        line('M101 84 l-24 25 24 24 M149 84 l24 25 -24 24 M134 76 l-18 66',white,10);
        break;
      case 'chart':
        c.rotate(-.08);
        box(-191,-146,382,295,25,white);
        flat();
        box(-162,-115,102,14,7,ink);
        for(let i=0;i<5;i++) box(-159,-65+i*44,317,2,1,ink+'19');
        [43,67,90,70,122,147,180].forEach((h,i)=>box(-151+i*45,112-h,27,h,6,sheen(light,accent)));
        line('M-156 39 L-84 3 -20 18 70 -67 148 -96',ink,8);
        dot(148,-96,16,gold);
        dot(-133,104,84,ink);
        line('M-133 48 A56 56 0 1 1 -185 125',light,21);
        line('M-188 103 A56 56 0 0 1 -154 52',gold,21);
        break;
      case 'orbit':
        c.rotate(-.37);
        line('M-236 0 A236 64 0 0 1 236 0',gold,15);
        flat();
        dot(0,0,157,sheen(light,ink));
        c.save(); c.clip();
        line('M-175 -96 Q0 -48 175 -96',white+'42',32);
        line('M-175 -53 Q0 -8 175 -53',light+'66',8);
        line('M-175 76 Q0 133 175 76',light+'44',25);
        c.restore();
        line('M-236 0 A236 64 0 0 0 236 0',gold,15);
        line('M-217 28 Q0 131 217 28',white,4);
        dot(118,-158,34,gold); dot(-162,141,18,light);
        break;
      case 'books':
        c.rotate(-.13);
        box(-177,-78,354,234,20,ink);
        flat();
        shape('M0 -89 Q-75 -133 -165 -103 V125 Q-68 101 0 139 Q65 101 165 125 V-103 Q75 -133 0 -89',white);
        line('M0 -85 V133',light,6);
        for (const x of [-139,23]) for(let i=0;i<6;i++)
          line('M'+x+' '+(-69+i*30)+' q48 -6 '+(i===5?70:111)+' 6',i===0?accent:ink+'55',i===0?12:7);
        shape('M75 -114 H116 V30 L95 12 75 30Z',gold);
        break;
      case 'server':
        for(let i=0;i<3;i++) {
          c.save(); c.translate(0,74-i*100);
          shape('M-166 0 L0 -79 166 0 V60 L0 139 -166 60Z',ink);
          flat();
          shape('M0 79 L166 0 V60 L0 139Z',accent);
          shape('M-166 0 L0 -79 166 0 0 79Z',i===2?light:paper);
          line('M-137 43 l72 34',light,9);
          dot(-37,91,7,gold); dot(-19,100,7,white);
          c.restore();
        }
        break;
      case 'chip':
        c.rotate(-.18);
        for(let i=0;i<4;i++) {
          for(let j=-2;j<=2;j++) {
            const x=j*44;
            line('M'+x+' -110 v-38 l'+j*20+' -27 v-22',light,9);
            dot(j*64,-199,10,j===0?gold:accent);
          }
          c.rotate(Math.PI/2);
        }
        flat();
        box(-132,-132,264,264,30,light);
        box(-116,-116,232,232,21,ink);
        line('M-71 46 L-32 -48 5 46 M-56 13 H-9 M42 -45 H78 M60 -45 V45 M42 45 H78',white,16);
        dot(-91,-91,7,gold);
        break;
      case 'peak':
        dot(0,0,206,sheen(paper,light));
        flat(); c.clip();
        dot(50,-75,65,gold);
        shape('M-230 66 L-95 -89 10 25 127 -74 235 35 V215 H-230Z',accent);
        shape('M-145 -32 L-95 -89 -45 -35 -82 -49 -99 -31 -115 -52Z',white);
        shape('M-230 25 Q-66 133 230 0 V220 H-230Z',ink);
        shape('M-57 225 Q99 150 1 124 Q-40 111 33 82 Q-8 111 34 118 Q168 149 35 225Z',light);
        break;
    }
    c.restore();
  }
  function typeset(c,title,width,poster,family='"Microsoft YaHei", "PingFang SC", sans-serif',startSize=poster?92:100) {
    const phrases = /(发布前清单|编程|工作流|部署|开发|检查)/g;
    const segmenter = typeof Intl.Segmenter === 'function' && new Intl.Segmenter('zh',{granularity:'word'});
    const words = segmenter
      ? title.split(phrases).flatMap((part,i) => i%2 ? [part] :
        Array.from(segmenter.segment(part), token => token.segment))
      : title.match(/[a-zA-Z0-9]+|./gu);
    const maxLines = poster ? 2 : 4;
    let lines;
    for (let size=startSize; size>=56; size-=4) {
      c.font = '800 '+size+'px '+family;
      const measure = str => c.measureText(str).width;
      const tokens = words.flatMap(word => measure(word)>width ? Array.from(word) : [word]);
      function wrap(limit) {
        const rows = [''];
        for (const token of tokens) {
          const prev = rows.at(-1);
          const next = (prev+token).trimStart();
          if (!prev || measure(next.trimEnd())<=limit || /^[，。？！：、）》]/.test(token)) rows[rows.length-1] = next;
          else rows.push(token.trimStart());
        }
        return rows.map(row=>row.trim());
      }
      lines = wrap(width);
      if (lines.length > maxLines || (size>80 && lines.length>2 && measure(title)*80/size<=width*2)) continue;
      if (lines.length>1) {
        // Keep the same row count while avoiding a very short final line.
        for (let limit=width-size/3;limit>width*.45;limit-=size/3) {
          const balanced = wrap(limit);
          if (balanced.length>lines.length) break;
          lines = balanced;
        }
      }
      if (lines.length===1 || lines.at(-1).length>1 || size<=68) return {lines,step:size*1.29};
    }
    lines.length = maxLines;
    const last = Array.from(lines.at(-1));
    while(c.measureText(last.join('')+'…').width>width) last.pop();
    lines[maxLines-1] = last.join('')+'…';
    return {lines,step:72};
  }

  function drawEdition(c,title,site,{theme,palette,layout,label}) {
    const [,paper,ink,accent,light,gold] = colors[palette];
    const serif = '"Songti SC","SimSun",serif';
    function rect(x,y,w,h,color) {
      c.fillStyle=color;
      c.fillRect(x,y,w,h);
    }
    function path(d,color,stroke=0) {
      const shape=new Path2D(d);
      if (stroke) {
        c.strokeStyle=color;
        c.lineWidth=stroke;
        c.stroke(shape);
      } else {
        c.fillStyle=color;
        c.fill(shape);
      }
    }
    function circle(x,y,r,color) {
      c.beginPath();
      c.arc(x,y,r,0,Math.PI*2);
      c.fillStyle=color;
      c.fill();
    }
    function caption(text,x,y,color,width,align='left') {
      c.textAlign=align;
      c.fillStyle=color;
      c.font='600 34px "Microsoft YaHei",sans-serif';
      c.fillText(text,x,y,width);
    }
    function heading(x,y,width,color,center=false,book=false,maxLines=2) {
      c.save();
      c.textAlign=center?'center':'left';
      c.textBaseline='middle';
      c.fillStyle=color;
      const {lines,step}=typeset(c,title,width,maxLines===2,book?serif:undefined,maxLines===4?80:92);
      lines.forEach((line,i)=>c.fillText(line,x,y+(i-(lines.length-1)/2)*step,width));
      c.restore();
    }
    function motif(x,y,scale) {
      c.save();
      c.translate(x,y);
      c.scale(scale,scale);
      illustrate(c,theme,ink,accent,light,gold,paper);
      c.restore();
    }
    c.save();
    if (layout==='record') {
      rect(0,0,1320,800,ink);
      circle(268,396,396,'#101320');
      for(let r=184;r<396;r+=12) path(`M${268-r} 396a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 -${2*r} 0`,light+'36',2);
      circle(268,396,176,paper);
      motif(268,396,.54);
      rect(562,0,758,800,paper);
      rect(562,0,12,800,accent);
      caption(label,636,104,accent,610);
      heading(636,398,620,ink,false,false,4);
      rect(636,676,610,3,ink);
      caption(site,636,744,ink,610);
    } else if (layout==='ticket') {
      rect(0,0,1320,800,accent);
      rect(50,60,1220,680,paper);
      rect(940,60,330,680,light);
      for(let y=96;y<705;y+=30) rect(938,y,4,14,ink);
      for(const y of [60,740]) circle(940,y,30,accent);
      caption(label,110,137,accent,740);
      heading(110,399,770,ink,false,false,4);
      caption(site,110,698,ink,740);
      motif(1106,338,.51);
      for(let x=990;x<1210;x+=10) rect(x,574,2+(x%7),72,ink);
    } else if (layout==='gazette') {
      rect(0,0,1320,800,paper);
      caption(site,70,88,ink,610);
      caption(label,1250,88,accent,540,'right');
      rect(70,120,1180,7,ink);
      rect(70,136,1180,2,ink);
      heading(660,304,1180,ink,true,true);
      rect(70,468,1180,286,light);
      for(let i=0;i<3;i++) path(`M70 ${615+i*28} Q400 ${310+i*50} 660 610 T1250 ${590+i*30}`,accent,6);
      circle(660,610,139,paper);
      motif(660,610,.47);
    } else if (layout==='folio') {
      rect(0,0,1320,800,'#faf3df');
      rect(0,0,106,800,ink);
      for(let i=0;i<1320;i+=5) rect(i,0,1,800,ink+'08');
      for(let i=0;i<800;i+=4) rect(0,i,1320,1,ink+'07');
      rect(85,0,3,800,'#e1b771');
      rect(122,0,2,800,ink+'40');
      path('M1090 0V168L1136 133L1182 168V0Z',accent);
      caption(label,196,124,accent,720);
      rect(196,164,816,2,ink+'60');
      heading(196,322,1040,ink,false,true);
      for(let i=0;i<14;i++) {
        const y=516+i*14;
        path('M196 '+y+' Q410 '+(y-92)+' 630 '+y+' T1064 '+y,accent+'60',2);
      }
      circle(1030,594,165,'#faf3df');
      circle(1030,594,150,accent+'20');
      motif(1030,594,.55);
      caption(site,196,748,ink,600);
    } else if (layout==='signal') {
      rect(0,0,1320,800,ink);
      for(let i=0;i<1320;i+=55) rect(i,0,1,800,light+'22');
      for(let i=0;i<800;i+=55) rect(0,i,1320,1,light+'22');
      const curve='M-8 670L144 610L237 654L424 519L537 565L706 464L829 529L1002 402L1112 440L1330 280';
      const area=c.createLinearGradient(0,300,0,800);
      area.addColorStop(0,light+'aa');
      area.addColorStop(1,light+'00');
      path(curve+'V800H-8Z',area);
      path(curve,light,8);
      for(const [x,y] of [[237,654],[424,519],[706,464],[1002,402],[1112,440]]) {
        circle(x,y,15,ink);
        circle(x,y,9,gold);
      }
      rect(74,72,10,40,gold);
      caption(label,104,105,light,660);
      heading(70,267,910,paper);
      motif(1140,163,.53);
      caption(site,1240,737,paper,570,'right');
    } else if (layout==='plan') {
      rect(0,0,1320,800,paper);
      rect(0,0,1320,481,ink);
      for(let i=0;i<1320;i+=40) rect(i,0,1,481,light+'38');
      for(let i=0;i<481;i+=40) rect(0,i,1320,1,light+'38');
      for(const r of [166,196,225]) {
        c.beginPath();
        c.arc(660,240,r,0,Math.PI*2);
        c.strokeStyle=light+'88';
        c.lineWidth=2;
        c.stroke();
      }
      path('M80 240H1240M660 0V481M275 92H1045M275 388H1045',light+'77',2);
      for(const x of [275,1045]) {
        path('M'+x+' 55V425',light,2);
        for(const y of [92,240,388]) circle(x,y,7,gold);
      }
      motif(660,240,.85);
      caption(label,62,82,paper,350);
      caption(site,1252,430,paper,340,'right');
      heading(660,642,1180,ink,true);
    } else {
      const sky=c.createLinearGradient(0,0,0,600);
      sky.addColorStop(0,paper);
      sky.addColorStop(1,light);
      rect(0,0,1320,800,sky);
      circle(1060,408,160,'#fff4ce');
      path('M0 465L190 405L270 424L470 348L650 450L822 384L1010 488L1320 318V800H0Z',accent+'65');
      path('M0 394L178 450L284 432L520 558L818 475L984 514L1320 405V800H0Z',accent);
      path('M0 525L350 632L496 605L710 654L982 562L1160 586L1320 525V800H0Z',ink);
      path('M430 800Q470 744 664 712T647 632Q596 604 794 571Q680 604 767 633Q906 673 762 719L650 800Z',paper+'aa');
      path('M927 127q24 -7 40 14q16 -26 43 -22M1035 186q14 -5 25 8q12 -16 28 -12',ink,5);
      for(const [x,y,h] of [[19,535,185],[68,546,110],[116,562,82],[1303,541,142],[1265,542,84]]) {
        c.save();
        c.translate(x,y);
        c.scale(h/100,h/100);
        path('M0 -100L-12 -65L-6 -68L-19 -43L-10 -47L-26 -12L-3 -18V3H3V-18L26 -12L10 -47L19 -43L6 -68L12 -65Z',ink);
        c.restore();
      }
      caption(label,76,99,ink,650);
      heading(72,227,820,ink);
      caption(site,78,732,paper,470);
      if(theme!=='peak') motif(1164,655,.46);
    }
    c.restore();
  }

  function draw(canvas,title,site,{theme,palette,layout,label}) {
    const c = canvas.getContext('2d');
    if (['folio','signal','plan','vista','record','ticket','gazette'].includes(layout)) {
      return drawEdition(c,title,site,{theme,palette,layout,label});
    }
    const [,paper,ink,accent,light,gold] = colors[palette];
    const poster = layout==='poster', night = layout==='night';
    const fg = night ? paper : ink;
    const x = poster ? 660 : night ? 607 : 76;
    const w = poster ? 1160 : 640;
    c.save();
    c.fillStyle = night ? ink : paper;
    c.fillRect(0,0,1320,800);
    const cx = poster?660:night?295:1025, cy = poster?266:403;
    const glow = c.createRadialGradient(cx,cy,20,cx,cy,poster?540:640);
    glow.addColorStop(0,light+'96');
    glow.addColorStop(1,light+'00');
    c.fillStyle = glow;
    c.fillRect(0,0,1320,800);
    for(let i=0;i<1320;i+=30) for(let j=0;j<800;j+=30) {
      if (Math.hypot(cx-i,cy-j)<(poster?420:360)) {
        c.fillStyle=fg+'22';
        c.fillRect(i,j,2.6,2.6);
      }
    }
    c.save(); c.translate(cx,cy);
    if(poster) c.scale(.81,.81);
    illustrate(c,theme,ink,accent,light,gold,paper);
    c.restore();
    c.fillStyle = night ? light : accent;
    c.font = 'bold 33px "Microsoft YaHei", sans-serif';
    c.fillRect(poster?68:x,84,38,7);
    c.fillText(label,poster?124:x+55,100,poster?300:510);
    c.fillStyle = fg;
    const {lines,step} = typeset(c,title,w,poster);
    c.textAlign = poster?'center':'left';
    c.textBaseline = 'middle';
    lines.forEach((line,i)=>c.fillText(line,x,(poster?622:402)+(i-(lines.length-1)/2)*step,w));
    c.textAlign = poster?'right':'left';
    c.font = '600 31px "Microsoft YaHei",sans-serif';
    c.fillText(site,poster?1252:x,poster?87:706,poster?320:560);
    if(!poster) {
      c.fillStyle=fg+'38';
      c.fillRect(x,655,w,2);
    }
    c.restore();
  }
  return {draw,suggest,themes,layouts,palettes};
})();
