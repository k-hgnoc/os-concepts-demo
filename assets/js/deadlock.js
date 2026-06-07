// ══════════════════════════════════════════════════════
//  THEORY DATA
// ══════════════════════════════════════════════════════
const THEORIES = {
  CONDITION:{
    title:"Deadlock Conditions",
    desc:`Deadlock xảy ra khi và chỉ khi tồn tại đồng thời 4 điều kiện (Coffman, 1971):

1. Mutual Exclusion — tài nguyên chỉ 1 process dùng tại 1 thời điểm
2. Hold & Wait — process giữ tài nguyên trong khi chờ thêm
3. No Preemption — tài nguyên không bị lấy lại, chỉ tự giải phóng
4. Circular Wait — vòng chờ P0→P1→...→Pn→P0

Phá vỡ bất kỳ 1 điều kiện → không có deadlock.`,
    pseudo:`// Kiểm tra 4 điều kiện Coffman
if mutual_exclusion AND hold_and_wait
   AND no_preemption AND circular_wait:
    → DEADLOCK có thể xảy ra
else:
    → An toàn nếu ít nhất 1 điều kiện bị phá`,
    pros:["Dễ hiểu về lý thuyết","Giúp xác định chiến lược phòng ngừa","Là nền tảng cho mọi kỹ thuật deadlock"],
    cons:["Không đủ dự đoán deadlock cụ thể","Cần cả 4 điều kiện mới là deadlock","Khó kiểm tra runtime trong hệ thực"],
    note:"Coffman (1971): đây là điều kiện cần nhưng không đủ — cả 4 cùng tồn tại chưa chắc đã xảy ra deadlock."
  },
  RESOURCE_GRAPH:{
    title:"Resource-Allocation Graph",
    desc:`Đồ thị có hướng mô tả quan hệ process–resource:
• Request Edge (P → R): process P đang chờ resource R
• Assignment Edge (R → P): resource R đang được giữ bởi P

Quy tắc phát hiện:
• Không có cycle → KHÔNG deadlock
• Có cycle + mỗi resource chỉ 1 instance → DEADLOCK
• Có cycle + resource nhiều instance → CÓ THỂ deadlock (cần kiểm thêm)`,
    pseudo:`Build RAG:
  for each process P:
    for each resource R held by P: add R→P
    for each resource R waited by P: add P→R

Check cycle (DFS/Kahn):
  if cycle found:
    if all resource instances = 1: DEADLOCK
    else: possible deadlock, check further`,
    pros:["Trực quan, dễ thấy chu trình","Phát hiện nhanh khi single-instance","Dùng trong nhiều OS thực tế"],
    cons:["Phức tạp khi multi-instance resource","DFS tốn O(V+E)","Cần cập nhật liên tục khi state thay đổi"],
    note:"Knot trong RAG (không có đường ra khỏi chu trình) là dấu hiệu chắc chắn của deadlock dù multi-instance."
  },
  PREVENTION:{
    title:"Deadlock Prevention",
    desc:`Loại bỏ ít nhất 1 trong 4 điều kiện Coffman trước khi deadlock xảy ra:

1. Phá Mutual Exclusion: dùng spooling, virtualization (chỉ áp dụng được với sharable resources)
2. Phá Hold & Wait: yêu cầu tất cả resource trước khi bắt đầu, hoặc giải phóng hết trước khi xin thêm
3. Phá No Preemption: cho phép OS lấy lại resource khi cần (preemptible resources)
4. Phá Circular Wait: đánh số thứ tự resource, chỉ request theo thứ tự tăng dần`,
    pseudo:`// Phá Circular Wait — Resource Ordering
assign global order: R1 < R2 < R3 < ...

rule: process chỉ được request Ri
      nếu không đang giữ Rj với j ≥ i

→ Không thể có vòng chờ tăng dần + giảm dần
  đồng thời → Circular wait bị loại bỏ`,
    pros:["Đảm bảo tuyệt đối không xảy ra deadlock","Không cần runtime overhead","Resource ordering đơn giản để hiện thực"],
    cons:["Giảm hiệu năng, lãng phí tài nguyên","Resource ordering cứng nhắc","Hold&Wait prevention gây starvation"],
    note:"Prevention thường quá conservative — hiệu năng thấp vì giữ resource không cần thiết."
  },
  AVOIDANCE:{
    title:"Deadlock Avoidance — Banker's Algorithm",
    desc:`Banker's Algorithm (Dijkstra, 1965): kiểm tra từng request trước khi cấp phát. Chỉ grant nếu hệ thống vẫn ở safe state sau khi cấp.

Safe State: tồn tại ít nhất 1 safe sequence P1, P2,...,Pn sao cho với mọi Pi, tài nguyên Pi cần thêm có thể được đáp ứng bằng available + tài nguyên của các Pj (j < i) trả lại.

Các ma trận cần thiết:
• Max[n×m]: max demand của mỗi process
• Allocation[n×m]: đang giữ bao nhiêu
• Need[n×m] = Max − Allocation
• Available[m]: số available hiện tại`,
    pseudo:`Safety Algorithm:
  Work = Available
  Finish[i] = false cho mọi i

  loop:
    find i: Finish[i]=false AND Need[i] ≤ Work
    if found:
      Work = Work + Allocation[i]
      Finish[i] = true
    else: break

  if all Finish[i]=true → SAFE
  else → UNSAFE

Resource-Request Algorithm:
  if Request[i] ≤ Need[i]:
    if Request[i] ≤ Available:
      simulate allocation
      if safe: grant; else: rollback`,
    pros:["Không lãng phí tài nguyên như prevention","Cho phép tối đa hóa resource utilization","Đảm bảo safe state mọi lúc"],
    cons:["Cần biết trước max demand — không thực tế","Overhead O(n²m) mỗi lần request","Không áp dụng được cho dynamic process"],
    note:"Được dùng trong IBM OS/360. Tên 'Banker' vì tương tự ngân hàng không cho vay quá tổng tài sản."
  },
  DETECTION:{
    title:"Deadlock Detection",
    desc:`Cho phép deadlock xảy ra, sau đó phát hiện và khắc phục. Hiệu năng cao hơn prevention/avoidance nhưng cần recovery.

Single-instance: dùng Wait-For Graph (WFG) — rút gọn từ RAG, chỉ giữ process nodes. Deadlock ⟺ cycle trong WFG.

Multi-instance: dùng Detection Algorithm tương tự Safety Algorithm của Banker nhưng dùng Request thay Need, và Allocation thực tế.`,
    pseudo:`Detection Algorithm (multi-instance):
  Work = Available
  Finish[i] = (Allocation[i] == 0)

  loop:
    find i: Finish[i]=false AND Request[i] ≤ Work
    if found:
      Work = Work + Allocation[i]
      Finish[i] = true
    else: break

  Deadlocked = {i | Finish[i] = false}`,
    pros:["Hiệu năng cao hơn prevention/avoidance","Resource utilization tối đa","Linh hoạt với dynamic workloads"],
    cons:["Cần recovery sau khi phát hiện","Overhead khi chạy algorithm định kỳ","Có thể rollback nhiều công việc đã làm"],
    note:"Tần suất chạy detection phụ thuộc trade-off: chạy quá thường → overhead; chạy ít → deadlock tồn tại lâu."
  },
  RECOVERY:{
    title:"Deadlock Recovery",
    desc:`Sau khi phát hiện deadlock, hệ thống cần khắc phục bằng một trong hai chiến lược:

1. Process Termination:
   • Abort all deadlocked processes — đơn giản nhưng lãng phí
   • Abort one at a time — tốn kém (re-run detection), nhưng tiết kiệm hơn

2. Resource Preemption:
   • Chọn victim (process ít tốn kém nhất để rollback)
   • Rollback process đó về safe state
   • Chú ý: starvation nếu cùng 1 process luôn bị chọn làm victim`,
    pseudo:`Victim Selection Criteria:
  cost(P) = f(priority, runtime,
              resources_held, resources_needed,
              rollback_cost, starvation_risk)
  victim = argmin cost(P) over deadlocked set

Rollback Options:
  1. Total rollback: terminate & restart P
  2. Partial rollback: rollback to checkpoint
     before resource acquisition`,
    pros:["Cho phép hệ thống tiếp tục hoạt động","Linh hoạt trong chọn victim","Kết hợp được với detection tốt"],
    cons:["Có thể mất dữ liệu (partial work)","Starvation nếu không có starvation prevention","Khó xác định 'safe state' để rollback về"],
    note:"Linux/Unix dùng OOM Killer — một dạng recovery khi memory deadlock/exhaustion, chọn process 'đáng hy sinh' nhất."
  }
};

// ══════════════════════════════════════════════════════
//  PAGE CONTENT DEFINITIONS
// ══════════════════════════════════════════════════════
const PAGES = {

  CONDITION:{
    left:`
      <div class="panel">
        <div class="panel-header">4 Coffman Conditions</div>
        <div class="panel-content">
          <div class="cond-grid" id="condGrid">
            <div class="cond-card active-cond" data-cond="me">
              <div class="cond-title">1. Mutual Exclusion</div>
              <div class="cond-desc">Tài nguyên chỉ được dùng bởi 1 process tại 1 thời điểm. Không thể chia sẻ đồng thời.</div>
              <span class="cond-toggle toggle-on" id="me-toggle">✓ PRESENT</span>
            </div>
            <div class="cond-card" data-cond="hw">
              <div class="cond-title">2. Hold &amp; Wait</div>
              <div class="cond-desc">Process đang giữ ít nhất 1 tài nguyên và đang chờ thêm tài nguyên đang bị giữ bởi process khác.</div>
              <span class="cond-toggle toggle-on" id="hw-toggle">✓ PRESENT</span>
            </div>
            <div class="cond-card" data-cond="np">
              <div class="cond-title">3. No Preemption</div>
              <div class="cond-desc">Tài nguyên không thể bị lấy lại — chỉ được giải phóng tự nguyện bởi process đang giữ.</div>
              <span class="cond-toggle toggle-on" id="np-toggle">✓ PRESENT</span>
            </div>
            <div class="cond-card" data-cond="cw">
              <div class="cond-title">4. Circular Wait</div>
              <div class="cond-desc">Tồn tại chuỗi P0→P1→...→Pn→P0 với mỗi Pi đang chờ tài nguyên mà P(i+1) giữ.</div>
              <span class="cond-toggle toggle-on" id="cw-toggle">✓ PRESENT</span>
            </div>
          </div>
          <button class="btn-play-action btn-purple" id="condCheckBtn" style="margin-top:12px">▶ CHECK DEADLOCK RISK</button>
        </div>
      </div>
      <div class="panel">
        <div class="panel-header">Status</div>
        <div class="panel-content">
          <div id="condResult" class="status-box status-safe">Click CHECK để đánh giá<span class="status-val" id="condResultVal">—</span></div>
        </div>
      </div>`,
    right:`
      <div class="panel">
        <div class="panel-header">Visualization — Coffman Conditions</div>
        <div class="panel-content" style="padding:14px">
          <div id="condViz" style="min-height:200px"></div>
        </div>
      </div>
      <div class="panel">
        <div class="panel-header">Explanation</div>
        <div class="panel-content">
          <div id="condExplain" class="step-list">
            <div class="step-item"><span class="step-num">ℹ</span><span>Click vào từng điều kiện để xem chi tiết. Toggle ON/OFF để thấy tác động.</span></div>
          </div>
        </div>
      </div>`
  },

  RESOURCE_GRAPH:{
    left:`
      <div class="panel">
        <div class="panel-header">Configuration</div>
        <div class="panel-content">
          <div class="setup-row">
            <div style="flex:1"><label class="neon-label">Processes:</label>
              <input type="number" class="num-input" id="rg-procs" value="3" min="2" max="5"></div>
            <div style="flex:1"><label class="neon-label">Resources:</label>
              <input type="number" class="num-input" id="rg-res" value="3" min="1" max="4"></div>
          </div>
          <button class="btn-action btn-action-solid" style="width:100%;margin-bottom:10px" id="rg-genBtn">⟳ GENERATE GRAPH</button>
          <label class="neon-label" style="margin-top:8px">Presets:</label>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button class="btn-action" id="rg-preset-dead">Deadlock Example</button>
            <button class="btn-action" id="rg-preset-safe">Safe Example</button>
          </div>
        </div>
      </div>
      <div class="panel">
        <div class="panel-header">Detect Cycle</div>
        <div class="panel-content">
          <button class="btn-play-action btn-purple" id="rg-detectBtn">▶ DETECT CYCLE</button>
          <div id="rg-result" class="status-box status-safe" style="margin-top:12px">Nhấn DETECT để kiểm tra<span class="status-val">—</span></div>
        </div>
      </div>`,
    right:`
      <div class="panel">
        <div class="panel-header">Resource-Allocation Graph</div>
        <div class="panel-content" style="padding:12px">
          <div class="graph-svg-wrap" id="ragWrap" style="min-height:300px">
            <div class="placeholder-text" style="display:flex;align-items:center;justify-content:center;height:280px">Generate graph to visualize...</div>
          </div>
        </div>
      </div>
      <div class="panel">
        <div class="panel-header">Analysis Log</div>
        <div class="panel-content">
          <div class="step-list" id="rg-log">
            <div class="step-item"><span class="step-num">ℹ</span><span>Chọn preset hoặc generate để bắt đầu phân tích...</span></div>
          </div>
        </div>
      </div>`
  },

  PREVENTION:{
    left:`
      <div class="panel">
        <div class="panel-header">Prevention Strategy</div>
        <div class="panel-content">
          <label class="neon-label">Chọn chiến lược:</label>
          <div style="display:flex;flex-direction:column;gap:6px;margin-bottom:14px">
            <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-size:12px;color:#94a3b8">
              <input type="radio" name="prev-strat" value="ordering" checked style="accent-color:#a855f7"> Resource Ordering
            </label>
            <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-size:12px;color:#94a3b8">
              <input type="radio" name="prev-strat" value="holdwait" style="accent-color:#a855f7"> Eliminate Hold &amp; Wait
            </label>
            <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-size:12px;color:#94a3b8">
              <input type="radio" name="prev-strat" value="preempt" style="accent-color:#a855f7"> Allow Preemption
            </label>
            <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-size:12px;color:#94a3b8">
              <input type="radio" name="prev-strat" value="mutex" style="accent-color:#a855f7"> Eliminate Mutual Exclusion
            </label>
          </div>
          <button class="btn-play-action btn-purple" id="prev-simBtn">▶ SIMULATE</button>
        </div>
      </div>
      <div class="panel">
        <div class="panel-header">Trade-offs</div>
        <div class="panel-content">
          <div id="prev-tradeoffs">
            <div class="info-row"><span class="info-k">Resource Utilization</span><span class="info-v" id="tv-util">—</span></div>
            <div class="info-row"><span class="info-k">Throughput</span><span class="info-v" id="tv-tput">—</span></div>
            <div class="info-row"><span class="info-k">Starvation Risk</span><span class="info-v" id="tv-starv">—</span></div>
            <div class="info-row"><span class="info-k">Complexity</span><span class="info-v" id="tv-cmplx">—</span></div>
          </div>
        </div>
      </div>`,
    right:`
      <div class="panel">
        <div class="panel-header">Prevention Techniques Detail</div>
        <div class="panel-content" id="prev-detail">
          <div class="prev-item">
            <div class="prev-head"><span class="prev-title">1. Mutual Exclusion</span><span class="badge badge-amber">HARD TO BREAK</span></div>
            <div class="prev-body">Không thể phá đối với non-sharable resources (printer, tape drive). Chỉ áp dụng cho sharable resources (read-only files). Dùng spooling để serialize access qua daemon process.</div>
          </div>
          <div class="prev-item">
            <div class="prev-head"><span class="prev-title">2. Hold &amp; Wait</span><span class="badge badge-cyan">FEASIBLE</span></div>
            <div class="prev-body">Giải pháp A: Pre-allocate tất cả resources trước khi chạy → lãng phí, starvation.<br>Giải pháp B: Release tất cả trước khi request thêm → không thể dùng resource liên tục.<br>Cả hai giảm throughput đáng kể.</div>
          </div>
          <div class="prev-item">
            <div class="prev-head"><span class="prev-title">3. No Preemption</span><span class="badge badge-cyan">FEASIBLE</span></div>
            <div class="prev-body">Khi process P request resource không available: (1) release tất cả resource P đang giữ, (2) thêm vào list chờ, (3) restart khi tất cả có thể được cấp cùng lúc. Tốt với CPU registers, memory — không tốt với printers, mutex locks.</div>
          </div>
          <div class="prev-item">
            <div class="prev-head"><span class="prev-title">4. Resource Ordering ★</span><span class="badge badge-green">RECOMMENDED</span></div>
            <div class="prev-body">Đánh số thứ tự toàn cục cho mọi resource type. Process chỉ được request resource có số thứ tự cao hơn số đang giữ. Phá circular wait hoàn toàn, overhead thấp nhất trong 4 cách.</div>
          </div>
        </div>
      </div>
      <div class="panel">
        <div class="panel-header">Simulation Result</div>
        <div class="panel-content">
          <div class="step-list" id="prev-log">
            <div class="step-item"><span class="step-num">ℹ</span><span>Chọn chiến lược và nhấn SIMULATE...</span></div>
          </div>
        </div>
      </div>`
  },

  AVOIDANCE:{
    left:`
      <div class="panel">
        <div class="panel-header">Configuration</div>
        <div class="panel-content">
          <div class="setup-row">
            <div style="flex:1"><label class="neon-label">Processes:</label>
              <input type="number" class="num-input" id="num-procs" value="5" min="2" max="8"></div>
            <div style="flex:1"><label class="neon-label">Resources:</label>
              <input type="number" class="num-input" id="num-res" value="3" min="1" max="5"></div>
          </div>
          <button class="btn-action btn-action-solid" style="width:100%;margin-bottom:10px" id="bk-genBtn">⟳ GENERATE MATRICES</button>
          <div style="display:flex;gap:6px">
            <button class="btn-action" id="bk-preset1">Classic Example</button>
            <button class="btn-action" id="bk-preset2">Unsafe Example</button>
          </div>
        </div>
      </div>
      <div class="panel">
        <div class="panel-header">Available Resources</div>
        <div class="panel-content">
          <label class="neon-label">Available Vector:</label>
          <input type="text" class="text-input" id="availInput" value="3, 3, 2" placeholder="e.g. 3, 3, 2">
          <button class="btn-play-action btn-purple" id="bk-checkBtn">▶ CHECK SAFETY</button>
          <button class="btn-play-action btn-cyan" id="bk-reqBtn" style="margin-top:8px;background:#06b6d4;color:#000">▶ TEST REQUEST</button>
        </div>
      </div>
      <div class="panel">
        <div class="panel-header">Resource Request</div>
        <div class="panel-content">
          <div class="setup-row" style="margin-bottom:8px">
            <div style="flex:1"><label class="neon-label">Process:</label>
              <input type="number" class="num-input" id="req-proc" value="0" min="0"></div>
          </div>
          <label class="neon-label">Request Vector:</label>
          <input type="text" class="text-input" id="req-vec" value="1, 0, 2" placeholder="e.g. 1, 0, 2">
        </div>
      </div>`,
    right:`
      <div class="panel">
        <div class="panel-header">Banker's Matrices</div>
        <div class="panel-content" style="overflow-x:auto" id="bk-matrices">
          <div class="placeholder-text" style="height:200px;display:flex;align-items:center;justify-content:center">Generate hoặc chọn preset để xem ma trận...</div>
        </div>
      </div>
      <div class="panel">
        <div class="panel-header">Safety Analysis</div>
        <div class="panel-content">
          <div id="bk-result" class="status-box status-safe" style="margin-bottom:12px">Nhấn CHECK SAFETY để phân tích<span class="status-val" id="bk-resultVal">—</span></div>
          <div class="seq-wrap" id="bk-seq"></div>
        </div>
      </div>
      <div class="panel">
        <div class="panel-header">Step-by-Step Trace</div>
        <div class="panel-content">
          <div class="step-list" id="bk-trace" style="max-height:200px;overflow-y:auto">
            <div class="step-item"><span class="step-num">ℹ</span><span>Chạy CHECK SAFETY để xem trace từng bước...</span></div>
          </div>
        </div>
      </div>`
  },

  DETECTION:{
    left:`
      <div class="panel">
        <div class="panel-header">Configuration</div>
        <div class="panel-content">
          <div class="setup-row">
            <div style="flex:1"><label class="neon-label">Processes:</label>
              <input type="number" class="num-input" id="det-procs" value="5" min="2" max="8"></div>
            <div style="flex:1"><label class="neon-label">Resources:</label>
              <input type="number" class="num-input" id="det-res" value="3" min="1" max="5"></div>
          </div>
          <button class="btn-action btn-action-solid" style="width:100%;margin-bottom:10px" id="det-genBtn">⟳ GENERATE STATE</button>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button class="btn-action" id="det-preset-dead">Deadlock State</button>
            <button class="btn-action" id="det-preset-safe">No Deadlock</button>
          </div>
        </div>
      </div>
      <div class="panel">
        <div class="panel-header">Available</div>
        <div class="panel-content">
          <label class="neon-label">Available Vector:</label>
          <input type="text" class="text-input" id="det-avail" value="0, 0, 0" placeholder="e.g. 0, 0, 0">
          <button class="btn-play-action btn-purple" id="det-runBtn">▶ RUN DETECTION</button>
        </div>
      </div>
      <div class="panel">
        <div class="panel-header">Result</div>
        <div class="panel-content">
          <div id="det-result" class="status-box status-safe">Chưa phân tích<span class="status-val" id="det-resultVal">—</span></div>
        </div>
      </div>`,
    right:`
      <div class="panel">
        <div class="panel-header">System State Matrices</div>
        <div class="panel-content" style="overflow-x:auto" id="det-matrices">
          <div class="placeholder-text" style="height:180px;display:flex;align-items:center;justify-content:center">Generate hoặc chọn preset...</div>
        </div>
      </div>
      <div class="panel">
        <div class="panel-header">Detection Trace &amp; Deadlocked Processes</div>
        <div class="panel-content">
          <div class="step-list" id="det-trace" style="max-height:220px;overflow-y:auto">
            <div class="step-item"><span class="step-num">ℹ</span><span>Chạy RUN DETECTION để xem phân tích...</span></div>
          </div>
        </div>
      </div>`
  },

  RECOVERY:{
    left:`
      <div class="panel">
        <div class="panel-header">Recovery Strategy</div>
        <div class="panel-content">
          <label class="neon-label">Phương pháp:</label>
          <div style="display:flex;flex-direction:column;gap:6px;margin-bottom:14px">
            <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-size:12px;color:#94a3b8">
              <input type="radio" name="rec-method" value="abort-all" style="accent-color:#a855f7"> Terminate All Deadlocked
            </label>
            <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-size:12px;color:#94a3b8">
              <input type="radio" name="rec-method" value="abort-one" checked style="accent-color:#a855f7"> Terminate One-by-One
            </label>
            <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-size:12px;color:#94a3b8">
              <input type="radio" name="rec-method" value="preempt" style="accent-color:#a855f7"> Resource Preemption
            </label>
          </div>
          <label class="neon-label">Victim Selection Criteria:</label>
          <div style="display:flex;flex-direction:column;gap:5px;margin-bottom:14px">
            <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-size:12px;color:#94a3b8">
              <input type="checkbox" id="crit-priority" style="accent-color:#a855f7" checked> Lowest Priority
            </label>
            <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-size:12px;color:#94a3b8">
              <input type="checkbox" id="crit-runtime" style="accent-color:#a855f7"> Minimum Runtime
            </label>
            <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-size:12px;color:#94a3b8">
              <input type="checkbox" id="crit-res" style="accent-color:#a855f7" checked> Most Resources Held
            </label>
          </div>
          <button class="btn-play-action btn-red" id="rec-runBtn">▶ RECOVER</button>
        </div>
      </div>
      <div class="panel">
        <div class="panel-header">Metrics</div>
        <div class="panel-content">
          <div class="info-row"><span class="info-k">Processes Affected</span><span class="info-v" id="rec-affected">—</span></div>
          <div class="info-row"><span class="info-k">Resources Freed</span><span class="info-v" id="rec-freed">—</span></div>
          <div class="info-row"><span class="info-k">Estimated Cost</span><span class="info-v" id="rec-cost">—</span></div>
          <div class="info-row"><span class="info-k">Starvation Risk</span><span class="info-v" id="rec-starv">—</span></div>
        </div>
      </div>`,
    right:`
      <div class="panel">
        <div class="panel-header">Recovery Strategies — Detail</div>
        <div class="panel-content">
          <div class="recovery-card">
            <div class="rc-num">1</div>
            <div class="rc-body">
              <div class="rc-title">Abort All Deadlocked Processes</div>
              <div class="rc-desc">Hủy toàn bộ processes trong vòng deadlock. Đơn giản, nhanh. Tuy nhiên lãng phí toàn bộ công việc đã thực hiện. Thích hợp khi không thể xác định victim an toàn.</div>
            </div>
          </div>
          <div class="recovery-card">
            <div class="rc-num">2</div>
            <div class="rc-body">
              <div class="rc-title">Abort One Process at a Time</div>
              <div class="rc-desc">Hủy từng process, re-run detection sau mỗi lần. Tốn kém (O(n) lần detect) nhưng giảm thiểu công việc mất. Cần chính sách chọn victim rõ ràng để tránh starvation.</div>
            </div>
          </div>
          <div class="recovery-card">
            <div class="rc-num">3</div>
            <div class="rc-body">
              <div class="rc-title">Resource Preemption</div>
              <div class="rc-desc">Lấy resource từ victim và cấp cho process khác. Victim được rollback về checkpoint trước đó. Cần cơ chế checkpoint/rollback. Nguy cơ starvation nếu cùng process luôn bị chọn — giải quyết bằng aging.</div>
            </div>
          </div>
          <div class="recovery-card">
            <div class="rc-num">★</div>
            <div class="rc-body">
              <div class="rc-title">Real-world: Linux OOM Killer</div>
              <div class="rc-desc">Khi memory exhaustion, OOM Killer chọn process có oom_score cao nhất (nhiều memory, ít quan trọng) để kill. Tránh kill system processes qua oom_score_adj = -1000.</div>
            </div>
          </div>
        </div>
      </div>
      <div class="panel">
        <div class="panel-header">Recovery Simulation Log</div>
        <div class="panel-content">
          <div class="step-list" id="rec-log" style="max-height:200px;overflow-y:auto">
            <div class="step-item"><span class="step-num">ℹ</span><span>Chọn chiến lược và nhấn RECOVER...</span></div>
          </div>
        </div>
      </div>`
  }

};

// ══════════════════════════════════════════════════════
//  BANKER'S ALGORITHM
// ══════════════════════════════════════════════════════
let bkState = null;
let detState = null;

const BK_PRESET1 = {
  n:5, m:3,
  alloc:[[0,1,0],[2,0,0],[3,0,2],[2,1,1],[0,0,2]],
  max:[[7,5,3],[3,2,2],[9,0,2],[2,2,2],[4,3,3]],
  avail:[3,3,2]
};
const BK_PRESET2 = {
  n:4, m:3,
  alloc:[[1,0,1],[2,1,0],[0,1,2],[1,2,1]],
  max:[[3,2,2],[4,3,2],[2,3,3],[3,3,3]],
  avail:[0,0,0]
};

function computeNeed(alloc,max){
  return alloc.map((row,i)=>row.map((v,j)=>max[i][j]-v));
}

function safetyAlgo(alloc,need,avail){
  const n=alloc.length,m=avail.length;
  let work=[...avail],finish=new Array(n).fill(false),seq=[],trace=[];
  let changed=true;
  while(changed){
    changed=false;
    for(let i=0;i<n;i++){
      if(!finish[i]&&need[i].every((v,j)=>v<=work[j])){
        trace.push({proc:i,work:[...work],need:[...need[i]],alloc:[...alloc[i]],ok:true});
        for(let j=0;j<m;j++)work[j]+=alloc[i][j];
        finish[i]=true;seq.push(i);changed=true;
      }
    }
  }
  const safe=finish.every(f=>f);
  if(!safe){
    for(let i=0;i<n;i++)if(!finish[i])trace.push({proc:i,ok:false});
  }
  return{safe,seq,trace};
}

function detectionAlgo(alloc,request,avail){
  const n=alloc.length,m=avail.length;
  let work=[...avail],finish=alloc.map(row=>row.every(v=>v===0)),trace=[];
  let changed=true;
  while(changed){
    changed=false;
    for(let i=0;i<n;i++){
      if(!finish[i]&&request[i].every((v,j)=>v<=work[j])){
        for(let j=0;j<m;j++)work[j]+=alloc[i][j];
        finish[i]=true;trace.push({proc:i,ok:true});changed=true;
      }
    }
  }
  const deadlocked=[];
  for(let i=0;i<n;i++)if(!finish[i]){deadlocked.push(i);trace.push({proc:i,ok:false});}
  return{deadlocked,trace};
}

function renderBkMatrices(state){
  const {n,m,alloc,max,avail}=state;
  const need=computeNeed(alloc,max);
  const rLabels=Array.from({length:m},(_,i)=>String.fromCharCode(65+i));
  let h=`<div style="display:flex;gap:16px;flex-wrap:wrap;align-items:flex-start">`;
  // Allocation
  h+=`<div><div style="color:#a855f7;font-size:11px;font-weight:700;letter-spacing:1px;margin-bottom:6px;text-align:center">ALLOCATION</div>
    <table class="data-table"><thead><tr><th>P</th>${rLabels.map(r=>`<th>${r}</th>`).join('')}</tr></thead><tbody>`;
  for(let i=0;i<n;i++)h+=`<tr><td class="row-label">P${i}</td>${alloc[i].map((v,j)=>`<td><input type="number" min="0" class="bk-alloc" data-p="${i}" data-r="${j}" value="${v}" style="width:36px"></td>`).join('')}</tr>`;
  h+=`</tbody></table></div>`;
  // Max
  h+=`<div><div style="color:#a855f7;font-size:11px;font-weight:700;letter-spacing:1px;margin-bottom:6px;text-align:center">MAX</div>
    <table class="data-table"><thead><tr><th>P</th>${rLabels.map(r=>`<th>${r}</th>`).join('')}</tr></thead><tbody>`;
  for(let i=0;i<n;i++)h+=`<tr><td class="row-label">P${i}</td>${max[i].map((v,j)=>`<td><input type="number" min="0" class="bk-max" data-p="${i}" data-r="${j}" value="${v}" style="width:36px"></td>`).join('')}</tr>`;
  h+=`</tbody></table></div>`;
  // Need
  h+=`<div><div style="color:#7c3aed;font-size:11px;font-weight:700;letter-spacing:1px;margin-bottom:6px;text-align:center">NEED (computed)</div>
    <table class="data-table"><thead><tr><th>P</th>${rLabels.map(r=>`<th>${r}</th>`).join('')}</tr></thead><tbody>`;
  for(let i=0;i<n;i++)h+=`<tr><td class="row-label">P${i}</td>${need[i].map(v=>`<td style="color:${v<0?'#ef4444':'#e2e8f0'}">${v}</td>`).join('')}</tr>`;
  h+=`</tbody></table></div>`;
  h+=`</div>`;
  document.getElementById('bk-matrices').innerHTML=h;
  // bind inputs
  document.querySelectorAll('.bk-alloc').forEach(inp=>{
    inp.onchange=()=>{bkState.alloc[+inp.dataset.p][+inp.dataset.r]=+inp.value;renderBkMatrices(bkState);};
  });
  document.querySelectorAll('.bk-max').forEach(inp=>{
    inp.onchange=()=>{bkState.max[+inp.dataset.p][+inp.dataset.r]=+inp.value;renderBkMatrices(bkState);};
  });
}

function renderDetMatrices(state){
  const {n,m,alloc,request}=state;
  const rLabels=Array.from({length:m},(_,i)=>String.fromCharCode(65+i));
  let h=`<div style="display:flex;gap:16px;flex-wrap:wrap;align-items:flex-start">`;
  h+=`<div><div style="color:#a855f7;font-size:11px;font-weight:700;letter-spacing:1px;margin-bottom:6px;text-align:center">ALLOCATION</div>
    <table class="data-table"><thead><tr><th>P</th>${rLabels.map(r=>`<th>${r}</th>`).join('')}</tr></thead><tbody>`;
  for(let i=0;i<n;i++)h+=`<tr><td class="row-label">P${i}</td>${alloc[i].map(v=>`<td>${v}</td>`).join('')}</tr>`;
  h+=`</tbody></table></div>`;
  h+=`<div><div style="color:#a855f7;font-size:11px;font-weight:700;letter-spacing:1px;margin-bottom:6px;text-align:center">REQUEST</div>
    <table class="data-table"><thead><tr><th>P</th>${rLabels.map(r=>`<th>${r}</th>`).join('')}</tr></thead><tbody>`;
  for(let i=0;i<n;i++)h+=`<tr><td class="row-label">P${i}</td>${request[i].map(v=>`<td>${v}</td>`).join('')}</tr>`;
  h+=`</tbody></table></div>`;
  h+=`</div>`;
  document.getElementById('det-matrices').innerHTML=h;
}

function randInt(min,max){return Math.floor(Math.random()*(max-min+1))+min;}
function randBkState(n,m){
  const alloc=[],max=[];
  for(let i=0;i<n;i++){
    const a=Array.from({length:m},()=>randInt(0,2));
    const mx=a.map(v=>v+randInt(0,3));
    alloc.push(a);max.push(mx);
  }
  const totalAlloc=Array(m).fill(0);
  alloc.forEach(row=>row.forEach((v,j)=>totalAlloc[j]+=v));
  const avail=Array.from({length:m},(_,j)=>Math.max(0,randInt(1,3)));
  return{n,m,alloc,max,avail};
}

function setBkPreset(preset){
  bkState={...preset,alloc:preset.alloc.map(r=>[...r]),max:preset.max.map(r=>[...r]),avail:[...preset.avail]};
  renderBkMatrices(bkState);
  document.getElementById('availInput').value=bkState.avail.join(', ');
  document.getElementById('num-procs').value=bkState.n;
  document.getElementById('num-res').value=bkState.m;
}

// ══════════════════════════════════════════════════════
//  RESOURCE GRAPH
// ══════════════════════════════════════════════════════
let rgState = null;

const RG_DEAD = {
  procs:3,res:3,
  assign:[[0,1],[1,2],[2,0]], // R→P (resource,process)
  request:[[0,1],[1,2],[2,0]] // P→R (process,resource)
};
const RG_SAFE = {
  procs:3,res:3,
  assign:[[0,0],[1,1],[2,2]],
  request:[[1,0],[2,1]]
};

function drawRAG(state){
  const {procs,res,assign,request}=state;
  const W=520,H=280;
  const procY=80,resY=200;
  const procX=i=>60+i*(W-100)/(procs-1||1);
  const resX=i=>60+i*(W-100)/(res-1||1);

  let svg=`<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" style="width:100%;max-width:${W}px">
  <defs>
    <marker id="ar" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M0,0 L10,5 L0,10 z" fill="#a855f7" opacity=".8"/>
    </marker>
    <marker id="ar-req" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M0,0 L10,5 L0,10 z" fill="#ef4444" opacity=".8"/>
    </marker>
  </defs>`;

  // assignment edges R→P
  assign.forEach(([r,p])=>{
    const x1=resX(r),y1=resY,x2=procX(p),y2=procY+20;
    svg+=`<line x1="${x1}" y1="${y1-14}" x2="${x2}" y2="${y2}" class="pg-edge" marker-end="url(#ar)"/>`;
  });
  // request edges P→R
  request.forEach(([p,r])=>{
    const x1=procX(p),y1=procY+20,x2=resX(r),y2=resY-14;
    svg+=`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="pg-edge-req" marker-end="url(#ar-req)"/>`;
  });

  // resource nodes (rectangles)
  for(let i=0;i<res;i++){
    svg+=`<rect x="${resX(i)-20}" y="${resY-14}" width="40" height="28" rx="4" class="pg-node-res"/>
    <text x="${resX(i)}" y="${resY+1}" class="pg-label" style="fill:#c084fc;font-size:11px">R${i}</text>`;
  }
  // process nodes (circles)
  for(let i=0;i<procs;i++){
    svg+=`<circle cx="${procX(i)}" cy="${procY}" r="20" class="pg-node-proc"/>
    <text x="${procX(i)}" y="${procY}" class="pg-label">P${i}</text>`;
  }

  // legend
  svg+=`<line x1="20" y1="${H-30}" x2="50" y2="${H-30}" class="pg-edge" marker-end="url(#ar)"/>
  <text x="55" y="${H-26}" style="fill:#94a3b8;font-size:9px">Assignment (R→P)</text>
  <line x1="20" y1="${H-14}" x2="50" y2="${H-14}" class="pg-edge-req" marker-end="url(#ar-req)"/>
  <text x="55" y="${H-10}" style="fill:#94a3b8;font-size:9px">Request (P→R)</text>`;

  svg+='</svg>';
  document.getElementById('ragWrap').innerHTML=svg;
}

function detectCycle(state){
  const {procs,res,assign,request}=state;
  // build adjacency: P→R (request), R→P (assign)
  // detect cycle via DFS
  const nodes=procs+res; // 0..procs-1 = processes, procs..procs+res-1 = resources
  const adj=Array.from({length:nodes},()=>[]);
  request.forEach(([p,r])=>adj[p].push(procs+r));
  assign.forEach(([r,p])=>adj[procs+r].push(p));

  const color=new Array(nodes).fill(0); // 0=white,1=gray,2=black
  let hasCycle=false;
  const cycleNodes=[];

  function dfs(u){
    color[u]=1;
    for(const v of adj[u]){
      if(color[v]===1){hasCycle=true;cycleNodes.push(u,v);return;}
      if(color[v]===0)dfs(v);
    }
    color[u]=2;
  }
  for(let i=0;i<nodes;i++)if(color[i]===0)dfs(i);
  return{hasCycle,cycleNodes:[...new Set(cycleNodes)]};
}

// ══════════════════════════════════════════════════════
//  PAGE RENDERER
// ══════════════════════════════════════════════════════
let activeAlgo='CONDITION';

function renderPage(algo){
  const pg=PAGES[algo];
  if(!pg)return;
  document.getElementById('leftCol').innerHTML=pg.left;
  document.getElementById('rightCol').innerHTML=pg.right;
  bindPage(algo);
}

function bindPage(algo){
  if(algo==='CONDITION') bindCondition();
  else if(algo==='RESOURCE_GRAPH') bindRAG();
  else if(algo==='PREVENTION') bindPrevention();
  else if(algo==='AVOIDANCE') bindAvoidance();
  else if(algo==='DETECTION') bindDetection();
  else if(algo==='RECOVERY') bindRecovery();
}

// ── CONDITION ──
const COND_EXPLAINS = {
  me:{title:"Mutual Exclusion",color:"#a855f7",
    desc:"Tài nguyên như printer, mutex lock chỉ 1 process dùng được. Không thể share đồng thời → nếu process khác request, nó phải chờ.\n\n✦ Breakable: dùng spooling (tất cả request qua daemon). Không thể break với non-sharable hardware."},
  hw:{title:"Hold & Wait",color:"#f59e0b",
    desc:"P1 đang giữ R1 và đang chờ R2 (mà P2 giữ). P2 đang giữ R2 và chờ R1. Cả hai bị block vô thời hạn.\n\n✦ Breakable: yêu cầu declare all resources upfront, hoặc release all before new request. Giảm utilization."},
  np:{title:"No Preemption",color:"#06b6d4",
    desc:"OS không được lấy lại resource đang được giữ. Process A giữ printer — OS không thể ép A giải phóng cho B.\n\n✦ Breakable: cho phép preemption với preemptible resources (CPU, memory). Không áp dụng với non-preemptible (printer, tape)."},
  cw:{title:"Circular Wait",color:"#ef4444",
    desc:"P0 chờ R1 (P1 giữ), P1 chờ R2 (P2 giữ), P2 chờ R0 (P0 giữ) → vòng tròn.\n\n✦ Breakable: đánh số resource, chỉ request theo thứ tự tăng dần → không thể có circular wait. Đây là cách hiệu quả nhất."}
};

const condState = {me:true,hw:true,np:true,cw:true};

function bindCondition(){
  document.querySelectorAll('.cond-card').forEach(card=>{
    card.onclick=()=>{
      const key=card.dataset.cond;
      document.querySelectorAll('.cond-card').forEach(c=>c.classList.remove('active-cond'));
      card.classList.add('active-cond');
      showCondExplain(key);
    };
  });
  // make toggles work
  ['me','hw','np','cw'].forEach(k=>{
    const tg=document.getElementById(k+'-toggle');
    if(tg)tg.onclick=e=>{
      e.stopPropagation();
      condState[k]=!condState[k];
      tg.textContent=condState[k]?'✓ PRESENT':'✕ REMOVED';
      tg.className='cond-toggle '+(condState[k]?'toggle-on':'toggle-off');
    };
  });
  document.getElementById('condCheckBtn').onclick=()=>{
    const all4=condState.me&&condState.hw&&condState.np&&condState.cw;
    const broken=Object.entries(condState).filter(([,v])=>!v).map(([k])=>k);
    const res=document.getElementById('condResult');
    const val=document.getElementById('condResultVal');
    if(all4){
      res.className='status-box status-bad';
      res.childNodes[0].textContent='⚠ DEADLOCK POSSIBLE — All 4 conditions present';
      val.textContent='RISK';
    } else {
      res.className='status-box status-good';
      res.childNodes[0].textContent=`✓ SAFE — Condition(s) broken: ${broken.join(', ').toUpperCase()}`;
      val.textContent='SAFE';
    }
    renderCondViz();
  };
  renderCondViz();
}

function showCondExplain(key){
  const info=COND_EXPLAINS[key];if(!info)return;
  document.getElementById('condExplain').innerHTML=`
    <div class="step-item ok">
      <span class="step-num">■</span>
      <span><b style="color:${info.color}">${info.title}</b><br><span style="color:#94a3b8;font-size:11px;line-height:1.7;display:block;margin-top:4px">${info.desc}</span></span>
    </div>`;
}

function renderCondViz(){
  const states=condState;
  const colors={me:'#a855f7',hw:'#f59e0b',np:'#06b6d4',cw:'#ef4444'};
  const labels={me:'Mutual\nExclusion',hw:'Hold &\nWait',np:'No\nPreemption',cw:'Circular\nWait'};
  let svg=`<svg viewBox="0 0 480 220" xmlns="http://www.w3.org/2000/svg" style="width:100%">`;
  const keys=['me','hw','np','cw'];
  const cx=[80,200,320,440],cy=110;
  // draw arrows between conditions
  for(let i=0;i<3;i++){
    svg+=`<line x1="${cx[i]+40}" y1="${cy}" x2="${cx[i+1]-40}" y2="${cy}" stroke="rgba(168,85,247,0.25)" stroke-width="1.5" stroke-dasharray="4,3"/>`;
  }
  // deadlock result in center
  const all4=states.me&&states.hw&&states.np&&states.cw;
  svg+=`<text x="240" y="195" text-anchor="middle" style="font-size:11px;font-weight:700;fill:${all4?'#ef4444':'#22c55e'}">${all4?'⚠ DEADLOCK POSSIBLE':'✓ SAFE'}</text>`;

  keys.forEach((k,i)=>{
    const on=states[k];const c=colors[k];
    svg+=`<circle cx="${cx[i]}" cy="${cy}" r="36" fill="${on?c+'22':'rgba(0,0,0,0)'}" stroke="${on?c:'rgba(100,100,100,0.3)'}" stroke-width="${on?2:1}"/>`;
    const lines=labels[k].split('\n');
    lines.forEach((line,li)=>{
      svg+=`<text x="${cx[i]}" y="${cy+(li-0.5+(lines.length===1?0.2:0))*14}" text-anchor="middle" style="font-size:9px;fill:${on?c:'#4a5568'};font-weight:700">${line}</text>`;
    });
    svg+=`<text x="${cx[i]}" y="${cy+48}" text-anchor="middle" style="font-size:9px;fill:${on?c:'#22c55e'}">${on?'ON':'OFF'}</text>`;
  });
  svg+='</svg>';
  document.getElementById('condViz').innerHTML=svg;
}

// ── RESOURCE GRAPH ──
function bindRAG(){
  document.getElementById('rg-preset-dead').onclick=()=>{
    rgState={...RG_DEAD};drawRAG(rgState);
    setRgLog([
      {ok:true,text:'Loaded deadlock example: P0→R0←P2, P1→R1←P0, P2→R2←P1'},
      {ok:null,text:'Nhấn DETECT CYCLE để phân tích...'}
    ]);
  };
  document.getElementById('rg-preset-safe').onclick=()=>{
    rgState={...RG_SAFE};drawRAG(rgState);
    setRgLog([
      {ok:true,text:'Loaded safe example: no circular wait'},
      {ok:null,text:'Nhấn DETECT CYCLE để phân tích...'}
    ]);
  };
  document.getElementById('rg-genBtn').onclick=()=>{
    const p=+document.getElementById('rg-procs').value;
    const r=+document.getElementById('rg-res').value;
    const assign=[],request=[];
    for(let i=0;i<Math.min(p,r);i++)assign.push([i,i]);
    for(let i=0;i<p-1;i++)if(Math.random()>.5)request.push([i,(i+1)%r]);
    rgState={procs:p,res:r,assign,request};
    drawRAG(rgState);setRgLog([{ok:null,text:'Graph generated. Nhấn DETECT CYCLE...'}]);
  };
  document.getElementById('rg-detectBtn').onclick=()=>{
    if(!rgState){alert('Generate graph first!');return;}
    const {hasCycle,cycleNodes}=detectCycle(rgState);
    const res=document.getElementById('rg-result');
    if(hasCycle){
      res.className='status-box status-bad';
      res.innerHTML='⚠ CYCLE DETECTED — DEADLOCK<span class="status-val" style="color:#ef4444">UNSAFE</span>';
    } else {
      res.className='status-box status-good';
      res.innerHTML='✓ No cycle found — System Safe<span class="status-val" style="color:#22c55e">SAFE</span>';
    }
    setRgLog([
      {ok:!hasCycle,text:`DFS traversal completed. ${rgState.procs} processes, ${rgState.res} resources.`},
      {ok:!hasCycle,text:hasCycle?`Cycle detected in RAG → DEADLOCK possible.`:`No cycle found → No deadlock.`},
      {ok:null,text:'Kiểm tra: single-instance resources → cycle = deadlock chắc chắn.'}
    ]);
  };
}

function setRgLog(entries){
  document.getElementById('rg-log').innerHTML=entries.map(e=>
    `<div class="step-item ${e.ok===true?'ok':e.ok===false?'err':''}">
      <span class="step-num">${e.ok===true?'✓':e.ok===false?'✗':'ℹ'}</span>
      <span>${e.text}</span>
    </div>`
  ).join('');
}

// ── PREVENTION ──
const PREV_TRADEOFFS = {
  ordering:{util:'High',tput:'High',starv:'Low',cmplx:'Low'},
  holdwait:{util:'Low',tput:'Low',starv:'High',cmplx:'Medium'},
  preempt:{util:'Medium',tput:'Medium',starv:'Medium',cmplx:'High'},
  mutex:{util:'High',tput:'High',starv:'None',cmplx:'High'}
};
const PREV_COLORS = {High:'#22c55e',Low:'#ef4444',Medium:'#f59e0b',None:'#a855f7'};

function bindPrevention(){
  document.getElementById('prev-simBtn').onclick=()=>{
    const strat=document.querySelector('input[name="prev-strat"]:checked').value;
    const tr=PREV_TRADEOFFS[strat];
    const color=v=>PREV_COLORS[v]||'#e2e8f0';
    document.getElementById('tv-util').innerHTML=`<span style="color:${color(tr.util)}">${tr.util}</span>`;
    document.getElementById('tv-tput').innerHTML=`<span style="color:${color(tr.tput)}">${tr.tput}</span>`;
    document.getElementById('tv-starv').innerHTML=`<span style="color:${color(tr.starv)}">${tr.starv}</span>`;
    document.getElementById('tv-cmplx').innerHTML=`<span style="color:${color(tr.cmplx)}">${tr.cmplx}</span>`;
    const logs={
      ordering:[
        {ok:true,text:'Strategy: Resource Ordering selected.'},
        {ok:true,text:'Assign global order: R0 < R1 < R2 < R3...'},
        {ok:true,text:'Rule: process may only request Ri if not holding Rj ≥ i.'},
        {ok:true,text:'Result: Circular wait eliminated. ✓ No deadlock possible.'}
      ],
      holdwait:[
        {ok:true,text:'Strategy: Eliminate Hold & Wait selected.'},
        {ok:true,text:'Option A: Pre-allocate ALL resources before execution.'},
        {ok:false,text:'Downside: Low utilization — resources reserved but unused.'},
        {ok:false,text:'Downside: Starvation if large requests can never be fully met.'}
      ],
      preempt:[
        {ok:true,text:'Strategy: Allow Preemption selected.'},
        {ok:true,text:'If P requests R and R unavailable: release all of P\'s resources.'},
        {ok:true,text:'P added to wait list, resumes when all resources available.'},
        {ok:false,text:'Caution: Only works for preemptible resources (CPU, memory).'}
      ],
      mutex:[
        {ok:true,text:'Strategy: Eliminate Mutual Exclusion selected.'},
        {ok:true,text:'Use spooling: all requests handled by a dedicated daemon.'},
        {ok:false,text:'Limitation: only applicable to sharable resources (read-only files).'},
        {ok:false,text:'Cannot be applied to hardware like printers or mutex locks.'}
      ]
    };
    document.getElementById('prev-log').innerHTML=logs[strat].map(e=>
      `<div class="step-item ${e.ok?'ok':'err'}"><span class="step-num">${e.ok?'✓':'⚠'}</span><span>${e.text}</span></div>`
    ).join('');
  };
}

// ── AVOIDANCE (BANKER'S) ──
function bindAvoidance(){
  document.getElementById('bk-preset1').onclick=()=>setBkPreset(BK_PRESET1);
  document.getElementById('bk-preset2').onclick=()=>setBkPreset(BK_PRESET2);
  document.getElementById('bk-genBtn').onclick=()=>{
    const n=+document.getElementById('num-procs').value;
    const m=+document.getElementById('num-res').value;
    bkState=randBkState(n,m);
    renderBkMatrices(bkState);
    document.getElementById('availInput').value=bkState.avail.join(', ');
  };
  document.getElementById('bk-checkBtn').onclick=()=>{
    if(!bkState){alert('Generate matrices first!');return;}
    const avStr=document.getElementById('availInput').value;
    const avail=avStr.split(',').map(s=>parseInt(s.trim())).filter(v=>!isNaN(v));
    if(avail.length!==bkState.m){alert('Available vector length must equal number of resources!');return;}
    bkState.avail=avail;
    const need=computeNeed(bkState.alloc,bkState.max);
    const {safe,seq,trace}=safetyAlgo(bkState.alloc,need,avail);
    const res=document.getElementById('bk-result');
    const val=document.getElementById('bk-resultVal');
    if(safe){
      res.className='status-box status-good';
      res.childNodes[0].textContent='✓ SAFE STATE — Safe sequence found';
      val.textContent='SAFE';
    } else {
      res.className='status-box status-bad';
      res.childNodes[0].textContent='⚠ UNSAFE STATE — No safe sequence';
      val.textContent='UNSAFE';
    }
    // safe sequence
    const seqEl=document.getElementById('bk-seq');
    if(safe){
      seqEl.innerHTML=seq.map((p,i)=>
        `<div class="seq-node">
          <span class="seq-badge ${i===seq.length-1?'final':''}">P${p}</span>
          ${i<seq.length-1?'<span class="seq-arrow">→</span>':''}
        </div>`
      ).join('');
    } else {
      seqEl.innerHTML='<span style="color:#ef4444;font-size:12px">No safe sequence exists.</span>';
    }
    // trace
    document.getElementById('bk-trace').innerHTML=trace.map((t,i)=>
      t.ok
        ?`<div class="step-item ok"><span class="step-num">${i+1}</span><span>P${t.proc}: Need=[${t.need.join(',')}] ≤ Work=[${t.work.join(',')}] ✓ — allocate, Work→[${t.work.map((w,j)=>w+t.alloc[j]).join(',')}]</span></div>`
        :`<div class="step-item err"><span class="step-num">✗</span><span>P${t.proc}: Cannot proceed — deadlocked</span></div>`
    ).join('');
  };
  document.getElementById('bk-reqBtn').onclick=()=>{
    if(!bkState){alert('Generate matrices first!');return;}
    const pi=+document.getElementById('req-proc').value;
    const reqStr=document.getElementById('req-vec').value;
    const req=reqStr.split(',').map(s=>parseInt(s.trim())).filter(v=>!isNaN(v));
    if(pi<0||pi>=bkState.n){alert('Invalid process index!');return;}
    if(req.length!==bkState.m){alert('Request vector length mismatch!');return;}
    const need=computeNeed(bkState.alloc,bkState.max);
    const avStr=document.getElementById('availInput').value;
    const avail=avStr.split(',').map(s=>parseInt(s.trim()));
    bkState.avail=avail;

    const trace=[];
    // Step 1: check Need
    const needOk=req.every((v,j)=>v<=need[pi][j]);
    if(!needOk){
      trace.push({ok:false,text:`Request[${pi}]=[${req.join(',')}] exceeds Need[${pi}]=[${need[pi].join(',')}] → Error!`});
    } else {
      trace.push({ok:true,text:`Request[${pi}] ≤ Need[${pi}]: OK`});
      const availOk=req.every((v,j)=>v<=avail[j]);
      if(!availOk){
        trace.push({ok:false,text:`Request=[${req.join(',')}] > Available=[${avail.join(',')}] → Must wait.`});
      } else {
        trace.push({ok:true,text:`Request ≤ Available: OK — simulate allocation...`});
        const newAlloc=bkState.alloc.map(r=>[...r]);
        const newAvail=[...avail];
        const newMax=bkState.max.map(r=>[...r]);
        req.forEach((v,j)=>{newAlloc[pi][j]+=v;newAvail[j]-=v;});
        const newNeed=computeNeed(newAlloc,newMax);
        const {safe,seq}=safetyAlgo(newAlloc,newNeed,newAvail);
        if(safe){
          trace.push({ok:true,text:`Post-allocation safe check: SAFE ✓`});
          trace.push({ok:true,text:`→ Grant request. Safe sequence: ${seq.map(p=>'P'+p).join('→')}`});
        } else {
          trace.push({ok:false,text:`Post-allocation safe check: UNSAFE ✗`});
          trace.push({ok:false,text:`→ Deny request. System would enter unsafe state.`});
        }
      }
    }
    document.getElementById('bk-trace').innerHTML=trace.map((t,i)=>
      `<div class="step-item ${t.ok?'ok':'err'}"><span class="step-num">${i+1}</span><span>${t.text}</span></div>`
    ).join('');
  };
}

// ── DETECTION ──
const DET_DEAD = {
  n:5,m:3,
  alloc:[[0,1,0],[2,0,0],[3,0,3],[2,1,1],[0,0,2]],
  request:[[0,0,0],[2,0,2],[0,0,0],[1,0,0],[0,0,2]],
  avail:[0,0,0]
};
const DET_SAFE = {
  n:3,m:2,
  alloc:[[1,0],[0,1],[1,1]],
  request:[[0,0],[0,1],[0,0]],
  avail:[1,0]
};

function bindDetection(){
  document.getElementById('det-preset-dead').onclick=()=>{
    detState={...DET_DEAD,alloc:DET_DEAD.alloc.map(r=>[...r]),request:DET_DEAD.request.map(r=>[...r]),avail:[...DET_DEAD.avail]};
    renderDetMatrices(detState);
    document.getElementById('det-avail').value=detState.avail.join(', ');
    document.getElementById('det-procs').value=detState.n;
    document.getElementById('det-res').value=detState.m;
  };
  document.getElementById('det-preset-safe').onclick=()=>{
    detState={...DET_SAFE,alloc:DET_SAFE.alloc.map(r=>[...r]),request:DET_SAFE.request.map(r=>[...r]),avail:[...DET_SAFE.avail]};
    renderDetMatrices(detState);
    document.getElementById('det-avail').value=detState.avail.join(', ');
    document.getElementById('det-procs').value=detState.n;
    document.getElementById('det-res').value=detState.m;
  };
  document.getElementById('det-genBtn').onclick=()=>{
    const n=+document.getElementById('det-procs').value;
    const m=+document.getElementById('det-res').value;
    const alloc=[],request=[];
    for(let i=0;i<n;i++){
      alloc.push(Array.from({length:m},()=>randInt(0,2)));
      request.push(Array.from({length:m},()=>randInt(0,1)));
    }
    const avail=Array.from({length:m},()=>randInt(0,2));
    detState={n,m,alloc,request,avail};
    renderDetMatrices(detState);
    document.getElementById('det-avail').value=avail.join(', ');
  };
  document.getElementById('det-runBtn').onclick=()=>{
    if(!detState){alert('Generate state first!');return;}
    const avStr=document.getElementById('det-avail').value;
    const avail=avStr.split(',').map(s=>parseInt(s.trim())).filter(v=>!isNaN(v));
    detState.avail=avail;
    const {deadlocked,trace}=detectionAlgo(detState.alloc,detState.request,avail);
    const res=document.getElementById('det-result');
    const val=document.getElementById('det-resultVal');
    if(deadlocked.length>0){
      res.className='status-box status-bad';
      res.childNodes[0].textContent=`⚠ DEADLOCK — Processes: {${deadlocked.map(p=>'P'+p).join(', ')}}`;
      val.textContent='DEAD';
    } else {
      res.className='status-box status-good';
      res.childNodes[0].textContent='✓ No deadlock detected';
      val.textContent='SAFE';
    }
    document.getElementById('det-trace').innerHTML=trace.map((t,i)=>
      t.ok
        ?`<div class="step-item ok"><span class="step-num">${i+1}</span><span>P${t.proc}: Request can be satisfied — mark finished, return allocation.</span></div>`
        :`<div class="step-item err"><span class="step-num">✗</span><span>P${t.proc}: Cannot satisfy request — <b style="color:#ef4444">DEADLOCKED</b></span></div>`
    ).join('');
  };
}

// ── RECOVERY ──
function bindRecovery(){
  document.getElementById('rec-runBtn').onclick=()=>{
    const method=document.querySelector('input[name="rec-method"]:checked').value;
    const critPriority=document.getElementById('crit-priority').checked;
    const critRuntime=document.getElementById('crit-runtime').checked;
    const critRes=document.getElementById('crit-res').checked;

    const fakeDeadlocked=['P1','P3','P4'];
    const fakeVictim=critRes?'P4':critPriority?'P1':'P3';
    let affected, freed, cost, starv, logs=[];

    if(method==='abort-all'){
      affected=fakeDeadlocked.length;freed='R0+R1+R2';cost='HIGH';starv='None';
      logs=[
        {ok:false,text:`Abort all deadlocked: ${fakeDeadlocked.join(', ')}`},
        {ok:true,text:`All resources freed: R0×3, R1×2, R2×3`},
        {ok:false,text:`Lost all work done by ${fakeDeadlocked.join(', ')}`},
        {ok:true,text:`System restored to safe state. Remaining processes may continue.`}
      ];
    } else if(method==='abort-one'){
      affected=1;freed='R0+R1';cost='MEDIUM';starv='Low';
      logs=[
        {ok:true,text:`Victim selected: ${fakeVictim} (${critRes?'most resources held':critPriority?'lowest priority':'shortest runtime'})`},
        {ok:true,text:`Terminate ${fakeVictim}. Resources R0×2, R1×1 released.`},
        {ok:true,text:`Re-running detection algorithm...`},
        {ok:true,text:`Deadlock resolved. Remaining {${fakeDeadlocked.filter(p=>p!==fakeVictim).join(', ')}} can now proceed.`}
      ];
    } else {
      affected=1;freed='R2';cost='LOW';starv='Medium';
      logs=[
        {ok:true,text:`Preemption target: ${fakeVictim}`},
        {ok:true,text:`Rollback ${fakeVictim} to last checkpoint. Release R2×2.`},
        {ok:true,text:`Granted R2 to waiting process P2.`},
        {ok:false,text:`Starvation risk: if ${fakeVictim} is always selected, use aging.`}
      ];
    }

    const c=v=>v==='HIGH'?'#ef4444':v==='MEDIUM'?'#f59e0b':v==='LOW'?'#22c55e':'#a855f7';
    document.getElementById('rec-affected').innerHTML=`<span style="color:#a855f7">${affected}</span>`;
    document.getElementById('rec-freed').innerHTML=`<span style="color:#22c55e">${freed}</span>`;
    document.getElementById('rec-cost').innerHTML=`<span style="color:${c(cost)}">${cost}</span>`;
    document.getElementById('rec-starv').innerHTML=`<span style="color:${c(starv)}">${starv}</span>`;
    document.getElementById('rec-log').innerHTML=logs.map((l,i)=>
      `<div class="step-item ${l.ok?'ok':'err'}"><span class="step-num">${i+1}</span><span>${l.text}</span></div>`
    ).join('');
  };
}

// ══════════════════════════════════════════════════════
//  THEORY MODAL
// ══════════════════════════════════════════════════════
const ALGO_KEYS=['CONDITION','RESOURCE_GRAPH','PREVENTION','AVOIDANCE','DETECTION','RECOVERY'];
const ALGO_LABELS={CONDITION:'Conditions',RESOURCE_GRAPH:'RAG',PREVENTION:'Prevention',AVOIDANCE:'Avoidance',DETECTION:'Detection',RECOVERY:'Recovery'};

function buildTheory(algo){
  const t=THEORIES[algo];if(!t)return;
  document.getElementById('theoryModalTitle').textContent=t.title;
  document.getElementById('theoryTabs').innerHTML=ALGO_KEYS.map(k=>
    `<button class="btn-mtab ${k===algo?'active':''}" data-ta="${k}">${ALGO_LABELS[k]}</button>`
  ).join('');
  document.querySelectorAll('.btn-mtab').forEach(b=>b.onclick=()=>buildTheory(b.dataset.ta));
  document.getElementById('theoryModalBody').innerHTML=`
    <div class="t-section"><div class="t-label">Mô tả</div><div class="t-text">${t.desc}</div></div>
    <div class="t-section"><div class="t-label">Pseudocode</div><pre class="t-code">${t.pseudo}</pre></div>
    <div class="t-section"><div class="t-label">Ưu &amp; Nhược điểm</div>
      <div class="pro-con">
        <div class="pros"><div class="pc-title">✓ Ưu điểm</div>${t.pros.map(p=>`<div>• ${p}</div>`).join('')}</div>
        <div class="cons"><div class="pc-title">✕ Nhược điểm</div>${t.cons.map(c=>`<div>• ${c}</div>`).join('')}</div>
      </div>
    </div>
    <div class="t-section"><div class="t-label">Lưu ý</div><div class="t-note">${t.note}</div></div>`;
}

document.getElementById('howToUseBtn').onclick=()=>{
  buildTheory(activeAlgo);
  document.getElementById('theoryModal').classList.add('show');
};
document.getElementById('closeTheory').onclick=()=>document.getElementById('theoryModal').classList.remove('show');
document.getElementById('theoryModal').onclick=e=>{
  if(e.target===document.getElementById('theoryModal'))document.getElementById('theoryModal').classList.remove('show');
};

// ══════════════════════════════════════════════════════
//  ALGO BUTTONS
// ══════════════════════════════════════════════════════
document.querySelectorAll('.btn-algo').forEach(b=>{
  b.onclick=()=>{
    document.querySelectorAll('.btn-algo').forEach(x=>x.classList.remove('active'));
    b.classList.add('active');
    activeAlgo=b.dataset.algo;
    renderPage(activeAlgo);
  };
});

// ══════════════════════════════════════════════════════
//  INIT
// ══════════════════════════════════════════════════════
renderPage('CONDITION');