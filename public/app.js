const edgesInput = document.getElementById('edgesInput');
const submitBtn = document.getElementById('submitBtn');
const sampleBtn = document.getElementById('sampleBtn');
const statusText = document.getElementById('statusText');
const errorText = document.getElementById('errorText');
const resultPanel = document.getElementById('resultPanel');
const metaGrid = document.getElementById('metaGrid');
const hierarchiesGrid = document.getElementById('hierarchiesGrid');
const jsonOutput = document.getElementById('jsonOutput');

const sample = [
  'A->B', 'A->C', 'B->D', 'C->E', 'E->F',
  'X->Y', 'Y->Z', 'Z->X',
  'P->Q', 'Q->R',
  'G->H', 'G->H', 'G->I',
  'hello', '1->2', 'A->'
];

sampleBtn.addEventListener('click', () => {
  edgesInput.value = sample.join(', ');
});

submitBtn.addEventListener('click', async () => {
  errorText.textContent = '';
  statusText.textContent = 'Sending request...';
  submitBtn.disabled = true;

  try {
    const data = parseInput(edgesInput.value);
    const res = await fetch('/bfhl', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data }),
    });

    const payload = await res.json();
    if (!res.ok) {
      throw new Error(payload.error || 'Request failed.');
    }

    renderResult(payload);
    statusText.textContent = 'Analysis complete.';
  } catch (err) {
    statusText.textContent = '';
    errorText.textContent = err.message || 'Unexpected error.';
    resultPanel.classList.add('hidden');
  } finally {
    submitBtn.disabled = false;
  }
});

function parseInput(text) {
  const trimmed = text.trim();

  if (!trimmed) {
    return [];
  }

  if (trimmed.startsWith('[')) {
    const parsed = JSON.parse(trimmed);
    if (!Array.isArray(parsed)) {
      throw new Error('If using JSON, provide an array of strings.');
    }
    return parsed.map((v) => String(v));
  }

  return trimmed
    .split(/[\n,]+/)
    .map((x) => x.trim())
    .filter((x) => x.length > 0);
}

function renderResult(payload) {
  resultPanel.classList.remove('hidden');

  metaGrid.innerHTML = '';
  addMeta('User ID', payload.user_id);
  addMeta('Email', payload.email_id);
  addMeta('Roll Number', payload.college_roll_number);
  addMeta('Total Trees', payload.summary?.total_trees ?? 0);
  addMeta('Total Cycles', payload.summary?.total_cycles ?? 0);
  addMeta('Largest Tree Root', payload.summary?.largest_tree_root || '-');

  hierarchiesGrid.innerHTML = '';
  const hierarchies = Array.isArray(payload.hierarchies) ? payload.hierarchies : [];

  for (const item of hierarchies) {
    const card = document.createElement('article');
    card.className = 'h-card';

    const title = document.createElement('h4');
    title.className = 'h-title';
    title.textContent = `Root: ${item.root}`;

    if (item.has_cycle) {
      const tag = document.createElement('span');
      tag.className = 'tag cycle';
      tag.textContent = 'Cycle detected';
      title.appendChild(tag);
    } else if (typeof item.depth === 'number') {
      const tag = document.createElement('span');
      tag.className = 'tag depth';
      tag.textContent = `Depth ${item.depth}`;
      title.appendChild(tag);
    }

    card.appendChild(title);

    if (item.has_cycle) {
      const p = document.createElement('p');
      p.textContent = 'Tree omitted as per challenge rule for cyclic groups.';
      card.appendChild(p);
    } else {
      const treeRoot = document.createElement('div');
      treeRoot.appendChild(renderTree(item.tree));
      card.appendChild(treeRoot);
    }

    hierarchiesGrid.appendChild(card);
  }

  const invalidEntries = Array.isArray(payload.invalid_entries) ? payload.invalid_entries : [];
  const duplicateEdges = Array.isArray(payload.duplicate_edges) ? payload.duplicate_edges : [];

  if (invalidEntries.length > 0 || duplicateEdges.length > 0) {
    const notes = document.createElement('article');
    notes.className = 'h-card';

    const title = document.createElement('h4');
    title.className = 'h-title';
    title.textContent = 'Validation Notes';
    notes.appendChild(title);

    if (invalidEntries.length > 0) {
      const p = document.createElement('p');
      p.textContent = `Invalid entries: ${invalidEntries.join(', ')}`;
      notes.appendChild(p);
    }

    if (duplicateEdges.length > 0) {
      const p = document.createElement('p');
      p.textContent = `Duplicate edges: ${duplicateEdges.join(', ')}`;
      notes.appendChild(p);
    }

    hierarchiesGrid.appendChild(notes);
  }

  jsonOutput.textContent = JSON.stringify(payload, null, 2);
}

function addMeta(label, value) {
  const item = document.createElement('div');
  item.className = 'meta-item';

  const l = document.createElement('div');
  l.className = 'label';
  l.textContent = label;

  const v = document.createElement('div');
  v.className = 'value';
  v.textContent = value;

  item.appendChild(l);
  item.appendChild(v);
  metaGrid.appendChild(item);
}

function renderTree(treeObj) {
  const ul = document.createElement('ul');
  ul.className = 'tree';

  for (const key of Object.keys(treeObj || {})) {
    const li = document.createElement('li');
    li.textContent = key;

    const children = treeObj[key];
    const childKeys = Object.keys(children || {});
    if (childKeys.length > 0) {
      li.appendChild(renderTree(children));
    }

    ul.appendChild(li);
  }

  return ul;
}
