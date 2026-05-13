let priority = 'medium';
let selectedFiles = [];
let activeBugId = null;
let sseConnection = null;
let projects = [];

async function loadProjects() {
  projects = await fetch('/api/projects').then(r => r.json());
  const sel = document.getElementById('f-project');
  if (projects.length === 0) {
    sel.innerHTML = '<option value="">No projects found nearby</option>';
    return;
  }
  sel.innerHTML = '<option value="">— select project —</option>' +
    projects.map(p => {
      const tags = [p.hasGit ? 'git' : '', p.hasClaudeMd ? 'CLAUDE.md' : '', p.hasPkg ? 'npm' : '']
        .filter(Boolean).join(' · ');
      return `<option value="${esc(p.name)}">${esc(p.name)}${tags ? '  [' + tags + ']' : ''}</option>`;
    }).join('');

  if (projects.length === 1) sel.value = projects[0].name;
}

function setPriority(p) {
  priority = p;
  document.querySelectorAll('.priority-btn').forEach(b => b.classList.toggle('active', b.dataset.p === p));
}

function onFilesChange(files) {
  selectedFiles = Array.from(files);
  const grid = document.getElementById('preview-grid');
  grid.innerHTML = '';
  selectedFiles.forEach(f => {
    const img = document.createElement('img');
    img.className = 'preview-thumb';
    img.src = URL.createObjectURL(f);
    grid.appendChild(img);
  });
}

// Drag & drop
const dz = document.getElementById('drop-zone');
dz.addEventListener('dragover', e => { e.preventDefault(); dz.classList.add('drag-over'); });
dz.addEventListener('dragleave', () => dz.classList.remove('drag-over'));
dz.addEventListener('drop', e => {
  e.preventDefault();
  dz.classList.remove('drag-over');
  onFilesChange(e.dataTransfer.files);
  document.getElementById('f-files').files = e.dataTransfer.files;
});

async function submitBug() {
  const title = document.getElementById('f-title').value.trim();
  if (!title) { document.getElementById('f-title').focus(); return; }

  const projectVal = document.getElementById('f-project').value;
  if (!projectVal) { document.getElementById('f-project').focus(); return; }

  const btn = document.getElementById('btn-submit');
  btn.disabled = true;
  btn.textContent = 'Saving...';

  const fd = new FormData();
  fd.append('title', title);
  fd.append('description', document.getElementById('f-desc').value.trim());
  fd.append('url', document.getElementById('f-url').value.trim());
  fd.append('priority', priority);
  fd.append('project', projectVal);
  selectedFiles.forEach(f => fd.append('screenshots', f));

  try {
    const r = await fetch('/api/bugs', { method: 'POST', body: fd });
    const data = await r.json();
    document.getElementById('f-title').value = '';
    document.getElementById('f-desc').value = '';
    document.getElementById('f-url').value = '';
    selectedFiles = [];
    document.getElementById('preview-grid').innerHTML = '';
    setPriority('medium');
    await loadBugs();
    selectBug(data.id);
  } catch (e) {
    alert('Error: ' + e.message);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Submit bug';
  }
}

async function loadBugs() {
  const bugs = await fetch('/api/bugs').then(r => r.json());
  const list = document.getElementById('bug-list');
  list.innerHTML = '';
  if (bugs.length === 0) {
    list.innerHTML = '<div style="font-size:12px;color:var(--text3);text-align:center;padding:20px;font-family:var(--mono)">no bugs yet</div>';
    return;
  }
  bugs.forEach(bug => {
    const card = document.createElement('div');
    card.className = `bug-card${activeBugId === bug.id ? ' active' : ''}`;
    card.id = `card-${bug.id}`;
    card.onclick = () => selectBug(bug.id);
    const ts = new Date(bug.createdAt).toLocaleTimeString('ru', { hour: '2-digit', minute: '2-digit' });
    card.innerHTML = `
      <div class="bug-card-title">${esc(bug.title)}</div>
      <div class="bug-card-meta">
        <span class="badge badge-${bug.status}">${bug.status}</span>
        <span class="badge badge-${bug.priority}">${bug.priority}</span>
        ${bug.project ? `<span style="font-family:var(--mono);font-size:10px;color:var(--text3)">${esc(bug.project)}</span>` : ''}
        <span class="bug-ts">${ts}</span>
      </div>`;
    list.appendChild(card);
  });
}

async function selectBug(id) {
  activeBugId = id;
  document.querySelectorAll('.bug-card').forEach(c => c.classList.toggle('active', c.id === `card-${id}`));
  const bug = await fetch(`/api/bugs/${id}`).then(r => r.json());
  renderDetail(bug);
}

function renderDetail(bug) {
  const main = document.getElementById('main');
  const canRun = bug.status === 'pending' || bug.status === 'error';
  const isRunning = bug.status === 'running';

  const screenshotsHtml = bug.screenshots.length
    ? `<div><div class="section-label">Screenshots</div>
       <div class="screenshots-grid">${bug.screenshots.map(s =>
         `<img src="${s.url}" alt="${esc(s.originalName)}" onclick="window.open(this.src)">`
       ).join('')}</div></div>`
    : '';

  const logHtml = (bug.log && bug.log.length) || isRunning
    ? `<div class="log-section">
        <div class="section-label">Agent log</div>
        <div class="log-box" id="log-box">${renderLog(bug.log)}${isRunning ? '<span class="log-cursor"></span>' : ''}</div>
       </div>`
    : '';

  main.innerHTML = `
    <div class="bug-detail">
      <div class="detail-header">
        <div class="detail-title">${esc(bug.title)}</div>
        <button class="btn-run" id="btn-run" onclick="runAgent('${bug.id}')" ${canRun ? '' : 'disabled'}>
          ${isRunning ? '⟳ running...' : '▶ run agent'}
        </button>
      </div>
      <div class="detail-meta">
        <span class="badge badge-${bug.status}">${bug.status}</span>
        <span class="badge badge-${bug.priority}">${bug.priority}</span>
        <span class="meta-chip">${new Date(bug.createdAt).toLocaleString('ru')}</span>
        ${bug.project ? `<span class="meta-chip" style="color:var(--accent)">⌥ ${esc(bug.project)}</span>` : ''}
        ${bug.url ? `<span class="meta-chip">↗ ${esc(bug.url)}</span>` : ''}
      </div>
      <div class="detail-body">
        ${bug.description ? `<div><div class="section-label">Description</div><div class="description-text">${esc(bug.description)}</div></div>` : ''}
        ${screenshotsHtml}
        ${logHtml}
      </div>
    </div>`;

  if (isRunning) connectSSE(bug.id);
  scrollLogToBottom();
}

function renderLog(log) {
  if (!log || !log.length) return '';
  return log.map(l => `<span class="log-line-${l.type}">${esc(l.text)}</span>`).join('');
}

async function runAgent(id) {
  document.getElementById('btn-run').disabled = true;
  document.getElementById('btn-run').textContent = '⟳ running...';

  await fetch(`/api/bugs/${id}/run`, { method: 'POST' });

  const bug = await fetch(`/api/bugs/${id}`).then(r => r.json());
  renderDetail(bug);
  await loadBugs();
  connectSSE(id);
}

function connectSSE(bugId) {
  if (sseConnection) { sseConnection.close(); sseConnection = null; }

  const es = new EventSource(`/api/log/${bugId}`);
  sseConnection = es;

  const logBox = () => document.getElementById('log-box');

  es.onmessage = async e => {
    const { type, text } = JSON.parse(e.data);
    const box = logBox();
    if (!box) return;

    const cursor = box.querySelector('.log-cursor');
    if (cursor) cursor.remove();

    const span = document.createElement('span');
    span.className = `log-line-${type}`;
    span.textContent = text;
    box.appendChild(span);

    if (type === 'done' || type === 'error') {
      es.close();
      sseConnection = null;
      await loadBugs();
      const bug = await fetch(`/api/bugs/${bugId}`).then(r => r.json());
      const btn = document.getElementById('btn-run');
      if (btn) { btn.disabled = false; btn.textContent = '▶ run agent'; }
      const badge = document.querySelector('.detail-meta .badge:first-child');
      if (badge) { badge.className = `badge badge-${bug.status}`; badge.textContent = bug.status; }
    } else {
      const cur = document.createElement('span');
      cur.className = 'log-cursor';
      box.appendChild(cur);
    }

    scrollLogToBottom();
  };

  es.onerror = () => { es.close(); sseConnection = null; };
}

function scrollLogToBottom() {
  const box = document.getElementById('log-box');
  if (box) box.scrollTop = box.scrollHeight;
}

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

loadProjects();
loadBugs();
setInterval(loadBugs, 10000);
