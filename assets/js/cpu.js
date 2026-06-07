(function(){
'use strict';

/* ── CONSTANTS ─────────────────────────────────────────────────────── */
const COLORS = ['#00ffff','#3b82f6','#facc15','#10b981','#ef4444','#a855f7','#f97316','#ec4899','#14b8a6','#8b5cf6'];
const THEORIES = {
  'FCFS':        'First-Come, First-Served (FCFS)\n\nThe simplest CPU scheduling algorithm. Processes are executed in the exact order they arrive in the ready queue.\n\n✦ Non-preemptive — a process runs until it finishes.\n✦ Can cause the "Convoy Effect": short processes wait behind long ones.\n✦ Average waiting time is often quite long.\n\nFormula:\n  Turnaround Time = Completion − Arrival\n  Waiting Time    = Turnaround − Burst',
  'SJF':         'Shortest Job First (SJF — Non-Preemptive)\n\nAmong all processes that have arrived, the one with the smallest burst time is selected next.\n\n✦ Provably optimal for minimizing average waiting time.\n✦ Requires knowing burst times in advance.\n✦ Long processes may starve if short ones keep arriving.',
  'SRTF':        'Shortest Remaining Time First (SRTF)\n\nPreemptive version of SJF. At every time unit the CPU checks if a newly arrived process has a shorter remaining time than the current one.\n\n✦ Optimal for average waiting time.\n✦ High context-switch overhead.\n✦ Starvation possible for long processes.',
  'ROUND ROBIN': 'Round Robin (RR)\n\nEach process receives a fixed time slice (Time Quantum Q) in cyclic order. After Q units the process is preempted and goes to the back of the ready queue.\n\n✦ Fair — no process waits more than (n−1)×Q.\n✦ Performance heavily depends on Q.\n✦ High Q → degrades to FCFS. Low Q → excessive context switches.',
  'PRIORITY':    'Priority Scheduling\n\nCPU is allocated to the process with the highest priority (lowest number).\n\n✦ Non-Preemptive: runs to completion once started.\n✦ Preemptive: a higher-priority arrival interrupts the current process.\n✦ Risk: Starvation of low-priority processes (solved by aging).',
  'MLFQ':        'Multi-Level Feedback Queue (MLFQ)\n\nProcesses are placed in multiple queues with decreasing priority. New processes start in the highest-priority queue with a small quantum. If a process uses its full quantum it is demoted to a lower queue.\n\n✦ Adapts dynamically to process behavior.\n✦ I/O-bound processes stay at high priority.\n✦ CPU-bound processes gradually sink to lower queues.',
  'COMPARE':     'Compare All Algorithms\n\nRuns FCFS, SJF, SRTF, Round Robin and Priority simultaneously with the same process set, then displays side-by-side performance metrics.\n\n✦ Useful for understanding trade-offs.\n✦ Compare average waiting time and turnaround time across all algorithms at a glance.'
};

/* ── DOM REFS ─────────────────────────────────────────────────────── */
const tbody      = document.getElementById('process-tbody');
const ganttArea  = document.getElementById('gantt-area');
const statesArea = document.getElementById('states-area');
const metricsArea= document.getElementById('metrics-area');
const ganttTitle = document.getElementById('gantt-title');
const timeSlider = document.getElementById('time-slider');
const timeDisplay= document.getElementById('time-display');

/* ── STATE ───────────────────────────────────────────────────────── */
let currentAlgo = 'FCFS';
let simData = null, currentStep = -1, intervalId = null;

/* ── ALGO BUTTONS ────────────────────────────────────────────────── */
document.querySelectorAll('.btn-algo').forEach(b => {
  b.addEventListener('click', () => {
    document.querySelectorAll('.btn-algo').forEach(x => x.classList.remove('active'));
    b.classList.add('active');
    currentAlgo = b.dataset.algo;
    syncParamPanel();
    updateGanttTitle();
    document.querySelectorAll('.priority-input').forEach(i => i.disabled = currentAlgo !== 'PRIORITY');
    clearSim();
  });
});

function syncParamPanel() {
  const noParam = ['FCFS','SJF','SRTF','COMPARE'];
  document.getElementById('param-empty').style.display   = noParam.includes(currentAlgo) ? 'block' : 'none';
  document.getElementById('param-rr').style.display      = currentAlgo === 'ROUND ROBIN' ? 'block' : 'none';
  document.getElementById('param-priority').style.display= currentAlgo === 'PRIORITY'    ? 'block' : 'none';
  document.getElementById('param-mlfq').style.display    = currentAlgo === 'MLFQ'        ? 'block' : 'none';
}

function updateGanttTitle() {
  let t = 'Gantt Chart ' + currentAlgo;
  if (currentAlgo === 'ROUND ROBIN') t += ` (Q=${document.getElementById('tq-slider').value})`;
  else if (currentAlgo === 'MLFQ')   t += ` (${document.getElementById('ql-slider').value} Levels)`;
  else if (currentAlgo === 'SJF' || currentAlgo === 'PRIORITY') t += ' (Non-Preemptive)';
  ganttTitle.textContent = t.toUpperCase();
}

/* ── SLIDERS ─────────────────────────────────────────────────────── */
document.getElementById('tq-slider').oninput = function() {
  document.getElementById('tq-display').textContent = this.value;
  updateGanttTitle();
};
document.getElementById('ql-slider').oninput = function() {
  document.getElementById('ql-display').textContent = this.value;
  updateGanttTitle();
};
document.getElementById('speed-slider').oninput = function() {
  document.getElementById('speed-display').textContent = this.value + 'x';
};
timeSlider.oninput = function() {
  timeDisplay.textContent = this.value;
  if (simData) {
    const t = Math.min(+this.value, simData.snapshots.length - 1);
    if (t >= 0) renderStep(t);
  }
};

/* ── TOGGLE BUTTONS ─────────────────────────────────────────────── */
document.querySelectorAll('.btn-toggle').forEach(btn => {
  btn.addEventListener('click', function() {
    this.closest('.toggle-group').querySelectorAll('.btn-toggle').forEach(s => s.classList.remove('active'));
    this.classList.add('active');
  });
});

/* ── ADD / REMOVE PROCESS ───────────────────────────────────────── */
document.querySelector('.btn-add').addEventListener('click', () => {
  const n = tbody.rows.length;
  if (n >= 10) { alert('Limit is 10 processes!'); return; }
  const c = COLORS[n % COLORS.length];
  const isPr = currentAlgo === 'PRIORITY';
  const r = tbody.insertRow();
  r.innerHTML = `
    <td><span class="color-dot" style="background:${c};box-shadow:0 0 6px ${c}"></span></td>
    <td class="pid-text">P${n+1}</td>
    <td><input class="num-input" type="number" min="0" value="0"></td>
    <td><input class="num-input" type="number" min="1" value="5"></td>
    <td><input class="num-input priority-input" type="number" min="1" value="1" ${isPr ? '' : 'disabled'}></td>`;
});
document.querySelector('.btn-remove').addEventListener('click', () => {
  if (tbody.rows.length > 1) tbody.deleteRow(-1);
  else alert('At least 1 process required!');
});

/* ── READ PROCESSES ─────────────────────────────────────────────── */
function getProcesses() {
  return Array.from(tbody.rows).map((r, i) => {
    const ins = r.querySelectorAll('input');
    return { pid: `P${i+1}`, at: +ins[0].value, bt: +ins[1].value, pr: +ins[2].value, color: COLORS[i % COLORS.length] };
  });
}

/* ── SCHEDULING ALGORITHMS ──────────────────────────────────────── */
function runFCFS(procs) {
  const p = [...procs].sort((a,b) => a.at - b.at);
  let t = 0, g = [];
  p.forEach(x => { if (t < x.at) t = x.at; g.push({pid:x.pid,start:t,end:t+x.bt,color:x.color}); t += x.bt; });
  return g;
}
function runSJF(procs) {
  const p = procs.map(x=>({...x})); let t=0,g=[],done=new Set();
  while (done.size < p.length) {
    const av = p.filter(x => !done.has(x.pid) && x.at <= t);
    if (!av.length) { t = Math.min(...p.filter(x=>!done.has(x.pid)).map(x=>x.at)); continue; }
    av.sort((a,b) => a.bt - b.bt || a.at - b.at);
    const x = av[0]; g.push({pid:x.pid,start:t,end:t+x.bt,color:x.color}); t += x.bt; done.add(x.pid);
  }
  return g;
}
function runSRTF(procs) {
  const p = procs.map(x=>({...x,rem:x.bt}));
  const total = p.reduce((s,x)=>s+x.bt,0) + Math.max(...p.map(x=>x.at)) + 2;
  let t=0,g=[],cur=null,seg=0;
  for (let i=0; i<=total; i++) {
    if (p.every(x=>x.rem<=0)) { if(cur) g.push({pid:cur.pid,start:seg,end:i,color:cur.color}); break; }
    const av = p.filter(x=>x.rem>0&&x.at<=i);
    if (!av.length) { if(cur){g.push({pid:cur.pid,start:seg,end:i,color:cur.color});cur=null;} continue; }
    av.sort((a,b)=>a.rem-b.rem||a.at-b.at);
    const nx = av[0];
    if (!cur || cur.pid !== nx.pid) { if(cur)g.push({pid:cur.pid,start:seg,end:i,color:cur.color}); cur=nx;seg=i; }
    cur.rem--;
  }
  return mergeG(g);
}
function runRR(procs, tq) {
  const p = [...procs].sort((a,b)=>a.at-b.at).map(x=>({...x,rem:x.bt}));
  let t=0,q=[],g=[],ai=0;
  while (p.some(x=>x.rem>0)) {
    while (ai<p.length && p[ai].at<=t) q.push(p[ai++]);
    if (!q.length) { t=p[ai]?.at||t+1; continue; }
    const x=q.shift(); const run=Math.min(tq,x.rem);
    g.push({pid:x.pid,start:t,end:t+run,color:x.color}); t+=run; x.rem-=run;
    while (ai<p.length && p[ai].at<=t) q.push(p[ai++]);
    if (x.rem>0) q.push(x);
  }
  return mergeG(g);
}
function runPriority(procs) {
  const p = procs.map(x=>({...x})); let t=0,g=[],done=new Set();
  while (done.size < p.length) {
    const av = p.filter(x=>!done.has(x.pid)&&x.at<=t);
    if (!av.length) { t=Math.min(...p.filter(x=>!done.has(x.pid)).map(x=>x.at)); continue; }
    av.sort((a,b)=>a.pr-b.pr||a.at-b.at);
    const x=av[0]; g.push({pid:x.pid,start:t,end:t+x.bt,color:x.color}); t+=x.bt; done.add(x.pid);
  }
  return g;
}
function mergeG(g) {
  if (!g.length) return g;
  const o=[{...g[0]}];
  for (let i=1;i<g.length;i++){
    if (g[i].pid===o[o.length-1].pid && g[i].start===o[o.length-1].end) o[o.length-1].end=g[i].end;
    else o.push({...g[i]});
  }
  return o;
}

/* ── COMPARE MODE ───────────────────────────────────────────────── */
function runCompare(procs) {
  const tq = +document.getElementById('tq-slider').value;
  return {
    FCFS:     runFCFS(procs),
    SJF:      runSJF(procs),
    SRTF:     runSRTF(procs),
    'ROUND ROBIN': runRR(procs, tq),
    PRIORITY: runPriority(procs)
  };
}

/* ── BUILD SNAPSHOTS ─────────────────────────────────────────────── */
function buildSnapshots(procs, gantt) {
  const maxT = gantt[gantt.length-1]?.end || 0;
  const snaps = [];
  for (let t = 0; t <= maxT; t++) {
    const running = gantt.find(g => g.start <= t && t < g.end) || null;
    const ready   = procs.filter(p => {
      const segs = gantt.filter(g=>g.pid===p.pid);
      const ft   = segs.length ? Math.max(...segs.map(g=>g.end)) : Infinity;
      return p.at <= t && ft > t && (!running || running.pid !== p.pid);
    });
    const done    = procs.filter(p => {
      const segs = gantt.filter(g=>g.pid===p.pid);
      return segs.length && Math.max(...segs.map(g=>g.end)) <= t;
    });
    snaps.push({ t, running, ready, done });
  }
  return { gantt, snapshots: snaps, maxT };
}

/* ── GANTT HORIZONTAL ───────────────────────────────────────────── */
let _ganttState  = { lastT: -1 };
let _droppedSegs = new Set();

(function injectGanttStyles() {
  if (document.getElementById('_gantt_h_style')) return;
  const s = document.createElement('style');
  s.id = '_gantt_h_style';
  s.textContent = `
@keyframes hDrop {
  0%   { transform: translateY(-52px) scaleY(0.4); opacity: 0; }
  55%  { transform: translateY(5px)   scaleY(1.07); opacity: 1; }
  75%  { transform: translateY(-3px)  scaleY(0.97); }
  100% { transform: translateY(0)     scaleY(1);    opacity: 1; }
}
.gh-wrap { width: 100%; }
.gh-row  { display: flex; align-items: stretch; height: 40px; margin-bottom: 1px; overflow: visible; }
.gh-block {
  display: flex; align-items: center; justify-content: center;
  height: 40px; border-radius: 6px; flex-shrink: 0;
  font-size: 11px; font-weight: 900; font-family: 'Orbitron', monospace;
  letter-spacing: 1px; color: #000;
  opacity: 0; animation: hDrop 0.38s cubic-bezier(.22,.68,0,1.2) forwards;
  animation-play-state: paused;
  transition: box-shadow 0.4s ease, opacity 0.3s ease;
}
.gh-times { display: flex; margin-top: 6px; }
.gh-tm { font-size: 10px; color: #5a8a96; flex-shrink: 0; }
  `;
  document.head.appendChild(s);
})();

function renderGantt(gantt, currentT) {
  if (!gantt.length) {
    ganttArea.innerHTML = '<span class="placeholder-text">No data to display.</span>';
    _ganttState = { lastT: -1 }; _droppedSegs.clear();
    return;
  }

  const maxT  = gantt[gantt.length - 1].end;
  const avail = ganttArea.offsetWidth || 600;
  const scale = Math.max(18, Math.min(52, Math.floor((avail - 12) / maxT)));

  // Build DOM once
  if (_ganttState.lastT === -1) {
    _droppedSegs.clear();
    ganttArea.style.cssText += ';display:block;align-items:flex-start;padding:10px 6px;';

    const blocks = gantt.map((seg, si) => {
      const w = (seg.end - seg.start) * scale;
      return `<div class="gh-block" id="ghb-${si}"
        style="width:${w}px; background:${seg.color}; animation-play-state:paused;"
      >${seg.pid}</div>`;
    }).join('');

    const times = gantt.map(seg => {
      const w = (seg.end - seg.start) * scale;
      return `<div class="gh-tm" style="min-width:${w}px">${seg.start}</div>`;
    }).join('') + `<div class="gh-tm">${maxT}</div>`;

    ganttArea.innerHTML = `
      <div class="gh-wrap">
        <div class="gh-row" id="gh-row">${blocks}</div>
        <div class="gh-times">${times}</div>
      </div>`;
  }

  // Trigger drop for each newly visible segment
  gantt.forEach((seg, si) => {
    if (_droppedSegs.has(si)) {
      // Update styling only
      const blk = document.getElementById(`ghb-${si}`);
      if (!blk) return;
      const done   = seg.end <= currentT;
      const active = seg.start <= currentT && currentT < seg.end;
      blk.style.opacity   = done ? '0.72' : '1';
      blk.style.boxShadow = active
        ? `0 0 8px 2px ${seg.color}cc, 0 0 24px 4px ${seg.color}66, 0 0 48px 8px ${seg.color}33`
        : `0 0 6px 1px ${seg.color}88, 0 0 14px 2px ${seg.color}44`;
      return;
    }

    if (seg.start < currentT) {
      _droppedSegs.add(si);
      const blk = document.getElementById(`ghb-${si}`);
      if (!blk) return;
      const delay = (_droppedSegs.size - 1) * 0.04;
      blk.style.animationDelay     = delay + 's';
      blk.style.animationPlayState = 'running';
      blk.addEventListener('animationend', () => {
        const isDone = seg.end <= currentT;
        blk.style.opacity   = isDone ? '0.72' : '1';
        blk.style.boxShadow = isDone
          ? `0 0 6px 1px ${seg.color}88, 0 0 14px 2px ${seg.color}44`
          : `0 0 8px 2px ${seg.color}cc, 0 0 24px 4px ${seg.color}66, 0 0 48px 8px ${seg.color}33`;
      }, { once: true });
    }
  });

  _ganttState.lastT = currentT;
}

/* ── RENDER STATES ──────────────────────────────────────────────── */
function renderStates(snap, procs) {
  const gantt = simData ? simData.gantt : [];

  function ranSoFar(p) {
    return gantt.filter(g => g.pid === p.pid && g.end <= snap.t)
                .reduce((s, g) => s + (g.end - g.start), 0)
         + (snap.running?.pid === p.pid
              ? snap.t - (gantt.find(g => g.pid === p.pid && g.start <= snap.t && snap.t < g.end)?.start ?? snap.t)
              : 0);
  }

  function stateLabel(p) {
    if (p.at > snap.t)                          return ['NEW',     '#a78bfa', '🌑'];
    if (snap.running?.pid === p.pid)            return ['RUNNING', '#00ff88', '⚡'];
    if (snap.ready.some(x => x.pid === p.pid)) return ['READY',   '#00d4ff', '⏳'];
    if (snap.done.some(x => x.pid === p.pid))  return ['DONE',    '#6b7280', '✓'];
    return ['WAITING', '#374151', '…'];
  }

  function stateFlow(p) {
    const [cur] = stateLabel(p);
    const steps = [
      { key: 'NEW',     icon: '🌑', label: 'New'     },
      { key: 'READY',   icon: '⏳', label: 'Ready'   },
      { key: 'RUNNING', icon: '⚡', label: 'Running' },
      { key: 'DONE',    icon: '✓',  label: 'Done'    },
    ];
    const order = { NEW:0, READY:1, RUNNING:2, DONE:3, WAITING:1 };
    const curIdx = order[cur] ?? 0;
    return steps.map((st, i) => {
      const active = st.key === cur;
      const passed = i < curIdx;
      const col    = p.color;
      const bg     = active ? col + 'dd' : passed ? col + '22' : 'rgba(255,255,255,0.04)';
      const fc     = active ? '#000'     : passed ? col        : 'rgba(255,255,255,0.2)';
      const bc     = active ? col        : passed ? col + '55' : 'rgba(255,255,255,0.08)';
      const glow   = active ? `0 0 8px ${col}cc, 0 0 18px ${col}66` : 'none';
      const arrow  = i < 3 ? `<span style="color:rgba(255,255,255,0.15);font-size:11px;padding:0 1px">›</span>` : '';
      return `<span style="
        display:inline-flex;align-items:center;gap:3px;
        padding:2px 7px;border-radius:4px;font-size:10px;font-weight:800;
        border:1px solid ${bc};background:${bg};color:${fc};
        box-shadow:${glow};letter-spacing:.4px;white-space:nowrap;
        transition:all 0.3s
      ">${st.icon} ${st.label}</span>${arrow}`;
    }).join('');
  }

  function progressBar(p) {
    const ran  = ranSoFar(p);
    const pct  = Math.min(100, Math.round(ran / p.bt * 100));
    const rem  = Math.max(0, p.bt - ran);
    const isDone    = snap.done.some(x => x.pid === p.pid);
    const isRunning = snap.running?.pid === p.pid;
    const col  = p.color;
    return `
      <div style="display:flex;align-items:center;gap:8px;margin-top:6px">
        <div style="flex:1;height:6px;background:rgba(255,255,255,0.07);border-radius:3px;overflow:hidden;position:relative">
          <div style="
            width:${pct}%;height:100%;background:${col};border-radius:3px;
            box-shadow:0 0 8px ${col}99;transition:width 0.35s ease;
            position:relative;overflow:hidden;
          ">
            ${isRunning ? `<div style="position:absolute;inset:0;background:linear-gradient(90deg,transparent 0%,rgba(255,255,255,0.35) 50%,transparent 100%);animation:shimBar 1.4s linear infinite"></div>` : ''}
          </div>
        </div>
        <div style="display:flex;gap:6px;align-items:center;flex-shrink:0">
          <span style="font-size:10px;color:${col};font-weight:800;font-family:'Orbitron',monospace;min-width:30px;text-align:right">
            ${isDone ? '100%' : pct + '%'}
          </span>
          <span style="font-size:10px;color:rgba(255,255,255,0.3);min-width:36px">
            ${isDone ? 'done' : 'rem: ' + rem}
          </span>
        </div>
      </div>`;
  }

  function waitInfo(p) {
    const isNew  = p.at > snap.t;
    const isDone = snap.done.some(x => x.pid === p.pid);
    const ran    = ranSoFar(p);
    const wt     = Math.max(0, snap.t - p.at - ran);
    if (isNew || isDone) return '';
    return `<span style="font-size:10px;color:rgba(255,255,255,0.3);margin-left:4px">· wait: ${wt}u</span>`;
  }

  // ── Ready Queue section ──
  const queueProcs = snap.ready.slice(); // ordered as returned by scheduler
  const queueHTML = queueProcs.length === 0
    ? `<div style="color:rgba(255,255,255,0.2);font-size:11px;font-style:italic;padding:4px 0">— empty —</div>`
    : queueProcs.map((p, qi) => {
        const rem = Math.max(0, p.bt - ranSoFar(p));
        return `
          <div style="display:flex;align-items:center;gap:6px;
            background:${p.color}0d;border:1px solid ${p.color}33;
            border-radius:6px;padding:5px 10px;
            box-shadow:0 0 8px ${p.color}22, 0 0 20px ${p.color}11">
            <span style="color:rgba(255,255,255,0.25);font-size:10px;min-width:14px">#${qi+1}</span>
            <span style="width:8px;height:8px;border-radius:50%;background:${p.color};
              box-shadow:0 0 6px ${p.color};flex-shrink:0"></span>
            <span style="font-weight:900;font-family:'Orbitron',monospace;font-size:11px;
              color:${p.color};text-shadow:0 0 8px ${p.color}88">${p.pid}</span>
            <span style="font-size:10px;color:rgba(255,255,255,0.3)">rem: ${rem}u</span>
            <span style="font-size:10px;color:rgba(255,255,255,0.2);margin-left:auto">arr: ${p.at}</span>
          </div>`;
      }).join('');

  // ── Process cards ──
  let cardsHTML = '';
  procs.forEach(p => {
    const isNew     = p.at > snap.t;
    const isRunning = snap.running?.pid === p.pid;
    const isDone    = snap.done.some(x => x.pid === p.pid);
    const col       = p.color;
    const glowCard  = isRunning
      ? `0 0 0 1.5px ${col}, 0 0 18px ${col}66, 0 0 36px ${col}22`
      : `0 0 0 1px ${col}33, 0 0 10px ${col}11`;

    cardsHTML += `
      <div style="
        background:${col}0a;border-radius:8px;padding:10px 12px;
        border:1px solid ${col}${isRunning ? 'bb' : '2a'};
        box-shadow:${glowCard};transition:box-shadow 0.3s,border-color 0.3s;
      ">
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px;margin-bottom:5px">
          <div style="display:flex;align-items:center;gap:8px">
            <span style="width:10px;height:10px;border-radius:50%;background:${col};
              display:inline-block;box-shadow:0 0 8px ${col};flex-shrink:0"></span>
            <span style="font-weight:900;font-family:'Orbitron',monospace;font-size:12px;
              color:${col};text-shadow:0 0 10px ${col}99">${p.pid}</span>
            <span style="font-size:10px;color:rgba(255,255,255,0.28)">
              arr:${p.at} · burst:${p.bt}
            </span>
            ${waitInfo(p)}
          </div>
          <div style="display:flex;align-items:center;gap:3px;flex-wrap:wrap">${stateFlow(p)}</div>
        </div>
        ${isNew ? `<div style="font-size:10px;color:rgba(255,255,255,0.2);font-style:italic">Arrives at t=${p.at}</div>`
                : progressBar(p)}
      </div>`;
  });

  statesArea.style.alignItems = 'flex-start';
  statesArea.style.padding    = '10px';
  statesArea.style.overflowY  = 'auto';
  statesArea.style.maxHeight  = '360px';
  statesArea.style.display    = 'block';
  statesArea.innerHTML = `
    <style>
      @keyframes shimBar { 0%{transform:translateX(-100%)} 100%{transform:translateX(300%)} }
    </style>
    <div style="display:flex;flex-direction:column;gap:14px;width:100%">

      <!-- Ready Queue -->
      <div>
        <div style="font-size:10px;font-weight:800;color:#00d4ff;letter-spacing:2px;
          text-transform:uppercase;margin-bottom:6px;display:flex;align-items:center;gap:6px">
          <span style="display:inline-block;width:6px;height:6px;border-radius:50%;
            background:#00d4ff;box-shadow:0 0 6px #00d4ff"></span>
          Ready Queue
          <span style="color:rgba(255,255,255,0.2);font-size:10px;font-weight:400">
            (${queueProcs.length} waiting)
          </span>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:6px">${queueHTML}</div>
      </div>

      <!-- Divider -->
      <div style="height:1px;background:linear-gradient(90deg,rgba(0,255,255,0.2),transparent)"></div>

      <!-- Process cards -->
      <div style="display:flex;flex-direction:column;gap:8px">${cardsHTML}</div>
    </div>`;
}

/* ── RENDER METRICS ─────────────────────────────────────────────── */
function renderMetrics(procs, gantt) {
  const m = procs.map(p => {
    const segs = gantt.filter(g=>g.pid===p.pid);
    if (!segs.length) return null;
    const ft  = Math.max(...segs.map(g=>g.end));
    const tat = ft - p.at;
    const wt  = tat - p.bt;
    return { pid:p.pid, at:p.at, bt:p.bt, ft, tat, wt, color:p.color };
  }).filter(Boolean);

  const avgTAT = (m.reduce((s,x)=>s+x.tat,0)/m.length).toFixed(2);
  const avgWT  = (m.reduce((s,x)=>s+x.wt, 0)/m.length).toFixed(2);

  metricsArea.innerHTML = `
    <div class="metrics-top">
      <div class="metric-card">
        <div class="m-label">Avg Turnaround</div>
        <div class="m-val">${avgTAT}</div>
        <div class="m-sub">time units</div>
      </div>
      <div class="metric-card">
        <div class="m-label">Avg Waiting</div>
        <div class="m-val">${avgWT}</div>
        <div class="m-sub">time units</div>
      </div>
      <div class="metric-card">
        <div class="m-label">Processes</div>
        <div class="m-val">${m.length}</div>
        <div class="m-sub">total</div>
      </div>
    </div>
    <table class="metrics-table">
      <thead>
        <tr><th>PID</th><th>Arrival</th><th>Burst</th><th>Finish</th><th>TAT</th><th>Waiting</th></tr>
      </thead>
      <tbody>
        ${m.map(x=>`<tr>
          <td style="color:${x.color};text-shadow:0 0 6px ${x.color}">${x.pid}</td>
          <td>${x.at}</td><td>${x.bt}</td><td>${x.ft}</td>
          <td style="color:#00ffff;font-weight:bold">${x.tat}</td>
          <td style="color:#00ff88;font-weight:bold">${x.wt}</td>
        </tr>`).join('')}
      </tbody>
    </table>`;
}

/* ── COMPARE RENDER ──────────────────────────────────────────────── */
function renderCompare(procs) {
  const results = runCompare(procs);
  const algos   = Object.keys(results);

  const rows = procs.map(p => {
    return algos.map(a => {
      const g    = results[a];
      const segs = g.filter(s=>s.pid===p.pid);
      if (!segs.length) return {tat:'-',wt:'-'};
      const ft   = Math.max(...segs.map(s=>s.end));
      const tat  = ft - p.at;
      const wt   = tat - p.bt;
      return {tat,wt};
    });
  });

  const avgWT = algos.map((_,ai) => {
    const vals = procs.map((_,pi)=>rows[pi][ai].wt).filter(v=>v!=='-');
    return (vals.reduce((s,v)=>s+v,0)/vals.length).toFixed(1);
  });
  const avgTAT = algos.map((_,ai) => {
    const vals = procs.map((_,pi)=>rows[pi][ai].tat).filter(v=>v!=='-');
    return (vals.reduce((s,v)=>s+v,0)/vals.length).toFixed(1);
  });

  ganttArea.style.alignItems='flex-start';ganttArea.style.justifyContent='flex-start';
  ganttArea.innerHTML=`
    <div style="overflow-x:auto;width:100%">
      <table style="width:100%;border-collapse:collapse;font-size:12px">
        <thead>
          <tr>
            <th style="padding:8px;color:#60a5fa;border-bottom:1px solid rgba(30,58,138,0.5)">PID</th>
            ${algos.map(a=>`<th colspan="2" style="padding:8px;color:#00ffff;border-bottom:1px solid rgba(0,255,255,0.3);border-left:1px solid rgba(0,255,255,0.1)">${a}</th>`).join('')}
          </tr>
          <tr>
            <th style="padding:4px;color:#5a8a96;font-size:10px">—</th>
            ${algos.map(()=>`<th style="padding:4px;color:#5a8a96;font-size:10px;border-left:1px solid rgba(0,255,255,0.1)">TAT</th><th style="padding:4px;color:#5a8a96;font-size:10px">WT</th>`).join('')}
          </tr>
        </thead>
        <tbody>
          ${procs.map((p,pi)=>`<tr>
            <td style="padding:7px 8px;color:${p.color};font-weight:bold;text-shadow:0 0 6px ${p.color}">${p.pid}</td>
            ${algos.map((_,ai)=>`<td style="padding:7px 8px;text-align:center;color:#00ffff;border-left:1px solid rgba(0,255,255,0.08)">${rows[pi][ai].tat}</td><td style="padding:7px 8px;text-align:center;color:#00ff88">${rows[pi][ai].wt}</td>`).join('')}
          </tr>`).join('')}
          <tr style="border-top:1px solid rgba(0,255,255,0.2)">
            <td style="padding:7px 8px;color:#60a5fa;font-size:11px">AVG</td>
            ${algos.map((_,ai)=>`<td style="padding:7px 8px;text-align:center;color:#00ffff;font-weight:bold;border-left:1px solid rgba(0,255,255,0.08)">${avgTAT[ai]}</td><td style="padding:7px 8px;text-align:center;color:#00ff88;font-weight:bold">${avgWT[ai]}</td>`).join('')}
          </tr>
        </tbody>
      </table>
    </div>`;
  statesArea.innerHTML='<span class="placeholder-text">Compare mode: see full results above.</span>';
  metricsArea.innerHTML='<div style="padding:8px;color:#5a8a96;font-size:12px;font-style:italic">Metrics embedded in comparison table.</div>';
}

/* ── STEP RENDER ─────────────────────────────────────────────────── */
function renderStep(step) {
  if (!simData) return;
  const s = simData.snapshots[Math.min(step, simData.snapshots.length-1)];
  timeSlider.max   = simData.maxT;
  timeSlider.value = s.t;
  timeDisplay.textContent = s.t;
  renderGantt(simData.gantt, s.t);
  renderStates(s, getProcesses());
}

/* ── CLEAR ───────────────────────────────────────────────────────── */
function clearSim() {
  clearInterval(intervalId);
  simData = null; currentStep = -1;
  _ganttState = { lastT: -1 };
  _droppedSegs.clear();
  ganttArea.style.cssText = 'display:flex;align-items:center;justify-content:center;min-height:120px;';
  ganttArea.innerHTML = '<span class="placeholder-text">Click Run to start visualization...</span>';
  statesArea.innerHTML  = '<span class="placeholder-text">State info will appear here...</span>';
  metricsArea.innerHTML = '<div class="visual-area" style="min-height:80px"><span class="placeholder-text">Metrics will appear after simulation...</span></div>';
  timeSlider.value=0; timeDisplay.textContent='0';
}

/* ── BUILD SIM ───────────────────────────────────────────────────── */
function buildSim() {
  const procs = getProcesses();
  const tq    = +document.getElementById('tq-slider').value;
  let gantt;
  switch (currentAlgo) {
    case 'FCFS':        gantt = runFCFS(procs); break;
    case 'SJF':         gantt = runSJF(procs);  break;
    case 'SRTF':        gantt = runSRTF(procs); break;
    case 'ROUND ROBIN': gantt = runRR(procs,tq); break;
    case 'PRIORITY':    gantt = runPriority(procs); break;
    case 'MLFQ':        gantt = runRR(procs, Math.max(1,Math.floor(tq/2))); break;
    default:            gantt = runFCFS(procs);
  }
  simData = buildSnapshots(procs, gantt);
  currentStep = -1;
  _ganttState = { lastT: -1 };
  _droppedSegs.clear();
  return procs;
}

/* ── PLAYBACK BUTTONS ────────────────────────────────────────────── */
document.getElementById('btnRun').addEventListener('click', () => {
  clearInterval(intervalId);
  if (currentAlgo === 'COMPARE') { renderCompare(getProcesses()); return; }
  const procs = buildSim();
  const speed = +document.getElementById('speed-slider').value || 5;
  const delay = Math.max(60, 600 / speed);
  intervalId = setInterval(() => {
    currentStep++;
    if (currentStep >= simData.snapshots.length) {
      clearInterval(intervalId);
      renderMetrics(procs, simData.gantt);
      return;
    }
    renderStep(currentStep);
  }, delay);
});

document.getElementById('btnStep').addEventListener('click', () => {
  clearInterval(intervalId);
  if (currentAlgo === 'COMPARE') { renderCompare(getProcesses()); return; }
  if (!simData) buildSim();
  if (currentStep < simData.snapshots.length - 1) {
    currentStep++;
    renderStep(currentStep);
    if (currentStep === simData.snapshots.length - 1) renderMetrics(getProcesses(), simData.gantt);
  }
});

document.getElementById('btnReset').addEventListener('click', clearSim);

/* ── THEORY MODAL ────────────────────────────────────────────────── */
document.getElementById('howToUseBtn').addEventListener('click', () => {
  document.getElementById('theoryTitle').textContent  = currentAlgo;
  document.getElementById('theoryContent').textContent = THEORIES[currentAlgo] || '';
  document.getElementById('theoryModal').classList.add('show');
});
document.querySelector('.close-theory').addEventListener('click', () => {
  document.getElementById('theoryModal').classList.remove('show');
});
document.getElementById('theoryModal').addEventListener('click', e => {
  if (e.target === document.getElementById('theoryModal'))
    document.getElementById('theoryModal').classList.remove('show');
});

})();