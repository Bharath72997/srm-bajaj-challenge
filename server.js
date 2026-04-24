const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

const USER_FULLNAME = process.env.USER_FULLNAME || 'yourname';
const USER_DOB_DDMMYYYY = process.env.USER_DOB_DDMMYYYY || '01012000';
const EMAIL_ID = process.env.EMAIL_ID || 'you@college.edu';
const COLLEGE_ROLL_NUMBER = process.env.COLLEGE_ROLL_NUMBER || 'YOUR_ROLL_NUMBER';

app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));

function toUserId(fullname, dob) {
  const normalizedDob = String(dob).replace(/\D/g, '');
  return `${String(fullname).toLowerCase().replace(/\s+/g, '')}_${normalizedDob}`;
}

function buildTree(root, childrenMap) {
  const visited = new Set();

  function dfs(node) {
    visited.add(node);
    const branch = {};
    const children = Array.from(childrenMap.get(node) || []).sort();

    for (const child of children) {
      branch[child] = dfs(child);
    }

    return branch;
  }

  const tree = {};
  tree[root] = dfs(root);
  return tree;
}

function getDepth(root, childrenMap) {
  function dfs(node) {
    const children = Array.from(childrenMap.get(node) || []);
    if (children.length === 0) {
      return 1;
    }

    let best = 0;
    for (const child of children) {
      best = Math.max(best, dfs(child));
    }

    return best + 1;
  }

  return dfs(root);
}

function hasCycleInComponent(componentNodes, childrenMap) {
  const state = new Map();

  function dfs(node) {
    state.set(node, 1);
    for (const child of childrenMap.get(node) || []) {
      if (!componentNodes.has(child)) {
        continue;
      }
      const childState = state.get(child) || 0;
      if (childState === 1) {
        return true;
      }
      if (childState === 0 && dfs(child)) {
        return true;
      }
    }
    state.set(node, 2);
    return false;
  }

  for (const node of componentNodes) {
    if ((state.get(node) || 0) === 0) {
      if (dfs(node)) {
        return true;
      }
    }
  }

  return false;
}

function processData(entries) {
  const invalid_entries = [];
  const duplicate_edges = [];

  const seenEdges = new Set();
  const duplicateEdgeSet = new Set();
  const childOwner = new Map();
  const selectedEdges = [];

  const nodeFirstSeen = new Map();
  let orderCounter = 0;

  for (const raw of entries) {
    const value = String(raw ?? '').trim();

    if (!/^[A-Z]->[A-Z]$/.test(value)) {
      invalid_entries.push(value);
      continue;
    }

    const [parent, child] = value.split('->');

    if (parent === child) {
      invalid_entries.push(value);
      continue;
    }

    if (seenEdges.has(value)) {
      if (!duplicateEdgeSet.has(value)) {
        duplicateEdgeSet.add(value);
        duplicate_edges.push(value);
      }
      continue;
    }
    seenEdges.add(value);

    if (!nodeFirstSeen.has(parent)) {
      nodeFirstSeen.set(parent, orderCounter++);
    }
    if (!nodeFirstSeen.has(child)) {
      nodeFirstSeen.set(child, orderCounter++);
    }

    if (childOwner.has(child)) {
      continue;
    }

    childOwner.set(child, parent);
    selectedEdges.push([parent, child]);
  }

  const allNodes = new Set();
  const childrenMap = new Map();
  const indegree = new Map();

  for (const [parent, child] of selectedEdges) {
    allNodes.add(parent);
    allNodes.add(child);

    if (!childrenMap.has(parent)) {
      childrenMap.set(parent, new Set());
    }
    if (!childrenMap.has(child)) {
      childrenMap.set(child, new Set());
    }

    childrenMap.get(parent).add(child);
    indegree.set(child, (indegree.get(child) || 0) + 1);
    if (!indegree.has(parent)) {
      indegree.set(parent, indegree.get(parent) || 0);
    }
  }

  const undirected = new Map();
  for (const node of allNodes) {
    undirected.set(node, new Set());
  }
  for (const [u, v] of selectedEdges) {
    undirected.get(u).add(v);
    undirected.get(v).add(u);
  }

  const visited = new Set();
  const components = [];

  const sortedNodes = Array.from(allNodes).sort((a, b) => {
    return (nodeFirstSeen.get(a) ?? Number.MAX_SAFE_INTEGER) - (nodeFirstSeen.get(b) ?? Number.MAX_SAFE_INTEGER);
  });

  for (const node of sortedNodes) {
    if (visited.has(node)) {
      continue;
    }

    const stack = [node];
    const component = new Set();
    visited.add(node);

    while (stack.length > 0) {
      const curr = stack.pop();
      component.add(curr);
      for (const next of undirected.get(curr) || []) {
        if (!visited.has(next)) {
          visited.add(next);
          stack.push(next);
        }
      }
    }

    components.push(component);
  }

  const hierarchies = [];
  let total_trees = 0;
  let total_cycles = 0;
  let largest_tree_root = '';
  let largestDepth = -1;

  components.sort((a, b) => {
    const aOrder = Math.min(...Array.from(a).map((n) => nodeFirstSeen.get(n) ?? Number.MAX_SAFE_INTEGER));
    const bOrder = Math.min(...Array.from(b).map((n) => nodeFirstSeen.get(n) ?? Number.MAX_SAFE_INTEGER));
    return aOrder - bOrder;
  });

  for (const component of components) {
    const nodes = Array.from(component);

    let roots = nodes.filter((n) => (indegree.get(n) || 0) === 0).sort();
    if (roots.length === 0) {
      roots = [nodes.slice().sort()[0]];
    }

    const root = roots[0];
    const cycle = hasCycleInComponent(component, childrenMap);

    if (cycle) {
      hierarchies.push({
        root,
        tree: {},
        has_cycle: true,
      });
      total_cycles += 1;
      continue;
    }

    const depth = getDepth(root, childrenMap);
    const tree = buildTree(root, childrenMap);

    hierarchies.push({
      root,
      tree,
      depth,
    });

    total_trees += 1;
    if (depth > largestDepth || (depth === largestDepth && root < largest_tree_root)) {
      largestDepth = depth;
      largest_tree_root = root;
    }
  }

  return {
    user_id: toUserId(USER_FULLNAME, USER_DOB_DDMMYYYY),
    email_id: EMAIL_ID,
    college_roll_number: COLLEGE_ROLL_NUMBER,
    hierarchies,
    invalid_entries,
    duplicate_edges,
    summary: {
      total_trees,
      total_cycles,
      largest_tree_root: largest_tree_root || '',
    },
  };
}

app.post('/bfhl', (req, res) => {
  const { data } = req.body || {};

  if (!Array.isArray(data)) {
    return res.status(400).json({
      error: 'Invalid request body. Expected: { "data": ["A->B", ...] }',
    });
  }

  if (data.length > 50) {
    return res.status(400).json({
      error: 'Input limit exceeded. Maximum 50 entries are allowed.',
    });
  }

  const output = processData(data);
  return res.status(200).json(output);
});

app.get('/bfhl', (_req, res) => {
  return res.status(200).json({
    message: 'Endpoint is live. Use POST /bfhl with JSON body: { "data": ["A->B"] }',
  });
});

app.get('/', (_req, res) => {
  return res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
