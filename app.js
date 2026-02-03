/* --- NAVIGATION & CONTEXT MANAGER --- */
const body = document.body;
const sections = {
  intro: document.getElementById("intro"),
  gallery: document.getElementById("gallery"),
  river: document.getElementById("game-river"),
  burrow: document.getElementById("game-burrow"),
  chase: document.getElementById("game-chase"), // fixed key
  question: document.getElementById("question")
};

function switchSection(from, to, themeClass) {
  sections[from].classList.remove("active");
  sections[to].classList.add("active");
  body.className = themeClass; // Change background theme
}

// 1. Intro -> Gallery
document.getElementById("btn-to-gallery").onclick = () => {
  switchSection("intro", "gallery", "mode-gallery");
};

// 2. Gallery -> Game 1 (River)
document.getElementById("btn-to-game1").onclick = () => {
  switchSection("gallery", "river", "mode-river");
  startRiverGame();
};

/* --- GAME 1: BEAVER RIVER (Reflex Game) --- */
function startRiverGame() {
  const canvas = document.getElementById("riverCanvas");
  const ctx = canvas.getContext("2d");
  const scoreEl = document.getElementById("scoreVal");
  const progress = document.getElementById("loveProgress");
  const WIN_SCORE_RIVER = 22;

  canvas.width = 320;
  canvas.height = 400;

  let score = 0;
  let hearts = [];
  let beaverX = 130;
  let gameActive = true;

  const beaverImg = new Image();
  beaverImg.src = "assets/beaver.svg";

  const heartImg = new Image();
  heartImg.src =
    "data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23fb7185'%3E%3Cpath d='M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z'/%3E%3C/svg%3E";

  const moveBeaver = (x) => {
    const rect = canvas.getBoundingClientRect();
    beaverX = x - rect.left - 30;
    beaverX = Math.max(0, Math.min(beaverX, canvas.width - 60));
  };

  canvas.addEventListener("mousemove", (e) => moveBeaver(e.clientX));
  canvas.addEventListener("touchmove", (e) => {
    e.preventDefault();
    moveBeaver(e.touches[0].clientX);
  });

  function loop() {
    if (!gameActive) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.drawImage(beaverImg, beaverX, 320, 60, 60);

    if (Math.random() < 0.03) {
      hearts.push({
        x: Math.random() * 280,
        y: -20,
        speed: 3 + Math.random() * 2
      });
    }

    for (let i = 0; i < hearts.length; i++) {
      const h = hearts[i];
      h.y += h.speed;
      ctx.drawImage(heartImg, h.x, h.y, 30, 30);

      if (
        h.y > 320 &&
        h.y < 360 &&
        h.x > beaverX &&
        h.x < beaverX + 60
      ) {
        score++;
        scoreEl.innerText = score;

        const pct = Math.min((score / WIN_SCORE_RIVER) * 100, 100);
        progress.style.width = pct + "%";

        hearts.splice(i, 1);
        i--;

        if (score >= WIN_SCORE_RIVER) {
          gameActive = false;

          progress.classList.add("win-glow");

          canvas.style.transition = "opacity 0.6s ease";
          canvas.style.opacity = 0;

          setTimeout(() => {
            switchSection("river", "burrow", "mode-burrow");
            initTunnelGame();
            canvas.style.opacity = 1;
            progress.classList.remove("win-glow");
          }, 700);
        }
      } else if (h.y > 400) {
        hearts.splice(i, 1);
        i--;
      }
    }

    requestAnimationFrame(loop);
  }

  loop();
}

/* --- GAME 2: TUNNEL PUZZLE (Logic Game) --- */

const DIRS = {
  up:    { x: 0, y: -1, opposite: "down" },
  down:  { x: 0, y: 1,  opposite: "up" },
  left:  { x: -1,y: 0,  opposite: "right" },
  right: { x: 1, y: 0,  opposite: "left" }
};

function getOpenings(type, rot) {
  rot = rot % 360;

  if (type === "straight") {
    return rot % 180 === 0 ? ["up", "down"] : ["left", "right"];
  }

  if (type === "elbow") {
    if (rot === 0)   return ["right", "down"];
    if (rot === 90)  return ["left", "down"];
    if (rot === 180) return ["left", "up"];
    if (rot === 270) return ["right", "up"];
  }

  if (type === "tshape") {
    if (rot === 0)   return ["left", "right", "down"];
    if (rot === 90)  return ["up", "down", "right"];
    if (rot === 180) return ["left", "right", "up"];
    if (rot === 270) return ["up", "down", "left"];
  }

  return [];
}

function getTileCenter(tile, container) {
  const t = tile.getBoundingClientRect();
  const c = container.getBoundingClientRect();
  // center relative to container
  return {
    x: t.left - c.left + t.width / 2,
    y: t.top  - c.top  + t.height / 2
  };
}

function initTunnelGame() {
  const gridEl = document.getElementById("tunnelGrid");
  const container = gridEl.parentElement; // .game-ui burrow-theme
  const tunnelMsg = document.getElementById("tunnel-msg");

  // hide message
  tunnelMsg.style.opacity = 0;

  const layout = [
    { type: 'elbow' },    { type: 'straight' }, { type: 'elbow' },
    { type: 'straight' }, { type: 'tshape'  },  { type: 'straight' },
    { type: 'elbow' },    { type: 'straight' }, { type: 'elbow' }
  ];

  gridEl.innerHTML = '';

  layout.forEach((tile, index) => {
    const div = document.createElement("div");
    div.className = "tile";

    const pipe = document.createElement("div");
    pipe.className = `pipe ${tile.type}`;
    div.appendChild(pipe);

    // Random rotation (allow equal to correct since we don't have a "correct" — randomize freely)
    const rot = Math.floor(Math.random() * 4) * 90;
    div.dataset.rot = rot;
    div.dataset.type = tile.type;
    div.style.transform = `rotate(${rot}deg)`;

    if (index === 0) div.innerHTML += '<span class="start-point">🐹</span>';
    if (index === 8) div.innerHTML += '<span class="end-point">🦫</span>';

    div.onclick = () => {
      const next = (parseInt(div.dataset.rot) + 90) % 360;
      div.dataset.rot = next;
      div.style.transform = `rotate(${next}deg)`;
      checkWinAndAnimate(); // triggers path find and animation when possible
    };

    gridEl.appendChild(div);
  });

  // Ensure hamster exists and is reset
  let hamster = container.querySelector('#hamster');
  if (!hamster) {
    hamster = document.createElement('div');
    hamster.id = 'hamster';
    hamster.className = 'hamster';
    hamster.style.display = 'none';
    hamster.innerText = '🐹';
    container.appendChild(hamster);
  } else {
    hamster.style.display = 'none';
  }

  // Place hamster at start tile visually (optional)
  const tiles = gridEl.querySelectorAll('.tile');
  if (tiles[0]) {
    const pos = getTileCenter(tiles[0], container);
    hamster.style.left = `${pos.x}px`;
    hamster.style.top = `${pos.y}px`;
  }

  // Run initial check in case random layout already has a path
  checkWinAndAnimate();
}

function checkWinAndAnimate() {
  const gridEl = document.getElementById("tunnelGrid");
  const tiles = [...gridEl.querySelectorAll(".tile")];
  const container = gridEl.parentElement;
  const tunnelMsg = document.getElementById("tunnel-msg");

  // BFS that tracks path
  const queue = [[0, [0]]];
  const seen = new Set();

  while (queue.length) {
    const [idx, path] = queue.shift();
    if (seen.has(idx)) continue;
    seen.add(idx);

    if (idx === 8) {
      // found path
      animateHamster(path, container, tiles);
      return;
    }

    const tile = tiles[idx];
    const type = tile.dataset.type;
    const rot = parseInt(tile.dataset.rot);
    const openings = getOpenings(type, rot);

    const x = idx % 3;
    const y = Math.floor(idx / 3);

    openings.forEach(dir => {
      const d = DIRS[dir];
      const nx = x + d.x;
      const ny = y + d.y;
      if (nx < 0 || nx > 2 || ny < 0 || ny > 2) return;

      const nIndex = ny * 3 + nx;
      const neighbor = tiles[nIndex];
      const nType = neighbor.dataset.type;
      const nRot = parseInt(neighbor.dataset.rot);
      const neighborOpenings = getOpenings(nType, nRot);

      if (neighborOpenings.includes(d.opposite)) {
        queue.push([nIndex, [...path, nIndex]]);
      }
    });
  }

  // no path found
  tunnelMsg.style.opacity = 0;
}

function animateHamster(path, container, tiles) {
  const hamster = container.querySelector('#hamster');
  const tunnelMsg = document.getElementById("tunnel-msg");

  if (!hamster) return;

  hamster.style.display = 'block';
  let i = 0;

  function step() {
    if (i >= path.length) {
      // reached end
      tunnelMsg.style.opacity = 1;
      setTimeout(() => {
        // move on to chase level
        switchSection("burrow", "chase", "mode-chase");
        startChaseGame();
      }, 800);
      return;
    }

    const tile = tiles[path[i]];
    const pos = getTileCenter(tile, container);
    hamster.style.left = `${pos.x}px`;
    hamster.style.top = `${pos.y}px`;

    i++;
    setTimeout(step, 420); // time between tiles (ms)
  }

  // start from the first tile immediately
  const startPos = getTileCenter(tiles[path[0]], container);
  hamster.style.left = `${startPos.x}px`;
  hamster.style.top = `${startPos.y}px`;

  // small delay then begin stepping to show movement
  setTimeout(step, 300);
}

/* --- NEW GAME 3: NEWSPAPER CHASE --- */
function startChaseGame() {
  const canvas = document.getElementById("chaseCanvas");
  const ctx = canvas.getContext("2d");
  canvas.width = 320; canvas.height = 400;

  let seeds = 0;
  let lives = 3;
  let piluX = 130;
  let objects = [];
  let gameActive = true;

  const piluImg = new Image(); piluImg.src = "assets/hamster.svg";
  
  function spawn() {
    const isSeed = Math.random() > 0.7;
    objects.push({
      x: Math.random() * 280,
      y: -30,
      speed: 4 + Math.random() * 3,
      type: isSeed ? 'seed' : 'news'
    });
  }

  function loop() {
    if(!gameActive) return;
    ctx.clearRect(0,0,320,400);
    ctx.drawImage(piluImg, piluX, 330, 50, 50);

    if(Math.random() < 0.05) spawn();

    objects.forEach((obj, i) => {
      obj.y += obj.speed;
      
      if(obj.type === 'seed') {
        ctx.fillStyle = "#fbbf24"; // Golden Seed
        ctx.beginPath(); ctx.arc(obj.x, obj.y, 8, 0, Math.PI*2); ctx.fill();
      } else {
        ctx.fillStyle = "#fff"; // Newspaper
        ctx.fillRect(obj.x, obj.y, 40, 25);
        ctx.fillStyle = "#000"; ctx.fillRect(obj.x+5, obj.y+5, 30, 2); // "Text" lines
      }

      // Collision
      if(obj.y > 330 && obj.y < 380 && obj.x > piluX - 20 && obj.x < piluX + 40) {
        if(obj.type === 'seed') {
          seeds++;
          document.getElementById("seedVal").innerText = seeds;
        } else {
          lives--;
          document.getElementById("chase-lives").innerText = "❤️".repeat(lives);
          if(lives <= 0) { /* Reset Level */ lives = 3; seeds = 0; objects = []; }
        }
        objects.splice(i, 1);
      }
    });

    if(seeds >= 5) {
      gameActive = false;
      setTimeout(() => switchSection("chase", "question", "mode-love"), 500);
    }
    requestAnimationFrame(loop);
  }

  canvas.addEventListener("touchmove", (e) => {
    e.preventDefault();
    piluX = e.touches[0].clientX - canvas.getBoundingClientRect().left - 25;
  });
  
  loop();
}

/* --- FINAL QUESTION LOGIC --- */
// const noBtn = document.getElementById("noBtn");
// const yesBtn = document.getElementById("yesBtn");

// function dodge() {
//   const x = Math.random() * 200 - 100;
//   const y = Math.random() * 100 - 50;
//   noBtn.style.transform = `translate(${x}px, ${y}px)`;
// }
// noBtn.addEventListener("mouseover", dodge);
// noBtn.addEventListener("touchstart", dodge);
// noBtn.onclick = dodge;

// yesBtn.onclick = () => {
//   document.getElementById("modal").classList.add("show");
//   confetti();
// };

// function confetti() {
//   import("https://cdn.skypack.dev/canvas-confetti").then(m => m.default());
// }
const noBtn = document.getElementById("noBtn");
const yesBtn = document.getElementById("yesBtn");

let dodgeCount = 0;

function dodge(e) {
  const rect = noBtn.getBoundingClientRect();
  const parent = noBtn.offsetParent || document.body;
  const parentRect = parent.getBoundingClientRect();

  const cursorX =
    (e.clientX || (e.touches && e.touches[0].clientX)) ?? rect.left;
  const cursorY =
    (e.clientY || (e.touches && e.touches[0].clientY)) ?? rect.top;

  const btnCenterX = rect.left + rect.width / 2;
  const btnCenterY = rect.top + rect.height / 2;

  // Move away from cursor
  let dx = btnCenterX - cursorX;
  let dy = btnCenterY - cursorY;

  const len = Math.sqrt(dx * dx + dy * dy) || 1;
  dx /= len;
  dy /= len;

  dodgeCount++;
  const distance = Math.min(70 + dodgeCount * 18, 240);

  let x = dx * distance;
  let y = dy * distance;

  // Clamp inside parent
  const maxX = parentRect.width / 2 - rect.width;
  const maxY = parentRect.height / 2 - rect.height;

  x = Math.max(-maxX, Math.min(x, maxX));
  y = Math.max(-maxY, Math.min(y, maxY));

  noBtn.style.transition =
    "transform 0.45s cubic-bezier(.22,1.6,.36,1), box-shadow 0.3s";

  noBtn.style.transform = `
    translate(${x}px, ${y}px)
    rotate(${(Math.random() - 0.5) * 14}deg)
    scale(1.08)
  `;

  noBtn.style.boxShadow = "0 12px 30px rgba(0,0,0,0.25)";
}

/* Runaway triggers */
noBtn.addEventListener("mouseenter", dodge);
noBtn.addEventListener("mousemove", dodge);
noBtn.addEventListener("touchstart", dodge);
noBtn.addEventListener("touchmove", dodge);
noBtn.onclick = dodge;

/* YES button — modal + confetti */
yesBtn.onclick = () => {
  document.getElementById("modal").classList.add("show");
  confetti();
};

/* Confetti (unchanged, preserved) */
function confetti() {
  import("https://cdn.skypack.dev/canvas-confetti").then(m => {
    m.default({
      particleCount: 150,
      spread: 80,
      origin: { y: 0.6 }
    });
  });
}

document.querySelectorAll(".carousel img").forEach((img) => {
  const maxTilt = 12;

  function tilt(e) {
    const rect = img.getBoundingClientRect();
    const x = (e.clientX || e.touches[0].clientX) - rect.left;
    const y = (e.clientY || e.touches[0].clientY) - rect.top;

    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    const rotateY = ((x - centerX) / centerX) * maxTilt;
    const rotateX = -((y - centerY) / centerY) * maxTilt;

    img.style.transform = `
      perspective(1000px)
      rotateX(${rotateX}deg)
      rotateY(${rotateY}deg)
      scale(1.05)
    `;

    img.classList.add("active-tilt");
  }

  function resetTilt() {
    img.style.transform = `
      perspective(1000px)
      rotateX(0deg)
      rotateY(0deg)
      scale(1)
    `;
    img.classList.remove("active-tilt");
  }

  /* Desktop */
  img.addEventListener("mousemove", tilt);
  img.addEventListener("mouseleave", resetTilt);

  /* Mobile */
  img.addEventListener("touchmove", tilt);
  img.addEventListener("touchend", resetTilt);
});
