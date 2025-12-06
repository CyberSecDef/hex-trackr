(() => {
  const canvas = document.getElementById('board');
  const ctx = canvas.getContext('2d');

  const scoreEl = document.getElementById('score');
  const comboEl = document.getElementById('combo');
  const queueEl = document.getElementById('queue');
  const newRoundBtn = document.getElementById('new-round');
  const themeToggleBtn = document.getElementById('theme-toggle');
  const helpBtn = document.getElementById('help-btn');
  const helpModal = document.getElementById('help-modal');
  const modalClose = document.getElementById('modal-close');

  // Hex grid setup
  const gridRadius = 4; // "Radius" of large hex (4 -> 61 cells)
  const axialCoords = [];
  const coordIndexMap = new Map(); // "q,r" -> index into axialCoords
  const keyOf = (q, r) => `${q},${r}`;

  // Precompute coordinate list for the big hex
  (function buildAxialCoords() {
    let idx = 0;
    for (let q = -gridRadius; q <= gridRadius; q++) {
      for (let r = -gridRadius; r <= gridRadius; r++) {
        const s = -q - r;
        if (Math.abs(s) <= gridRadius) {
          axialCoords.push({ q, r });
          coordIndexMap.set(keyOf(q, r), idx++);
        }
      }
    }
  })();

  // Game state
  let cellGeometry = [];      // [{q,r,x,y}, ...] — depends on canvas size
  let board = new Map();      // "q,r" -> color or null
  let queue = [];
  let queueSize = 5;
  let score = 0;
  let roundOver = false;
  let lastComboCount = 0;
  let animations = [];        // [{q, r, color, progress}, ...]
  let randomTileInterval = null;

  // Visual / layout
  let width = 600;
  let height = 600;
  let hexRadius = 25; // calculated dynamically
  const tileColors = ['#E74C3C', '#3498DB', '#F1C40F', '#2ECC71', '#9B59B6'];

  function randomColor() {
    return tileColors[Math.floor(Math.random() * tileColors.length)];
  }

  // Compute layout for current canvas size
  function rebuildLayout() {
    width = canvas.clientWidth || 600;
    height = width;
    canvas.width = width;
    canvas.height = height;

    // Unscaled axial -> pseudo-pixel for bounding box (size=1)
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const { q, r } of axialCoords) {
      const x = Math.sqrt(3) * (q + r / 2); // pointy-top axial
      const y = 1.5 * r;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }

    const spanX = maxX - minX;
    const spanY = maxY - minY;
    const scale = 0.9 * Math.min(width / spanX, height / spanY); // 10% margin
    hexRadius = scale;

    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;
    const offsetX = width / 2 - centerX * scale;
    const offsetY = height / 2 - centerY * scale;

    cellGeometry = axialCoords.map(({ q, r }) => {
      const x = Math.sqrt(3) * (q + r / 2) * scale + offsetX;
      const y = 1.5 * r * scale + offsetY;
      return { q, r, x, y };
    });

    drawBoard();
  }

  function tileAt(q, r) {
    return board.get(keyOf(q, r)) || null;
  }

  function setTile(q, r, color) {
    board.set(keyOf(q, r), color);
  }

  function getThemeColors() {
    const isLight = document.documentElement.classList.contains('light-mode');
    return {
      emptyFill: isLight ? '#e0e0e0' : '#1b1b1b',
      emptyStroke: isLight ? '#ccc' : '#333',
      tileStroke: isLight ? '#999' : '#111'
    };
  }

  function drawHex(x, y, size, strokeColor, fillColor, empty) {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const angle = Math.PI / 180 * (60 * i - 30); // pointy-top
      const px = x + size * Math.cos(angle);
      const py = y + size * Math.sin(angle);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();

    if (empty) {
      ctx.fillStyle = getThemeColors().emptyFill;
      ctx.fill();
    } else if (fillColor) {
      ctx.fillStyle = fillColor;
      ctx.fill();
    }

    ctx.lineWidth = 1;
    ctx.strokeStyle = strokeColor;
    ctx.stroke();
  }

  function drawBoard() {
    ctx.clearRect(0, 0, width, height);

    const colors = getThemeColors();

    // Background hexes
    for (const cell of cellGeometry) {
      const color = tileAt(cell.q, cell.r);
      const isEmpty = !color;
      const size = isEmpty ? hexRadius * 0.92 : hexRadius * 0.9;
      drawHex(
        cell.x,
        cell.y,
        size,
        isEmpty ? colors.emptyStroke : colors.tileStroke,
        color,
        isEmpty
      );
    }

    // Draw animations
    for (const anim of animations) {
      const cell = cellGeometry.find(c => c.q === anim.q && c.r === anim.r);
      if (!cell) continue;

      const progress = anim.progress;
      const size = hexRadius * 0.9 * (1 + progress * 0.5); // Expand
      const alpha = 1 - progress; // Fade out

      ctx.save();
      ctx.globalAlpha = alpha;

      // Draw expanding hex
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const angle = Math.PI / 180 * (60 * i - 30);
        const px = cell.x + size * Math.cos(angle);
        const py = cell.y + size * Math.sin(angle);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = anim.color;
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2 * (1 - progress);
      ctx.stroke();

      ctx.restore();
    }
  }

  function updateScore() {
    scoreEl.textContent = `Score: ${score}`;
  }

  function updateComboDisplay() {
    if (lastComboCount > 1) {
      comboEl.textContent = `Combo x${lastComboCount}`;
    } else {
      comboEl.textContent = '';
    }
  }

  function renderQueue() {
    queueEl.innerHTML = '';
    queue.forEach((color, index) => {
      const div = document.createElement('div');
      div.className = 'queue-tile' + (index === 0 ? ' next' : '');
      div.style.backgroundColor = color;
      queueEl.appendChild(div);
    });
  }

  function shuffleArray(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
  }

  function hasEmptyCell() {
    for (const { q, r } of axialCoords) {
      if (!tileAt(q, r)) return true;
    }
    return false;
  }

  function findMatches() {
    const visited = new Set();
    const groups = [];
    const neighborDirs = [
      { dq: 1, dr: 0 },
      { dq: 1, dr: -1 },
      { dq: 0, dr: -1 },
      { dq: -1, dr: 0 },
      { dq: -1, dr: 1 },
      { dq: 0, dr: 1 },
    ];

    for (const { q, r } of axialCoords) {
      const key = keyOf(q, r);
      if (visited.has(key)) continue;
      const color = tileAt(q, r);
      if (!color) {
        visited.add(key);
        continue;
      }

      // BFS / flood fill by color
      const queueFF = [{ q, r }];
      const group = [];
      visited.add(key);

      while (queueFF.length) {
        const cur = queueFF.shift();
        group.push(cur);
        for (const dir of neighborDirs) {
          const nq = cur.q + dir.dq;
          const nr = cur.r + dir.dr;
          const nKey = keyOf(nq, nr);
          if (!coordIndexMap.has(nKey)) continue;
          if (visited.has(nKey)) continue;
          if (tileAt(nq, nr) === color) {
            visited.add(nKey);
            queueFF.push({ q: nq, r: nr });
          }
        }
      }

      if (group.length >= 3) {
        groups.push(group);
      }
    }

    return groups;
  }

  function animateExplosion(tiles) {
    // Start explosion animation for all tiles in the group
    for (const { q, r } of tiles) {
      const color = tileAt(q, r);
      if (color) {
        animations.push({ q, r, color, progress: 0 });
      }
    }
  }

  function updateAnimations(deltaTime) {
    const animSpeed = 0.05; // Progress per frame (adjust for speed)
    
    for (let i = animations.length - 1; i >= 0; i--) {
      animations[i].progress += animSpeed;
      if (animations[i].progress >= 1) {
        animations.splice(i, 1);
      }
    }
  }

  function resolveBoard() {
    let totalRemoved = 0;
    let comboCount = 0;

    while (true) {
      const groups = findMatches();
      if (!groups.length) break;

      comboCount++;
      let removedThisStep = 0;

      for (const group of groups) {
        animateExplosion(group);
        for (const { q, r } of group) {
          const key = keyOf(q, r);
          if (board.get(key)) {
            board.set(key, null);
            removedThisStep++;
          }
        }
      }

      if (removedThisStep > 0) {
        totalRemoved += removedThisStep;
        // Simple scoring: 10 points per tile, plus combo bonus
        const basePoints = removedThisStep * 10;
        const comboBonus = (comboCount - 1) * removedThisStep * 5;
        const earnedPoints = basePoints + comboBonus;
        score += earnedPoints;
        updateScore();
      }
    }

    lastComboCount = comboCount;
    updateComboDisplay();
  }

  function checkRoundEnd() {
    if (!hasEmptyCell()) {
      roundOver = true;
      stopRandomTileSpawner();
    }
  }

  function spawnRandomTile() {
    if (roundOver) return;

    // Find all empty cells
    const emptyCells = [];
    for (const { q, r } of axialCoords) {
      if (!tileAt(q, r)) {
        emptyCells.push({ q, r });
      }
    }

    if (emptyCells.length === 0) return;

    // Pick a random empty cell
    const randomCell = emptyCells[Math.floor(Math.random() * emptyCells.length)];
    setTile(randomCell.q, randomCell.r, randomColor());

    resolveBoard();
    drawBoard();
    checkRoundEnd();
  }

  function startRandomTileSpawner() {
    stopRandomTileSpawner();
    randomTileInterval = setInterval(spawnRandomTile, 10000);
  }

  function stopRandomTileSpawner() {
    if (randomTileInterval) {
      clearInterval(randomTileInterval);
      randomTileInterval = null;
    }
  }

  function startNewRound() {
    score = 0;
    updateScore();
    lastComboCount = 0;
    updateComboDisplay();
    roundOver = false;

    board = new Map();
    for (const { q, r } of axialCoords) {
      board.set(keyOf(q, r), null);
    }

    // Half-fill with random tiles
    const indices = axialCoords.map((_, i) => i);
    shuffleArray(indices);
    const fillCount = Math.floor(axialCoords.length / 2);
    for (let i = 0; i < fillCount; i++) {
      const { q, r } = axialCoords[indices[i]];
      setTile(q, r, randomColor());
    }

    // Build initial queue
    queue = [];
    for (let i = 0; i < queueSize; i++) {
      queue.push(randomColor());
    }

    renderQueue();
    resolveBoard(); // Clean up any starting matches + cascades
    drawBoard();
    startRandomTileSpawner();
  }

  function findCellAtPoint(x, y) {
    let closest = null;
    let minDistSq = Infinity;
    const threshold = (hexRadius * 0.9) ** 2;

    for (const cell of cellGeometry) {
      const dx = x - cell.x;
      const dy = y - cell.y;
      const distSq = dx * dx + dy * dy;
      if (distSq < threshold && distSq < minDistSq) {
        minDistSq = distSq;
        closest = cell;
      }
    }
    return closest;
  }

  function handleBoardClick(evt) {
    if (roundOver) return;
    if (!queue.length) return;

    const rect = canvas.getBoundingClientRect();
    const x = evt.clientX - rect.left;
    const y = evt.clientY - rect.top;

    const cell = findCellAtPoint(x, y);
    if (!cell) return;

    const key = keyOf(cell.q, cell.r);
    if (board.get(key)) {
      // Already occupied
      return;
    }

    // Place next tile from queue
    const color = queue.shift();
    setTile(cell.q, cell.r, color);
    queue.push(randomColor());
    renderQueue();

    resolveBoard();
    drawBoard();
    checkRoundEnd();
  }

  function toggleTheme() {
    document.documentElement.classList.toggle('light-mode');
    const isLight = document.documentElement.classList.contains('light-mode');
    themeToggleBtn.textContent = isLight ? '🌙' : '☀️';
    localStorage.setItem('theme', isLight ? 'light' : 'dark');
    drawBoard();
  }

  function loadTheme() {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'light') {
      document.documentElement.classList.add('light-mode');
      themeToggleBtn.textContent = '🌙';
    }
  }

  function showModal() {
    helpModal.classList.add('show');
  }

  function hideModal() {
    helpModal.classList.remove('show');
  }

  // Animation loop
  function animate() {
    if (animations.length > 0) {
      updateAnimations();
      drawBoard();
    }
    requestAnimationFrame(animate);
  }

  // Basic resize throttling
  let resizeTimeout = null;
  function handleResize() {
    if (resizeTimeout !== null) {
      clearTimeout(resizeTimeout);
    }
    resizeTimeout = setTimeout(() => {
      rebuildLayout();
      drawBoard();
    }, 100);
  }

  // Event wiring
  canvas.addEventListener('click', handleBoardClick);
  window.addEventListener('resize', handleResize);
  newRoundBtn.addEventListener('click', startNewRound);
  themeToggleBtn.addEventListener('click', toggleTheme);
  helpBtn.addEventListener('click', showModal);
  modalClose.addEventListener('click', hideModal);
  helpModal.addEventListener('click', (e) => {
    if (e.target === helpModal) hideModal();
  });

  // Initial setup
  loadTheme();
  rebuildLayout();
  startNewRound();
  animate();
  
  // Show modal on first load
  showModal();
})();
