

var KB = [
 
    {
      id:          'R001',
      disease:     'Malaria',
      ifPart:      'fever AND chills AND headache',
      thenPart:    'Diagnosis: Malaria',
      required:    ['fever', 'chills', 'headache'],
      notRequired: [],
      treatment:   'Artemisinin-based Combination Therapy (ACT). Confirm diagnosis with Rapid Diagnostic Test (RDT) or blood-film microscopy.',
      severity:    'high',
      description: 'Parasitic infection caused by Plasmodium species, transmitted by the Anopheles mosquito. The classic triad of fever, chills, and headache strongly indicates Malaria.'
    },
  
  
    {
      id:          'R002',
      disease:     'Tuberculosis',
      ifPart:      'NOT fever AND cough AND chest pain',
      thenPart:    'Diagnosis: Tuberculosis',
      required:    ['cough', 'chest pain'],
      notRequired: ['fever'],
      treatment:   'DOTS therapy — 6-month HRZE antibiotic course (Isoniazid, Rifampicin, Pyrazinamide, Ethambutol). Refer immediately to TB clinic.',
      severity:    'high',
      description: 'Airborne bacterial infection caused by Mycobacterium tuberculosis. Cough with chest pain in the absence of fever is a key pathway indicator on this tree.'
    },
  
    
    {
      id:          'R003',
      disease:     'Further Test Required',
      ifPart:      'fever AND chills AND NOT headache',
      thenPart:    'Action: Further Test Required',
      required:    ['fever', 'chills'],
      notRequired: ['headache'],
      treatment:   'Order full blood count (FBC), malaria Rapid Diagnostic Test (RDT), thick and thin blood film microscopy. Clinical review required.',
      severity:    'medium',
      description: 'Fever and chills are present but headache is absent. This does not definitively satisfy the Malaria rule — further diagnostic tests are needed to reach a conclusion.'
    },
  
    
    {
      id:          'R004',
      disease:     'Other Disease',
      ifPart:      'fever AND NOT chills',
      thenPart:    'Diagnosis: Other Disease',
      required:    ['fever'],
      notRequired: ['chills'],
      treatment:   'Broad clinical workup required. Investigate for Typhoid fever, Dengue fever, or other febrile illnesses. Refer to specialist.',
      severity:    'medium',
      description: 'Fever is present but chills are absent, ruling out the Malaria pathway. The patient may have a different febrile illness requiring broader investigation.'
    },
  
   
    {
      id:          'R005',
      disease:     'Need Further Test',
      ifPart:      'NOT fever AND cough AND NOT chest pain',
      thenPart:    'Action: Need Further Test',
      required:    ['cough'],
      notRequired: ['fever', 'chest pain'],
      treatment:   'Chest X-ray and sputum culture/smear microscopy recommended. Consider early-stage Tuberculosis or Bronchitis. Follow-up in 2 weeks.',
      severity:    'medium',
      description: 'Cough without fever or chest pain does not fully confirm Tuberculosis. Further investigation is required to rule out other respiratory conditions.'
    },
  
    
    {
      id:          'R006',
      disease:     'Healthy Condition',
      ifPart:      'NOT fever AND NOT cough',
      thenPart:    'Diagnosis: Healthy Condition',
      required:    [],
      notRequired: ['fever', 'cough'],
      treatment:   'No pharmacological treatment required. Advise routine health checkup, balanced diet, regular exercise, and adequate rest.',
      severity:    'low',
      description: 'No fever and no cough. The patient presents no symptom indicators of the diseases covered by this decision tree. General wellness is indicated.'
    }
  ];
  
  /* All symptoms used in the system */
  var SYMPTOMS = [
    { key: 'fever',      label: 'Fever',      icon: '🌡️' },
    { key: 'chills',     label: 'Chills',     icon: '🥶' },
    { key: 'headache',   label: 'Headache',   icon: '🤕' },
    { key: 'cough',      label: 'Cough',      icon: '😮‍💨' },
    { key: 'chest pain', label: 'Chest Pain', icon: '💔' }
  ];
  
  
  
  
  var workingMemory = {};   // symptom key → true
  var diagResults   = [];   // fired rules after inference
  var inferLog      = [];   // step-by-step log entries
  var chainMethod   = 'forward';
  
  
  
  
  window.onload = function () {
    // Set today's date as default
    var today = new Date().toISOString().slice(0, 10);
    document.getElementById('p-date').value = today;
  
    // Render static sections
    renderSymptomList();
    renderKnowledgeBase();
    renderDecisionTree();
    updateStats();
  };
  
  
  function switchTab(btn) {
    var tabId = btn.getAttribute('data-tab');
    document.querySelectorAll('.tab').forEach(function (t) { t.classList.remove('active'); });
    document.querySelectorAll('.nav-item').forEach(function (n) { n.classList.remove('active'); });
    document.getElementById(tabId).classList.add('active');
    btn.classList.add('active');
  }
  
  function switchTabById(tabId) {
    var btn = document.querySelector('[data-tab="' + tabId + '"]');
    if (btn) switchTab(btn);
  }
  
  
  
  
  function renderSymptomList() {
    var el = document.getElementById('symptom-list');
    el.innerHTML = SYMPTOMS.map(function (s) {
      var on = workingMemory[s.key] ? ' on' : '';
      var chk = workingMemory[s.key] ? '✓' : '';
      return '<div class="sym-card' + on + '" onclick="toggleSymptom(\'' + s.key + '\')">'
        + '<span class="sym-box">' + chk + '</span>'
        + '<span>' + s.icon + '&nbsp; ' + s.label + '</span>'
        + '</div>';
    }).join('');
  }
  
  function toggleSymptom(key) {
    if (workingMemory[key]) {
      delete workingMemory[key];
    } else {
      workingMemory[key] = true;
    }
    renderSymptomList();
    renderActiveTags();
    updateStats();
    document.getElementById('btn-diagnose').disabled = (Object.keys(workingMemory).length < 1);
  }
  
  function renderActiveTags() {
    var el   = document.getElementById('active-tags');
    var keys = Object.keys(workingMemory);
    if (!keys.length) {
      el.innerHTML = '<span class="no-tags">No symptoms selected yet</span>';
      return;
    }
    el.innerHTML = keys.map(function (k) {
      var sym = SYMPTOMS.find(function (s) { return s.key === k; });
      var label = sym ? (sym.icon + ' ' + sym.label) : k;
      return '<div class="sym-tag">' + label
        + '<button onclick="toggleSymptom(\'' + k + '\')">×</button></div>';
    }).join('');
  }
  
  function clearAll() {
    workingMemory = {};
    renderSymptomList();
    renderActiveTags();
    updateStats();
    document.getElementById('btn-diagnose').disabled = true;
  }
  
  
  
  
  function setChain(method) {
    chainMethod = method;
    document.getElementById('btn-fwd').classList.toggle('active', method === 'forward');
    document.getElementById('btn-bwd').classList.toggle('active', method === 'backward');
  }
  
  function runDiagnosis() {
    diagResults = [];
    inferLog    = [];
    var time    = new Date().toLocaleTimeString('en', { hour12: false });
  
    /* ── Derive boolean facts from Working Memory ── */
    var hasFever     = !!workingMemory['fever'];
    var hasChills    = !!workingMemory['chills'];
    var hasHeadache  = !!workingMemory['headache'];
    var hasCough     = !!workingMemory['cough'];
    var hasChestPain = !!workingMemory['chest pain'];
  
    if (chainMethod === 'forward') {
      runForwardChaining(time, hasFever, hasChills, hasHeadache, hasCough, hasChestPain);
    } else {
      runBackwardChaining(time, hasFever, hasChills, hasHeadache, hasCough, hasChestPain);
    }
  
    /* Sort fired rules: confirmed first, then by severity */
    var sevOrder = { high: 0, medium: 1, low: 2 };
    diagResults.sort(function (a, b) { return (sevOrder[a.severity] || 2) - (sevOrder[b.severity] || 2); });
  
    updateStats();
    renderResults();
    renderInferenceLog();
    document.getElementById('btn-export').disabled = false;
  
    /* Show result badge */
    var badge = document.getElementById('badge-res');
    badge.style.display = diagResults.length ? '' : 'none';
    badge.textContent   = diagResults.length;
  
    switchTabById('tab-results');
  }
  
  
  
  function runForwardChaining(time, hasFever, hasChills, hasHeadache, hasCough, hasChestPain) {
  
    var matched;
  
    /* ── Evaluate R001: Malaria ── */
    matched = evalRule('R001', [hasFever, hasChills, hasHeadache], []);
    logEntry(time, 'R001', 'Malaria', 'FWD',
      'fever=' + yn(hasFever) + ', chills=' + yn(hasChills) + ', headache=' + yn(hasHeadache),
      matched);
    if (matched) fire('R001', hasFever, hasChills, hasHeadache, hasCough, hasChestPain);
  
    /* ── Evaluate R002: Tuberculosis ── */
    matched = evalRule('R002', [hasCough, hasChestPain], [hasFever]);
    logEntry(time, 'R002', 'Tuberculosis', 'FWD',
      'NOT fever=' + yn(!hasFever) + ', cough=' + yn(hasCough) + ', chest pain=' + yn(hasChestPain),
      matched);
    if (matched) fire('R002', hasFever, hasChills, hasHeadache, hasCough, hasChestPain);
  
    /* ── Evaluate R003: Further Test (chills, no headache) ── */
    matched = evalRule('R003', [hasFever, hasChills], [hasHeadache]);
    logEntry(time, 'R003', 'Further Test Required', 'FWD',
      'fever=' + yn(hasFever) + ', chills=' + yn(hasChills) + ', NOT headache=' + yn(!hasHeadache),
      matched);
    if (matched) fire('R003', hasFever, hasChills, hasHeadache, hasCough, hasChestPain);
  
    /* ── Evaluate R004: Other Disease ── */
    matched = evalRule('R004', [hasFever], [hasChills]);
    logEntry(time, 'R004', 'Other Disease', 'FWD',
      'fever=' + yn(hasFever) + ', NOT chills=' + yn(!hasChills),
      matched);
    if (matched) fire('R004', hasFever, hasChills, hasHeadache, hasCough, hasChestPain);
  
    /* ── Evaluate R005: Need Further Test ── */
    matched = evalRule('R005', [hasCough], [hasFever, hasChestPain]);
    logEntry(time, 'R005', 'Need Further Test', 'FWD',
      'NOT fever=' + yn(!hasFever) + ', cough=' + yn(hasCough) + ', NOT chest pain=' + yn(!hasChestPain),
      matched);
    if (matched) fire('R005', hasFever, hasChills, hasHeadache, hasCough, hasChestPain);
  
    /* ── Evaluate R006: Healthy Condition ── */
    matched = evalRule('R006', [], [hasFever, hasCough]);
    logEntry(time, 'R006', 'Healthy Condition', 'FWD',
      'NOT fever=' + yn(!hasFever) + ', NOT cough=' + yn(!hasCough),
      matched);
    if (matched) fire('R006', hasFever, hasChills, hasHeadache, hasCough, hasChestPain);
  }
  
  /* ── BACKWARD CHAINING ─────────────────────────
     Start by hypothesising each possible disease.
     Then verify whether the patient's facts support
     the disease's required conditions.               */
  
  function runBackwardChaining(time, hasFever, hasChills, hasHeadache, hasCough, hasChestPain) {
  
    var matched;
  
    /* ── Hypothesize R001: Could it be Malaria? ── */
    logEntry(time, 'R001', 'Malaria', 'HYP', 'Hypothesis: Is it Malaria?', false);
    matched = evalRule('R001', [hasFever, hasChills, hasHeadache], []);
    logEntry(time, 'R001', 'Malaria', 'VFY',
      'fever=' + yn(hasFever) + ', chills=' + yn(hasChills) + ', headache=' + yn(hasHeadache),
      matched);
    if (matched) fire('R001', hasFever, hasChills, hasHeadache, hasCough, hasChestPain);
  
    /* ── Hypothesize R002: Could it be Tuberculosis? ── */
    logEntry(time, 'R002', 'Tuberculosis', 'HYP', 'Hypothesis: Is it Tuberculosis?', false);
    matched = evalRule('R002', [hasCough, hasChestPain], [hasFever]);
    logEntry(time, 'R002', 'Tuberculosis', 'VFY',
      'NOT fever=' + yn(!hasFever) + ', cough=' + yn(hasCough) + ', chest pain=' + yn(hasChestPain),
      matched);
    if (matched) fire('R002', hasFever, hasChills, hasHeadache, hasCough, hasChestPain);
  
    /* ── Hypothesize R003: Further Test needed? ── */
    logEntry(time, 'R003', 'Further Test Required', 'HYP', 'Hypothesis: Inconclusive — further test needed?', false);
    matched = evalRule('R003', [hasFever, hasChills], [hasHeadache]);
    logEntry(time, 'R003', 'Further Test Required', 'VFY',
      'fever=' + yn(hasFever) + ', chills=' + yn(hasChills) + ', NOT headache=' + yn(!hasHeadache),
      matched);
    if (matched) fire('R003', hasFever, hasChills, hasHeadache, hasCough, hasChestPain);
  
    /* ── Hypothesize R004: Other Disease? ── */
    logEntry(time, 'R004', 'Other Disease', 'HYP', 'Hypothesis: Is it another disease?', false);
    matched = evalRule('R004', [hasFever], [hasChills]);
    logEntry(time, 'R004', 'Other Disease', 'VFY',
      'fever=' + yn(hasFever) + ', NOT chills=' + yn(!hasChills),
      matched);
    if (matched) fire('R004', hasFever, hasChills, hasHeadache, hasCough, hasChestPain);
  
    /* ── Hypothesize R005: Need further test (respiratory)? ── */
    logEntry(time, 'R005', 'Need Further Test', 'HYP', 'Hypothesis: Respiratory — need further test?', false);
    matched = evalRule('R005', [hasCough], [hasFever, hasChestPain]);
    logEntry(time, 'R005', 'Need Further Test', 'VFY',
      'NOT fever=' + yn(!hasFever) + ', cough=' + yn(hasCough) + ', NOT chest pain=' + yn(!hasChestPain),
      matched);
    if (matched) fire('R005', hasFever, hasChills, hasHeadache, hasCough, hasChestPain);
  
    /* ── Hypothesize R006: Healthy? ── */
    logEntry(time, 'R006', 'Healthy Condition', 'HYP', 'Hypothesis: Is the patient healthy?', false);
    matched = evalRule('R006', [], [hasFever, hasCough]);
    logEntry(time, 'R006', 'Healthy Condition', 'VFY',
      'NOT fever=' + yn(!hasFever) + ', NOT cough=' + yn(!hasCough),
      matched);
    if (matched) fire('R006', hasFever, hasChills, hasHeadache, hasCough, hasChestPain);
  }
  
  /* ── HELPER: evaluate a rule's conditions ──────
     presentMustBeTrue  = array of booleans that must ALL be true
     presentMustBeFalse = array of booleans that must ALL be false */
  function evalRule(ruleId, mustBeTrue, mustBeFalse) {
    var allTrue  = mustBeTrue.every(function (v) { return v === true; });
    var allFalse = mustBeFalse.every(function (v) { return v === false; });
    return allTrue && allFalse;
  }
  
  /* ── HELPER: fire a matched rule ─────────────── */
  function fire(ruleId, hasFever, hasChills, hasHeadache, hasCough, hasChestPain) {
    var rule = KB.find(function (r) { return r.id === ruleId; });
    if (!rule) return;
  
    /* Compute matched symptoms for display */
    var matchedSyms = rule.required.filter(function (s) { return !!workingMemory[s]; });
  
    /* Compute confidence: ratio of matched to total symptoms involved */
    var involved = rule.required.concat(rule.notRequired);
    var score = involved.length > 0
      ? Math.round((matchedSyms.length / involved.length) * 100)
      : 100;
  
    diagResults.push({
      id:             rule.id,
      disease:        rule.disease,
      severity:       rule.severity,
      treatment:      rule.treatment,
      description:    rule.description,
      matchedSymptoms:matchedSyms,
      confidence:     score
    });
  }
  
  /* ── HELPER: add a log entry ─────────────────── */
  function logEntry(time, ruleId, disease, mode, conditions, fired) {
    inferLog.push({
      time: time, ruleId: ruleId, disease: disease,
      mode: mode, conditions: conditions, fired: fired
    });
  }
  
  /* ── HELPER: yes/no label ─────────────────────── */
  function yn(v) { return v ? 'YES' : 'NO'; }
  
  
  /* ══════════════════════════════════════════════
     SECTION 7 — RENDER RESULTS
     ══════════════════════════════════════════════ */
  
  var SEV_CFG = {
    critical: { tag: 'sev-critical', stripe: 'stripe-critical', pct: 'pct-critical', fill: 'fill-critical', label: 'CRITICAL' },
    high:     { tag: 'sev-high',     stripe: 'stripe-high',     pct: 'pct-high',     fill: 'fill-high',     label: 'HIGH'     },
    medium:   { tag: 'sev-medium',   stripe: 'stripe-medium',   pct: 'pct-medium',   fill: 'fill-medium',   label: 'MODERATE' },
    low:      { tag: 'sev-low',      stripe: 'stripe-low',      pct: 'pct-low',      fill: 'fill-low',      label: 'LOW'      }
  };
  
  function renderResults() {
    var el    = document.getElementById('results-area');
    var count = document.getElementById('res-count');
  
    count.textContent = diagResults.length
      ? diagResults.length + ' result' + (diagResults.length > 1 ? 's' : '')
      : '';
  
    if (!diagResults.length) {
      el.innerHTML = '<div class="empty-state">'
        + '<div class="empty-icon">❓</div>'
        + '<p>No rule fired. Try selecting different symptoms.</p>'
        + '</div>';
      return;
    }
  
    var html = '<div class="results-note">'
      + '⚠ These results are generated by the rule-based inference engine. '
      + 'Click any card to expand full details. Always confirm with clinical tests.'
      + '</div>';
  
    diagResults.forEach(function (r, i) {
      var cfg   = SEV_CFG[r.severity] || SEV_CFG.low;
      var pills = r.matchedSymptoms.length
        ? r.matchedSymptoms.map(function (s) {
            return '<span class="data-pill">' + cap(s) + '</span>';
          }).join('')
        : '<span style="color:#cbd5e1">None</span>';
  
      html += '<div class="result-card" onclick="toggleRC(this)">'
  
        // Severity stripe
        + '<div class="rc-stripe ' + cfg.stripe + '"></div>'
  
        // Card header
        + '<div class="rc-head">'
          + '<div class="rc-rank">' + (i + 1) + '</div>'
          + '<div class="rc-info">'
            + '<div class="rc-disease">' + r.disease + '</div>'
            + '<div class="rc-meta">Rule ' + r.id
            + ' &nbsp;·&nbsp; ' + chainMethod.charAt(0).toUpperCase() + chainMethod.slice(1) + ' Chaining'
            + '</div>'
          + '</div>'
          + '<div class="rc-right">'
            + '<span class="sev-tag ' + cfg.tag + '">' + cfg.label + '</span>'
            + '<span class="rc-pct ' + cfg.pct + '">' + r.confidence + '%</span>'
            + '<span class="expand-caret">▼</span>'
          + '</div>'
        + '</div>'
  
        // Confidence bar
        + '<div class="conf-track">'
          + '<div class="conf-fill ' + cfg.fill + '" style="width:' + r.confidence + '%"></div>'
        + '</div>'
  
        // Expandable body
        + '<div class="rc-body">'
          + '<dl class="detail-dl">'
            + '<dt class="dl-key">Description</dt>'
            + '<dd class="dl-val">' + r.description + '</dd>'
  
            + '<dt class="dl-key">Matched Symptoms</dt>'
            + '<dd class="dl-val"><div class="pill-row">' + pills + '</div></dd>'
  
            + '<dt class="dl-key">Recommended Treatment</dt>'
            + '<dd class="dl-val"><strong>' + r.treatment + '</strong></dd>'
  
            + '<dt class="dl-key">Rule Applied</dt>'
            + '<dd class="dl-val" style="font-family:var(--font-mono);font-size:12px;color:var(--teal)">' + r.id + '</dd>'
          + '</dl>'
        + '</div>'
  
      + '</div>';
    });
  
    el.innerHTML = html;
  
    /* Show action buttons */
    document.getElementById('result-actions').style.display = '';
  }
  
  function toggleRC(el) { el.classList.toggle('open'); }
  
  
  /* ══════════════════════════════════════════════
     SECTION 8 — RENDER INFERENCE LOG
     Explanation Module: shows how each rule was
     evaluated step by step
     ══════════════════════════════════════════════ */
  
  function renderInferenceLog() {
    var el = document.getElementById('log-area');
    if (!inferLog.length) {
      el.innerHTML = '<div class="empty-state"><div class="empty-icon">📋</div><p>No log yet.</p></div>';
      return;
    }
  
    var html = '<div style="overflow-x:auto">'
      + '<table class="log-table">'
      + '<thead><tr>'
      + '<th>Time</th>'
      + '<th>Rule ID</th>'
      + '<th>Disease</th>'
      + '<th>Mode</th>'
      + '<th>Conditions Checked</th>'
      + '<th>Result</th>'
      + '</tr></thead>'
      + '<tbody>';
  
    inferLog.forEach(function (e) {
      var chipClass = e.mode === 'FWD' ? 'chip-fwd' : (e.mode === 'HYP' ? 'chip-hyp' : 'chip-vfy');
      var fired     = e.fired ? '<span class="td-hit">✓ FIRED</span>' : '<span class="td-miss">✗ Not fired</span>';
  
      html += '<tr>'
        + '<td>' + e.time + '</td>'
        + '<td class="td-rule">' + e.ruleId + '</td>'
        + '<td>' + e.disease + '</td>'
        + '<td><span class="mode-chip ' + chipClass + '">' + e.mode + '</span></td>'
        + '<td>' + e.conditions + '</td>'
        + '<td>' + fired + '</td>'
        + '</tr>';
    });
  
    html += '</tbody></table></div>';
    el.innerHTML = html;
  }
  
  
  /* ══════════════════════════════════════════════
     SECTION 9 — RENDER KNOWLEDGE BASE
     Displays all 6 IF-THEN production rules
     ══════════════════════════════════════════════ */
  
  function renderKnowledgeBase() {
    var el = document.getElementById('kb-grid');
    el.innerHTML = KB.map(function (r) {
      var cfg = SEV_CFG[r.severity] || SEV_CFG.low;
  
      /* Format the IF-THEN rule with syntax highlighting */
      var tokens = r.ifPart.split(' ').map(function (w) {
        if (w === 'AND' || w === 'NOT') return '<span class="kw">' + w + '</span>';
        return '<span class="sym">' + w + '</span>';
      }).join(' ');
  
      return '<div class="kb-card">'
        + '<div class="kb-id">' + r.id + '</div>'
        + '<div class="kb-disease">' + r.disease + '</div>'
        + '<div class="kb-rule">'
          + '<span class="kw">IF</span>&nbsp;&nbsp; ' + tokens + '<br>'
          + '<span class="kw">THEN</span> ' + r.thenPart
        + '</div>'
        + '<div class="kb-section-label">Treatment</div>'
        + '<div class="kb-treatment">' + r.treatment + '</div>'
        + '<div class="kb-desc">' + r.description + '</div>'
        + '<div class="kb-sev ' + cfg.tag + '">'
          + 'Severity: ' + cfg.label
        + '</div>'
      + '</div>';
    }).join('');
  }
  
  
  /* ══════════════════════════════════════════════
     SECTION 10 — DECISION TREE (SVG)
     Recreates the exact tree from Assignment 3
     ══════════════════════════════════════════════ */
  
  function renderDecisionTree() {
    var el = document.getElementById('tree-box');
    el.innerHTML = buildTreeSVG();
  }
  
  function buildTreeSVG() {
    /* Node colours */
    var Q_BG     = '#2a6496';  /* Question nodes */
    var Q_TXT    = '#ffffff';
    var H_BG     = '#ea580c';  /* High severity */
    var H_TXT    = '#ffffff';
    var M_BG     = '#d97706';  /* Medium/inconclusive */
    var M_TXT    = '#ffffff';
    var OK_BG    = '#16a34a';  /* Healthy */
    var OK_TXT   = '#ffffff';
    var LINE_CLR = '#94a3b8';
  
    var svg = '<svg viewBox="0 0 800 490" xmlns="http://www.w3.org/2000/svg"'
      + ' style="width:100%;max-width:800px;min-height:260px">'
  
      /* Arrow marker */
      + '<defs>'
      + '<marker id="arrowhead" markerWidth="8" markerHeight="6"'
      +   ' refX="7" refY="3" orient="auto">'
      + '<polygon points="0 0, 8 3, 0 6" fill="' + LINE_CLR + '"/>'
      + '</marker>'
      + '</defs>'
  
      /* ── LINES ── */
      + lines(LINE_CLR, [
          /* Root → Yes / No */
          [400, 50,  220, 110],
          [400, 50,  580, 110],
          /* Chills? → Yes / No */
          [220, 148, 130, 200],
          [220, 148, 310, 200],
          /* Cough? → Yes / No */
          [580, 148, 490, 200],
          [580, 148, 670, 200],
          /* Headache? → Yes / No */
          [130, 238, 75,  295],
          [130, 238, 185, 295],
          /* Chest pain? → Yes / No */
          [490, 238, 430, 295],
          [490, 238, 550, 295],
          /* Yes (Headache) → Malaria */
          [75,  333, 75,  390],
          /* No (Headache)  → Further test */
          [185, 333, 185, 390],
          /* Yes (Chest)    → Tuberculosis */
          [430, 333, 430, 390],
          /* No (Chest)     → Need further */
          [550, 333, 550, 390]
        ])
  
      /* ── YES / NO LABELS ── */
      + yesNoLabels([
          [310,  96, 'Yes'], [490,  96, 'No'],
          [155, 185, 'Yes'], [270, 185, 'No'],
          [515, 185, 'Yes'], [638, 185, 'No'],
          [88,  275, 'Yes'], [160, 275, 'No'],
          [447, 275, 'Yes'], [520, 275, 'No']
        ])
  
      /* ── QUESTION NODES ── */
      + qBox(340, 14, 120, 36, 'Fever?',      Q_BG, Q_TXT)
      + qBox(160, 110, 120, 38, 'Chills?',    Q_BG, Q_TXT)
      + qBox(520, 110, 120, 38, 'Cough?',     Q_BG, Q_TXT)
      + qBox(70,  200, 120, 38, 'HeadAche?',  Q_BG, Q_TXT)
      + qBox(430, 200, 120, 38, 'Chest pain?',Q_BG, Q_TXT)
  
      /* ── YES / NO BRANCH BOXES (level 3) ── */
      + qBox(45,  295, 60, 36, 'Yes',  Q_BG, Q_TXT)
      + qBox(155, 295, 60, 36, 'No',   Q_BG, Q_TXT)
      + qBox(400, 295, 60, 36, 'Yes',  Q_BG, Q_TXT)
      + qBox(520, 295, 60, 36, 'No',   Q_BG, Q_TXT)
  
      /* ── LEVEL 2 OUTCOMES ── */
      + qBox(250, 200, 110, 40, 'Other\nDisease', M_BG, M_TXT)
      + qBox(620, 200, 110, 40, 'Healthy\ncondition', OK_BG, OK_TXT)
  
      /* ── LEAF OUTCOMES ── */
      + qBox(30,  390, 90, 40,  'Malaria',           H_BG,  H_TXT)
      + qBox(140, 390, 95, 40,  'Further\ntest',     M_BG,  M_TXT)
      + qBox(385, 390, 95, 40,  'Tuberculosis',      H_BG,  H_TXT)
      + qBox(505, 390, 95, 40,  'Need\nfurther test',M_BG,  M_TXT)
  
      + '</svg>';
  
    return svg;
  }
  
  /* Draw a rounded rectangle node with label */
  function qBox(x, y, w, h, label, bg, fg) {
    var cx = x + w / 2;
    var rows = label.split('\n');
    var totalH = rows.length * 15;
    var startY = y + (h - totalH) / 2 + 12;
    var texts = rows.map(function (row, i) {
      return '<text x="' + cx + '" y="' + (startY + i * 15) + '"'
        + ' text-anchor="middle" font-size="12" fill="' + fg + '"'
        + ' font-family="Outfit,sans-serif" font-weight="600">' + row + '</text>';
    }).join('');
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h
      + '" rx="5" fill="' + bg + '"/>' + texts;
  }
  
  /* Draw connector lines with arrowheads */
  function lines(color, pairs) {
    return pairs.map(function (p) {
      return '<line x1="' + p[0] + '" y1="' + p[1] + '" x2="' + p[2] + '" y2="' + p[3] + '"'
        + ' stroke="' + color + '" stroke-width="1.5" marker-end="url(#arrowhead)"/>';
    }).join('');
  }
  
  /* Draw Yes/No labels at branch points */
  function yesNoLabels(pairs) {
    return pairs.map(function (p) {
      return '<text x="' + p[0] + '" y="' + p[1] + '"'
        + ' text-anchor="middle" font-size="11" fill="#64748b"'
        + ' font-family="Outfit,sans-serif">' + p[2] + '</text>';
    }).join('');
  }
  
  
  /* ══════════════════════════════════════════════
     SECTION 11 — STATS & UTILITIES
     ══════════════════════════════════════════════ */
  
  function updateStats() {
    document.getElementById('st-rules').textContent = KB.length;
    document.getElementById('st-syms').textContent  = SYMPTOMS.length;
    document.getElementById('st-sel').textContent   = Object.keys(workingMemory).length;
    document.getElementById('st-res').textContent   = diagResults.length;
  }
  
  function cap(s) {
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  
  function fullReset() {
    workingMemory = {}; diagResults = []; inferLog = [];
    renderSymptomList(); renderActiveTags(); updateStats();
    document.getElementById('btn-diagnose').disabled = true;
    document.getElementById('btn-export').disabled   = true;
    document.getElementById('results-area').innerHTML =
      '<div class="empty-state"><div class="empty-icon">🔬</div>'
      + '<p>Run the diagnosis engine to see results here</p></div>';
    document.getElementById('log-area').innerHTML =
      '<div class="empty-state"><div class="empty-icon">📋</div>'
      + '<p>No inference log yet — run a diagnosis first</p></div>';
    document.getElementById('res-count').textContent = '';
    var badge = document.getElementById('badge-res');
    badge.style.display = 'none';
    ['p-name','p-id','p-age','p-weight','p-allergies','p-notes'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.value = '';
    });
    ['p-gender','p-blood'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.value = '';
    });
    document.getElementById('p-date').value = new Date().toISOString().slice(0, 10);
    switchTabById('tab-patient');
  }
  
  
  /* ══════════════════════════════════════════════
     SECTION 12 — EXPORT REPORT (HTML → Print PDF)
     ══════════════════════════════════════════════ */
  
  function exportReport() {
    var name      = document.getElementById('p-name').value      || 'Unknown Patient';
    var pid       = document.getElementById('p-id').value        || 'N/A';
    var age       = document.getElementById('p-age').value       || 'N/A';
    var gender    = document.getElementById('p-gender').value    || 'N/A';
    var weight    = document.getElementById('p-weight').value    || 'N/A';
    var blood     = document.getElementById('p-blood').value     || 'N/A';
    var allergies = document.getElementById('p-allergies').value || 'None';
    var date      = document.getElementById('p-date').value      || new Date().toISOString().slice(0,10);
    var notes     = document.getElementById('p-notes').value     || 'None';
    var now       = new Date().toLocaleString('en-KE');
    var symList   = SYMPTOMS.filter(function (s) { return workingMemory[s.key]; })
                             .map(function (s) { return s.label; }).join(', ') || 'None selected';
  
    var sevColors = { critical:'#dc2626', high:'#ea580c', medium:'#d97706', low:'#16a34a' };
  
    var cards = diagResults.map(function (r, i) {
      var col = sevColors[r.severity] || '#64748b';
      var SEV_LABELS = { critical:'CRITICAL', high:'HIGH', medium:'MODERATE', low:'LOW' };
      return '<div style="border:1px solid #e2e8f0;border-radius:8px;margin-bottom:14px;overflow:hidden;box-shadow:0 1px 4px rgba(0,0,0,0.06)">'
        + '<div style="height:4px;background:' + col + '"></div>'
        + '<div style="padding:16px 18px">'
        + '<div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:10px">'
        + '<div><div style="font-size:16px;font-weight:700;color:#0f2d4a">' + (i+1) + '. ' + r.disease + '</div>'
        + '<div style="font-size:11px;color:#64748b;margin-top:2px">Rule ' + r.id + ' &nbsp;|&nbsp; '
        + (chainMethod === 'forward' ? 'Forward' : 'Backward') + ' Chaining</div></div>'
        + '<div style="display:flex;align-items:center;gap:10px">'
        + '<span style="padding:3px 10px;border-radius:12px;font-size:10px;font-weight:700;background:' + col + '20;color:' + col + ';border:1px solid ' + col + '">' + (SEV_LABELS[r.severity]||'') + '</span>'
        + '<span style="font-size:20px;font-weight:800;color:' + col + '">' + r.confidence + '%</span>'
        + '</div></div>'
        + '<div style="height:4px;background:#e2e8f0;border-radius:2px;margin-bottom:12px">'
        + '<div style="height:100%;width:' + r.confidence + '%;background:' + col + ';border-radius:2px"></div></div>'
        + '<table style="width:100%;font-size:13px;border-collapse:collapse">'
        + '<tr><td style="width:140px;padding:5px 0;font-size:10px;font-weight:700;color:#64748b;text-transform:uppercase;letter-spacing:.5px;vertical-align:top">Description</td>'
        + '<td style="padding:5px 0;color:#334155">' + r.description + '</td></tr>'
        + '<tr><td style="padding:5px 0;font-size:10px;font-weight:700;color:#64748b;text-transform:uppercase;letter-spacing:.5px;vertical-align:top">Matched Symptoms</td>'
        + '<td style="padding:5px 0;color:#334155">' + (r.matchedSymptoms.map(cap).join(', ') || 'None') + '</td></tr>'
        + '<tr><td style="padding:5px 0;font-size:10px;font-weight:700;color:#64748b;text-transform:uppercase;letter-spacing:.5px;vertical-align:top">Treatment</td>'
        + '<td style="padding:5px 0;color:#0f2d4a;font-weight:600">' + r.treatment + '</td></tr>'
        + '</table></div></div>';
    }).join('');
  
    var logRows = inferLog.map(function (e) {
      return '<tr style="border-bottom:1px solid #f1f5f9">'
        + '<td style="padding:6px 10px;font-size:11px;color:#64748b">' + e.time + '</td>'
        + '<td style="padding:6px 10px;font-weight:700;color:#0891b2">' + e.ruleId + '</td>'
        + '<td style="padding:6px 10px">' + e.disease + '</td>'
        + '<td style="padding:6px 10px"><span style="padding:2px 7px;border-radius:4px;font-size:10px;font-weight:700;background:' + (e.mode==='FWD'?'#e0f2fe':e.mode==='HYP'?'#faf5ff':'#f0fdf4') + ';color:' + (e.mode==='FWD'?'#0891b2':e.mode==='HYP'?'#7c3aed':'#16a34a') + '">' + e.mode + '</span></td>'
        + '<td style="padding:6px 10px;font-size:11px;color:#475569">' + e.conditions + '</td>'
        + '<td style="padding:6px 10px;font-weight:700;color:' + (e.fired ? '#16a34a' : '#cbd5e1') + '">' + (e.fired ? '✓ FIRED' : '✗ Miss') + '</td>'
        + '</tr>';
    }).join('');
  
    var html = '<!DOCTYPE html><html><head><meta charset="UTF-8">'
      + '<title>RBMDES Report — ' + name + '</title>'
      + '<style>'
      + '@import url("https://fonts.googleapis.com/css2?family=Outfit:wght@400;600;700;800&display=swap");'
      + 'body{font-family:Outfit,sans-serif;max-width:900px;margin:0 auto;padding:32px;color:#1e293b;background:#fff}'
      + 'h1{font-size:22px;font-weight:800;color:#0f2d4a;margin:0}'
      + 'h2{font-size:12px;font-weight:700;color:#64748b;text-transform:uppercase;letter-spacing:1px;'
      +    'border-bottom:1px solid #e2e8f0;padding-bottom:7px;margin:24px 0 14px}'
      + '.header-bar{border-bottom:3px solid #2a6496;padding-bottom:16px;margin-bottom:24px}'
      + '.meta{font-size:12px;color:#64748b;margin-top:5px}'
      + '.info-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}'
      + '.info-box label{font-size:10px;font-weight:700;color:#94a3b8;text-transform:uppercase;letter-spacing:.5px;display:block}'
      + '.info-box span{font-size:14px;font-weight:600;color:#1e293b}'
      + '.sym-chip{display:inline-block;padding:3px 10px;background:#e0f2fe;border:1px solid #bae6fd;border-radius:12px;font-size:12px;font-weight:500;color:#0369a1;margin:2px}'
      + '.disclaimer{background:#fffbeb;border:1px solid #fde68a;border-radius:8px;padding:14px 16px;font-size:12px;color:#92400e;margin-top:24px}'
      + 'table.log{width:100%;border-collapse:collapse;font-size:12px}'
      + 'table.log th{padding:8px 10px;background:#0f2d4a;color:rgba(255,255,255,.7);font-size:10px;text-align:left;text-transform:uppercase;letter-spacing:.5px}'
      + '</style></head><body>'
  
      + '<div class="header-bar">'
      + '<div style="display:flex;align-items:center;gap:12px">'
      + '<div style="width:44px;height:44px;background:#2a6496;border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:22px">🏥</div>'
      + '<div><h1>RBMDES — Diagnostic Report</h1>'
      + '<p class="meta">Rule-Based Medical Diagnostic Expert System &nbsp;·&nbsp; KCA University &nbsp;·&nbsp; Expert Systems CAT 1</p>'
      + '</div></div>'
      + '<p style="font-size:11px;color:#94a3b8;margin-top:10px">Generated: ' + now + ' &nbsp;|&nbsp; Inference: '
      + (chainMethod === 'forward' ? 'Forward' : 'Backward') + ' Chaining</p>'
      + '</div>'
  
      + '<h2>Patient Information</h2>'
      + '<div class="info-grid">'
      + infoBox('Full Name', name) + infoBox('Patient ID', pid) + infoBox('Date of Visit', date)
      + infoBox('Age', age) + infoBox('Gender', gender) + infoBox('Weight', weight + ' kg')
      + infoBox('Blood Type', blood) + infoBox('Allergies', allergies)
      + '</div>'
      + (notes && notes !== 'None' ? '<p style="font-size:12px;color:#64748b;margin-top:12px"><strong>Clinical Notes:</strong> ' + notes + '</p>' : '')
  
      + '<h2>Presenting Symptoms (' + Object.keys(workingMemory).length + ')</h2>'
      + '<div>' + SYMPTOMS.filter(function(s){return workingMemory[s.key];}).map(function(s){
          return '<span class="sym-chip">' + s.icon + ' ' + s.label + '</span>';
        }).join('') + '</div>'
  
      + '<h2>Diagnostic Results (' + diagResults.length + ' match' + (diagResults.length!==1?'es':'') + ')</h2>'
      + (cards || '<p style="color:#cbd5e1;font-style:italic">No rule fired.</p>')
  
      + '<h2>Inference Engine Log</h2>'
      + '<table class="log"><thead><tr>'
      + '<th>Time</th><th>Rule</th><th>Disease</th><th>Mode</th><th>Conditions</th><th>Result</th>'
      + '</tr></thead><tbody>' + logRows + '</tbody></table>'
  
      + '<div class="disclaimer">'
      + '<strong>⚠ Clinical Disclaimer:</strong> This report is generated by a rule-based expert system '
      + 'for clinical decision support purposes only. It does not constitute a professional medical diagnosis '
      + 'and must not replace clinical judgment, laboratory tests, or specialist consultation. '
      + 'Always verify findings with a qualified healthcare professional.'
      + '</div>'
      + '</body></html>';
  
    var blob = new Blob([html], { type: 'text/html' });
    var url  = URL.createObjectURL(blob);
    var a    = document.createElement('a');
    a.href     = url;
    a.download = 'RBMDES_Report_' + name.replace(/\s+/g,'_') + '_' + date + '.html';
    a.click();
    URL.revokeObjectURL(url);
  }
  
  function infoBox(label, val) {
    return '<div class="info-box"><label>' + label + '</label><span>' + (val||'N/A') + '</span></div>';
  }