const THEORIES = {
  FIFO:{
    title:"FIFO — First In, First Out",
    desc:"Trang được đưa vào bộ nhớ sớm nhất sẽ bị thay thế trước. Hoạt động như một hàng đợi (queue) — first in, first out.\n\nThuật toán này đơn giản nhưng có thể gây ra hiện tượng Bélády's Anomaly — khi tăng số frame lại làm tăng số page fault.",
    pseudo:`function FIFO(pages, numFrames):
  queue = []        // theo dõi thứ tự vào
  frames = {}
  faults = 0

  for page in pages:
    if page not in frames:
      faults++
      if len(queue) >= numFrames:
        oldest = queue.dequeue()   // lấy trang vào sớm nhất
        frames.remove(oldest)
      frames.add(page)
      queue.enqueue(page)          // ghi nhận thứ tự

  return faults`,
    pros:["Rất đơn giản, dễ hiện thực","Chi phí thấp — O(1) mỗi lần truy cập","Không cần phần cứng đặc biệt"],
    cons:["Bỏ qua tần suất và thời gian sử dụng","Có thể gây ra Bélády's Anomaly","Thường không tối ưu trong thực tế"],
    note:"Bélády's Anomaly: với FIFO, tăng số frame đôi khi lại làm tăng số page fault. Các thuật toán LRU/OPT không bị ảnh hưởng."
  },
  LRU:{
    title:"LRU — Least Recently Used",
    desc:"Khi xảy ra page fault, trang ít được sử dụng gần đây nhất sẽ bị thay thế. Thuật toán khai thác tính locality của chương trình — trang vừa dùng có khả năng dùng lại cao.\n\nThực tế thường dùng approximation vì chi phí tracking chính xác rất cao.",
    pseudo:`function LRU(pages, numFrames):
  recent = []       // thứ tự dùng (đuôi = mới nhất)
  faults = 0

  for page in pages:
    if page in recent:
      recent.remove(page)         // xóa vị trí cũ
      recent.append(page)         // đưa lên đầu (MRU)
    else:
      faults++
      if len(recent) >= numFrames:
        recent.pop(0)             // xóa LRU (cũ nhất)
      recent.append(page)

  return faults`,
    pros:["Hiệu quả cao, xấp xỉ OPT","Khai thác temporal locality","Không có Bélády's Anomaly"],
    cons:["Chi phí tracking cao hơn FIFO","Cần phần cứng hỗ trợ để hiệu quả","Phức tạp hơn FIFO"],
    note:"Trong thực tế, Linux dùng variant 'two-list LRU' (active/inactive list) để approximation LRU hiệu quả."
  },
  CLOCK:{
    title:"CLOCK — Second Chance",
    desc:"Biến thể hiệu quả của FIFO với reference bit. Một con trỏ (clock hand) quét vòng qua các frame. Trang có bit=1 được cho cơ hội thứ hai (reset về 0); trang có bit=0 bị thay thế.\n\nĐây là thuật toán được dùng thực tế trong nhiều OS như Linux, BSD.",
    pseudo:`function CLOCK(pages, numFrames):
  frames[0..n-1] = null
  bits[0..n-1] = 0
  ptr = 0           // clock hand
  faults = 0

  for page in pages:
    if page in frames:
      bits[indexOf(page)] = 1   // set reference bit
    else:
      faults++
      while True:
        if frames[ptr] == null or bits[ptr] == 0:
          frames[ptr] = page
          bits[ptr] = 1
          ptr = (ptr + 1) % numFrames
          break
        else:
          bits[ptr] = 0         // second chance
          ptr = (ptr + 1) % numFrames

  return faults`,
    pros:["Hiệu quả hơn FIFO thuần túy","Chi phí O(1) amortized","Được dùng trong OS thực tế (Linux, BSD)"],
    cons:["Vị trí clock hand ảnh hưởng kết quả","Vẫn là approximation của LRU","Phức tạp hơn FIFO đôi chút"],
    note:"Linux dùng 'clock-pro' / 'two-list' variant của CLOCK trong page reclaim subsystem."
  },
  OPT:{
    title:"OPT — Optimal (Bélády's Algorithm)",
    desc:"Thuật toán lý thuyết tối ưu. Khi xảy ra fault, trang sẽ không được dùng lâu nhất trong tương lai bị thay thế. Cho số page fault thấp nhất có thể.\n\nKhông thể hiện thực trong thực tế vì cần biết trước chuỗi tham chiếu. Dùng làm chuẩn so sánh.",
    pseudo:`function OPT(pages, numFrames):
  frames = {}
  faults = 0

  for i, page in enumerate(pages):
    if page not in frames:
      faults++
      if len(frames) >= numFrames:
        // tìm trang dùng xa nhất trong tương lai
        victim = argmax over frames:
          next = next index j > i where pages[j] == pg
          return j if found, else ∞
        frames.remove(victim)
      frames.add(page)

  return faults`,
    pros:["Số page fault thấp nhất có thể","Không có Bélády's Anomaly","Benchmark lý tưởng để so sánh"],
    cons:["Cần biết trước chuỗi tham chiếu","Không thể hiện thực trong OS thực","Chỉ dùng cho phân tích lý thuyết"],
    note:"OPT = lower bound lý thuyết. Khi đánh giá thuật toán thực, so sánh với OPT cho thấy mức độ gần tối ưu."
  }
};

const ALGO_COLORS = {FIFO:'#00ff88',LRU:'#00d4ff',CLOCK:'#ffaa00',OPT:'#a855f7'};
let pages=[], simData=null, currentStep=-1, intervalId=null, activeAlgo='FIFO', logEntries=[];

// ── TAG INPUT ──
const tagContainer=document.getElementById('tagContainer');
const pageInput=document.getElementById('pageInput');
function renderTags(){
  tagContainer.innerHTML=pages.map((p,i)=>`<span class="ref-tag">${p}<button class="tag-del" data-i="${i}">×</button></span>`).join('');
  tagContainer.querySelectorAll('.tag-del').forEach(b=>{b.onclick=e=>{e.stopPropagation();pages.splice(+b.dataset.i,1);renderTags();}});
}
function addPage(v){const x=v.trim();if(!x||isNaN(+x))return;pages.push(x);renderTags();pageInput.value='';pageInput.focus();}
document.getElementById('addPageBtn').onclick=()=>addPage(pageInput.value);
pageInput.onkeydown=e=>{if(e.key==='Enter')addPage(pageInput.value);};
tagContainer.onclick=e=>{if(e.target===tagContainer)pageInput.focus();};
document.querySelectorAll('.btn-preset[data-str]').forEach(b=>{b.onclick=()=>{pages=b.dataset.str.split(',').map(s=>s.trim());renderTags();};});

// ── ALGO BUTTONS ──
document.querySelectorAll('.btn-algo').forEach(b=>{
  b.onclick=()=>{
    document.querySelectorAll('.btn-algo').forEach(x=>x.classList.remove('active'));
    b.classList.add('active');
    activeAlgo=b.dataset.algo;
    document.getElementById('visual-title').childNodes[0].textContent=`Memory States (${activeAlgo}) `;
    document.getElementById('algoVizTitle').textContent=`Algorithm State — ${activeAlgo}`;
  };
});

// ── SLIDERS ──
document.getElementById('frame-slider').oninput=function(){document.getElementById('frame-display').textContent=this.value;};
document.getElementById('speed-slider').oninput=function(){
  document.getElementById('speed-display').textContent=this.value+'x';
  document.querySelectorAll('.btn-spd').forEach(b=>b.classList.toggle('active',+b.dataset.spd===+this.value));
};
document.querySelectorAll('.btn-spd').forEach(b=>{
  b.onclick=()=>{
    const s=+b.dataset.spd;
    document.getElementById('speed-slider').value=s;
    document.getElementById('speed-display').textContent=s+'x';
    document.querySelectorAll('.btn-spd').forEach(x=>x.classList.toggle('active',x===b));
  };
});
document.getElementById('cmpFrameSlider').oninput=function(){document.getElementById('cmpFrameDisplay').textContent=this.value;};

// ── ALGORITHMS ──
function runFIFO(pg,f){
  let mem=[],q=[],faults=0,snaps=[];
  pg.forEach((p,i)=>{
    let fault=!mem.includes(p),ev=null;
    if(fault){faults++;if(mem.length>=f){ev=q.shift();mem.splice(mem.indexOf(ev),1);}mem.push(p);q.push(p);}
    snaps.push({state:[...mem],fault,faults,hits:i+1-faults,ev,page:p,queue:[...q]});
  });
  return{faults,snaps};
}
function runLRU(pg,f){
  let rec=[],faults=0,snaps=[];
  pg.forEach((p,i)=>{
    let idx=rec.indexOf(p),fault=idx===-1,ev=null;
    if(fault){faults++;if(rec.length>=f){ev=rec.shift();}rec.push(p);}
    else{rec.splice(idx,1);rec.push(p);}
    snaps.push({state:[...rec],fault,faults,hits:i+1-faults,ev,page:p,recent:[...rec]});
  });
  return{faults,snaps};
}
function runCLOCK(pg,f){
  let mem=new Array(f).fill(null),bits=new Array(f).fill(0),ptr=0,faults=0,snaps=[];
  pg.forEach((p,i)=>{
    let idx=mem.indexOf(p),fault=idx===-1,ev=null;
    if(!fault){bits[idx]=1;}
    else{
      faults++;
      while(true){if(mem[ptr]===null||bits[ptr]===0){ev=mem[ptr];mem[ptr]=p;bits[ptr]=1;ptr=(ptr+1)%f;break;}else{bits[ptr]=0;ptr=(ptr+1)%f;}}
    }
    snaps.push({state:mem.filter(x=>x!==null),fault,faults,hits:i+1-faults,ev,page:p,memFull:[...mem],bitsFull:[...bits],ptr:(ptr-1+f)%f});
  });
  return{faults,snaps};
}
function runOPT(pg,f){
  let mem=[],faults=0,snaps=[];
  pg.forEach((p,i)=>{
    let fault=!mem.includes(p),ev=null;
    if(fault){
      faults++;
      if(mem.length>=f){
        let far=-1;ev=mem[0];
        mem.forEach(m=>{let n=pg.indexOf(m,i+1);if(n===-1){ev=m;far=Infinity;}else if(n>far){far=n;ev=m;}});
        mem.splice(mem.indexOf(ev),1);
      }
      mem.push(p);
    }
    let fm={};mem.forEach(m=>{let n=pg.indexOf(m,i+1);fm[m]=n===-1?Infinity:n-i;});
    snaps.push({state:[...mem],fault,faults,hits:i+1-faults,ev,page:p,futureMap:fm});
  });
  return{faults,snaps};
}
function runAlgo(a,pg,f){
  if(a==='FIFO')return runFIFO(pg,f);if(a==='LRU')return runLRU(pg,f);
  if(a==='CLOCK')return runCLOCK(pg,f);return runOPT(pg,f);
}

// ── RENDER TABLE ──
function renderTable(step){
  if(!simData||step<0)return;
  const frames=+document.getElementById('frame-slider').value;
  const snap=simData.snaps[step];
  let h='<div class="sim-wrap"><table class="sim-table"><thead><tr><th>Frame</th>';
  pages.forEach((p,i)=>{
    const cls=i>step?' class="cell-dim"':i===step?' style="color:#fff;font-weight:700"':'';
    h+=`<th${cls}>${p}</th>`;
  });
  h+='</tr></thead><tbody>';
  for(let f=0;f<frames;f++){
    h+=`<tr><td class="row-label">Khung ${f+1}</td>`;
    pages.forEach((p,j)=>{
      if(j<=step){
        const s=simData.snaps[j];const v=s.state[f]!==undefined?s.state[f]:'';
        let cls='';
        if(j===step&&v!==''){cls=s.fault?' class="cell-new"':' class="cell-current"';}
        h+=`<td${cls}>${v}</td>`;
      }else h+='<td class="cell-dim"></td>';
    });
    h+='</tr>';
  }
  h+='<tr><td class="row-label">Trạng thái</td>';
  pages.forEach((p,j)=>{
    if(j<=step){const s=simData.snaps[j];h+=s.fault?`<td class="cell-fault">Lỗi</td>`:`<td class="cell-hit">Hit</td>`;}
    else h+='<td></td>';
  });
  h+='</tr></tbody></table></div>';
  const va=document.getElementById('visualArea');
  va.style.alignItems='flex-start';va.style.justifyContent='flex-start';
  va.innerHTML=h;
  document.getElementById('faultDisplay').textContent=snap.faults;
  document.getElementById('hitDisplay').textContent=snap.hits;
  const tot=step+1;
  document.getElementById('rateDisplay').textContent=(snap.faults/tot*100).toFixed(1)+'%';
  document.getElementById('hitRateDisplay').textContent=(snap.hits/tot*100).toFixed(1)+'%';
  updateStepDots(step);renderAlgoViz(step);renderMiniChart(step);
}

// ── STEP DOTS ──
function updateStepDots(cur){
  if(!simData)return;
  const d=document.getElementById('stepDots');
  d.innerHTML=simData.snaps.map((s,i)=>{
    let c='sdot';
    if(i<cur)c+=s.fault?' fault done':' done';
    if(i===cur)c+=s.fault?' fault cur':' cur';
    return`<div class="${c}" data-i="${i}" title="Step ${i+1}: Page ${pages[i]} — ${s.fault?'FAULT':'HIT'}"></div>`;
  }).join('');
  d.querySelectorAll('.sdot').forEach(dot=>{
    dot.onclick=()=>{clearInterval(intervalId);document.getElementById('runDot').style.display='none';currentStep=+dot.dataset.i;renderTable(currentStep);rebuildLog(currentStep);};
  });
}

// ── MINI CHART ──
function renderMiniChart(upTo){
  if(!simData)return;
  const c=document.getElementById('miniChart');
  const snaps=simData.snaps.slice(0,upTo+1);
  if(!snaps.length){c.innerHTML='';return;}
  c.innerHTML=snaps.map((s,i)=>{
    const h=Math.max(4,Math.round((s.fault?s.faults:s.hits)/(i+1)*34));
    return`<div class="mbar ${s.fault?'f':'h'}" style="height:${h}px" title="Step ${i+1}: ${s.fault?'FAULT':'HIT'}"></div>`;
  }).join('');
}

// ── ALGO VIZ ──
function renderAlgoViz(step){
  if(!simData||step<0)return;
  const snap=simData.snaps[step];
  const frames=+document.getElementById('frame-slider').value;
  const area=document.getElementById('algoVizArea');
  let h='<div class="algo-viz-wrap">';

  if(activeAlgo==='FIFO'){
    h+=`<div class="av-box"><div class="av-label">Queue (front → back)</div><div class="av-frames">`;
    const q=snap.queue||snap.state;
    q.forEach((pg,i)=>{
      const isNew=snap.fault&&i===q.length-1;
      h+=`<div class="av-frame ${snap.fault&&isNew?'is-fault':''}">
        <span class="av-pg">${pg}</span>
        ${i===0?'<span class="av-ptr">← NEXT</span>':''}
        ${isNew?'<span class="av-badge ab-new">NEW</span>':''}
      </div>`;
    });
    for(let i=q.length;i<frames;i++) h+=`<div class="av-frame"><span class="av-pg empty">—</span></div>`;
    h+='</div></div>';
  }
  else if(activeAlgo==='LRU'){
    h+=`<div class="av-box"><div class="av-label">Stack (bottom=LRU, top=MRU)</div><div class="av-frames">`;
    const rec=[...(snap.recent||snap.state)].reverse();
    rec.forEach((pg,i)=>{
      const isMRU=i===0,isLRU=i===rec.length-1;
      const isNew=snap.fault&&isMRU;
      h+=`<div class="av-frame ${isNew?'is-fault':isMRU?'is-hit':''}">
        <span class="av-pg">${pg}</span>
        <span class="av-mru">${isMRU?'MRU':isLRU?'LRU':''}</span>
        ${isNew?'<span class="av-badge ab-new">LOADED</span>':''}
        ${!snap.fault&&isMRU?'<span class="av-badge ab-hit">PROMOTED</span>':''}
      </div>`;
    });
    for(let i=rec.length;i<frames;i++) h+=`<div class="av-frame"><span class="av-pg empty">—</span></div>`;
    h+='</div></div>';
  }
  else if(activeAlgo==='CLOCK'){
    h+=`<div class="av-box"><div class="av-label">Clock Frames</div><div class="av-frames">`;
    const mf=snap.memFull||[];const bf=snap.bitsFull||[];const ptr=snap.ptr;
    for(let i=0;i<frames;i++){
      const pg=mf[i];const bit=bf[i];const isPtr=i===ptr;
      h+=`<div class="av-frame ${isPtr&&snap.fault?'is-fault':''}">
        ${isPtr?'<span class="clock-arrow">▶</span>':''}
        <span class="av-pg ${pg===null?'empty':''}">${pg!==null?pg:'—'}</span>
        <div class="clock-bit ${bit?'bit1':'bit0'}" title="Ref bit: ${bit}">${bit}</div>
        ${isPtr&&snap.fault?'<span class="av-badge ab-new">EVICT</span>':''}
      </div>`;
    }
    h+='</div></div>';
    h+=`<div class="av-event"><div class="av-label">Clock Hand</div>
      <div style="font-size:12px;color:#ffaa00;margin-top:4px">▶ Frame ${ptr+1}</div>
      <div style="font-size:11px;color:#94a3b8;margin-top:6px;line-height:1.6">bit=1 → second chance (reset to 0)<br>bit=0 → evict this frame</div>
    </div>`;
  }
  else if(activeAlgo==='OPT'){
    h+=`<div class="av-box"><div class="av-label">Frames + Future Distance</div><div class="av-frames">`;
    const fm=snap.futureMap||{};
    snap.state.forEach(pg=>{
      const d=fm[pg];const inf=d===Infinity||d===undefined;
      const cls=inf?'opt-inf':d>4?'opt-far':'opt-near';
      const isEv=snap.ev===pg;
      h+=`<div class="av-frame ${isEv?'is-fault':''}">
        <span class="av-pg">${pg}</span>
        <span class="opt-dist ${cls}">${inf?'∞ never':'+'+d+' steps'}</span>
        ${isEv?'<span class="av-badge ab-evict">EVICTED</span>':''}
      </div>`;
    });
    for(let i=snap.state.length;i<frames;i++) h+=`<div class="av-frame"><span class="av-pg empty">—</span></div>`;
    h+='</div></div>';
  }

  // Event box
  h+=`<div class="av-event"><div class="av-label">Event</div>
    <div class="av-event-val ${snap.fault?'ev-fault':'ev-hit'}">
      Page <b>${snap.page}</b>: ${snap.fault?`❌ FAULT${snap.ev?` (evict ${snap.ev})`:''}`: `✓ HIT`}
    </div>
    <div style="margin-top:8px;font-size:11px;color:#94a3b8">Frames: [${snap.state.join(', ')||'empty'}]</div>
  </div>`;

  h+='</div>';
  area.innerHTML=h;
}

// ── LOG ──
function addLogEntry(step){
  if(!simData||step<0)return;
  const s=simData.snaps[step];
  logEntries.push({step:step+1,page:s.page,fault:s.fault,state:[...s.state],ev:s.ev||null});
  renderLog();
}
function rebuildLog(step){
  logEntries=[];
  for(let i=0;i<=step;i++){const s=simData.snaps[i];logEntries.push({step:i+1,page:s.page,fault:s.fault,state:[...s.state],ev:s.ev||null});}
  renderLog();
}
function renderLog(){
  const area=document.getElementById('logArea');
  document.getElementById('logCount').textContent=`${logEntries.length} bước`;
  if(!logEntries.length){area.innerHTML='<div style="color:#4a7a5a;font-size:12px;text-align:center;padding:8px">Chưa có sự kiện...</div>';return;}
  area.innerHTML=[...logEntries].reverse().map(e=>`
    <div class="log-entry ${e.fault?'le-fault':'le-hit'}">
      <span class="le-step">#${e.step}</span>
      <span class="le-page">${e.page}</span>
      <span class="le-text">${e.fault?`Page fault. Nạp vào bộ nhớ.${e.ev?` Loại trang <b style="color:#ffaa00">${e.ev}</b>.`:''}`: `Page hit. Tìm thấy trong bộ nhớ.`} [${e.state.join(', ')}]</span>
      <span class="le-badge ${e.fault?'lb-f':'lb-h'}">${e.fault?'FAULT':'HIT'}</span>
    </div>`).join('');
}

// ── SIMULATION CONTROLS ──
function prepare(){
  if(!pages.length)return false;
  const f=+document.getElementById('frame-slider').value;
  simData=runAlgo(activeAlgo,pages,f);currentStep=-1;logEntries=[];
  document.getElementById('stepDots').innerHTML='';
  if(simData) document.getElementById('stepDots').innerHTML=simData.snaps.map((_,i)=>`<div class="sdot" data-i="${i}"></div>`).join('');
  return true;
}
function clearSim(){
  clearInterval(intervalId);simData=null;currentStep=-1;logEntries=[];
  const va=document.getElementById('visualArea');
  va.style.alignItems='center';va.style.justifyContent='center';
  va.innerHTML='<span class="placeholder-text">Thêm trang và nhấn RUN...</span>';
  document.getElementById('algoVizArea').innerHTML='<div style="color:#4a7a5a;font-size:12px;text-align:center;padding:10px">Chạy simulation để xem trạng thái thuật toán...</div>';
  document.getElementById('logArea').innerHTML='<div style="color:#4a7a5a;font-size:12px;text-align:center;padding:8px">Chưa có sự kiện...</div>';
  document.getElementById('stepDots').innerHTML='';
  document.getElementById('miniChart').innerHTML='';
  document.getElementById('faultDisplay').textContent='0';
  document.getElementById('hitDisplay').textContent='0';
  document.getElementById('rateDisplay').textContent='—';
  document.getElementById('hitRateDisplay').textContent='—';
  document.getElementById('logCount').textContent='0 bước';
  document.getElementById('runDot').style.display='none';
}
document.getElementById('simulateBtn').onclick=()=>{
  clearInterval(intervalId);
  if(!prepare())return;
  const spd=+document.getElementById('speed-slider').value;
  const delay=Math.round(1100/spd);
  document.getElementById('runDot').style.display='inline-block';
  intervalId=setInterval(()=>{
    currentStep++;
    if(currentStep>=pages.length){clearInterval(intervalId);document.getElementById('runDot').style.display='none';}
    else{renderTable(currentStep);addLogEntry(currentStep);}
  },delay);
};
document.getElementById('stepBtn').onclick=()=>{
  clearInterval(intervalId);document.getElementById('runDot').style.display='none';
  if(!simData&&!prepare())return;
  if(currentStep<pages.length-1){currentStep++;renderTable(currentStep);addLogEntry(currentStep);}
};
document.getElementById('resetBtn').onclick=clearSim;

// ── MODE TABS ──
document.querySelectorAll('.btn-tab').forEach(b=>{
  b.onclick=()=>{
    document.querySelectorAll('.btn-tab').forEach(x=>x.classList.remove('active'));b.classList.add('active');
    const m=b.dataset.mode;
    document.getElementById('singleMode').style.display=m==='single'?'':'none';
    document.getElementById('compareMode').style.display=m==='compare'?'':'none';
  };
});
document.getElementById('compareTopBtn').onclick=()=>{
  document.querySelectorAll('.btn-tab').forEach(x=>x.classList.remove('active'));
  document.querySelector('[data-mode="compare"]').classList.add('active');
  document.getElementById('singleMode').style.display='none';
  document.getElementById('compareMode').style.display='';
};

// ── COMPARE ──
document.querySelectorAll('.btn-preset[data-cmp]').forEach(b=>{b.onclick=()=>{document.getElementById('cmpInput').value=b.dataset.cmp;};});
document.getElementById('cmpRunBtn').onclick=()=>{
  const raw=document.getElementById('cmpInput').value;
  const pgs=raw.split(',').map(s=>s.trim()).filter(s=>s&&!isNaN(+s));
  if(!pgs.length)return;
  const f=+document.getElementById('cmpFrameSlider').value;
  const results={};['FIFO','LRU','CLOCK','OPT'].forEach(a=>{results[a]=runAlgo(a,pgs,f);});
  const minF=Math.min(...Object.values(results).map(r=>r.faults));
  const maxF=Math.max(...Object.values(results).map(r=>r.faults));
  const tot=pgs.length;
  document.getElementById('compareGrid').innerHTML=['FIFO','LRU','CLOCK','OPT'].map(algo=>{
    const r=results[algo];const best=r.faults===minF;
    const fr=(r.faults/tot*100).toFixed(1);const hr=((tot-r.faults)/tot*100).toFixed(1);
    const bw=maxF>0?Math.round((1-r.faults/maxF)*100):100;
    return`<div class="cmp-card ${best?'best':''}">
      <div class="cmp-head" style="color:${ALGO_COLORS[algo]}">${algo}${best?'<span class="crown">★ BEST</span>':''}</div>
      <div class="cmp-body">
        <div class="cmp-row"><span class="cmp-k">Page Faults</span><span class="cmp-v" style="color:#ff3355">${r.faults}</span></div>
        <div class="cmp-row"><span class="cmp-k">Page Hits</span><span class="cmp-v" style="color:#00ff88">${tot-r.faults}</span></div>
        <div class="cmp-row"><span class="cmp-k">Fault Rate</span><span class="cmp-v" style="color:#00d4ff">${fr}%</span></div>
        <div class="cmp-row"><span class="cmp-k">Hit Rate</span><span class="cmp-v" style="color:#ffaa00">${hr}%</span></div>
        <div class="cmp-barwrap"><div class="cmp-bar" style="width:${bw}%;background:${ALGO_COLORS[algo]}"></div></div>
        <div style="font-size:9px;color:#4a7a5a;margin-top:4px;letter-spacing:1px">EFFICIENCY (higher = fewer faults)</div>
      </div>
    </div>`;
  }).join('');
};

// ── THEORY MODAL ──
function buildTheory(algo){
  const t=THEORIES[algo];if(!t)return;
  document.getElementById('theoryModalTitle').textContent=t.title;
  // tabs
  const tabs=document.getElementById('theoryTabs');
  tabs.innerHTML=['FIFO','LRU','CLOCK','OPT'].map(a=>`<button class="btn-mtab ${a===algo?'active':''}" data-ta="${a}">${a}</button>`).join('');
  tabs.querySelectorAll('.btn-mtab').forEach(b=>{b.onclick=()=>buildTheory(b.dataset.ta);});
  document.getElementById('theoryModalBody').innerHTML=`
    <div class="theory-section"><div class="t-label">Mô tả</div><div class="t-text">${t.desc}</div></div>
    <div class="theory-section"><div class="t-label">Pseudocode</div><pre class="t-code">${t.pseudo}</pre></div>
    <div class="theory-section"><div class="t-label">Ưu & Nhược điểm</div>
      <div class="pro-con">
        <div class="pros"><div class="pc-title">✓ Ưu điểm</div>${t.pros.map(p=>`<div>• ${p}</div>`).join('')}</div>
        <div class="cons"><div class="pc-title">✕ Nhược điểm</div>${t.cons.map(c=>`<div>• ${c}</div>`).join('')}</div>
      </div>
    </div>
    <div class="theory-section"><div class="t-label">Lưu ý</div><div class="t-note">${t.note}</div></div>`;
}
document.getElementById('theoryBtn').onclick=()=>{buildTheory(activeAlgo);document.getElementById('theoryModal').classList.add('show');};
document.getElementById('closeTheory').onclick=()=>document.getElementById('theoryModal').classList.remove('show');
document.getElementById('theoryModal').onclick=e=>{if(e.target===document.getElementById('theoryModal'))document.getElementById('theoryModal').classList.remove('show');};

// ── INIT ──
pages=['7','0','1','2','0','3','0','4','2','3','0','3'];
renderTags();