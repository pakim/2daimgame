// ==============================================================================
// ========================== CONSTANTS & VARIABLES =============================
// ==============================================================================

const difficulty = {
  easy: {
    size: 50,
    speed: 0,
    points: 1,
  },
  medium: {
    size: 35,
    speed: 250,
    points: 2,
  },
  hard: {
    size: 25,
    speed: 500,
    points: 4,
  },
};
let highScores = {
  easy: 0,
  medium: 0,
  hard: 0,
};
let selectedDifficulty = "medium"; // default

let target = {
  x: 0,
  y: 0,
  size: 0,
  dx: 0,
  dy: 0,
};
let lastTime = 0;
let timerStart = 0;
let animationId = 0;
let score = 0;
let totalShots = 0;
let totalHits = 0;

const GAME_DURATION = 60; // 60 seconds
const timerDuration = GAME_DURATION * 1000;
const inputQueue = [];
const canvas = document.querySelector(".gameCanvas");
const ctx = canvas.getContext("2d");

// ==============================================================================
// ============================ UTILITY FUNCTIONS ===============================
// ==============================================================================

/**
 * Function to resize the canvas based on window size and HUD height.
 */
function resizeCanvas() {
  const margin = 20;
  const hudHeight = document.querySelector(".hud").offsetHeight;

  const newHeight = window.innerHeight - hudHeight - margin * 5;
  const newWidth = window.innerWidth - margin * 4;
  canvas.height = newHeight;
  canvas.width = newWidth;
  canvas.style.height = newHeight + "px";
  canvas.style.width = newWidth + "px";
}

function updateScore(newScore) {
  const score = document.querySelector(".score-value");
  score.textContent = newScore;

  // Trigger pop animation
  score.classList.remove("pop");
  void score.offsetWidth; // force reflow so animation can restart
  score.classList.add("pop");
}

function updateTimer(remaining) {
  const timer = document.querySelector(".timer-value");
  timer.textContent = remaining;
}

// ==============================================================================
// =========================== GAME LOGIC FUNCTIONS =============================
// ==============================================================================

/**
 * Function to start the game, resetting the state and initializing the target.
 * It clears the canvas and sets the target to a random position.
 */
function gameStart() {
  // Reset game state
  lastTime = 0;
  timerStart = 0;
  score = 0;
  totalHits = 0;
  totalShots = 0;
  inputQueue.length = 0; // Clear input queue
  updateScore(score);
  updateTimer(GAME_DURATION);
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Set high score for the selected difficulty
  const highScoreDisplay = document.querySelector(".high-score");
  highScoreDisplay.textContent = highScores[selectedDifficulty];

  // Randomize first target's position and direction
  target = randomizeTarget();
  drawTarget();

  // Cancel any existing animation frame
  cancelAnimationFrame(animationId);

  // Call main game loop
  animationId = requestAnimationFrame(gameLoop);
}

/**
 * Function to handle game over state, displaying final score and accuracy.
 * It also checks and updates high scores if necessary.
 */
function gameOver() {
  const gameOverModal = document.querySelector(".gameover-modal");
  const finalScore = gameOverModal.querySelector(".finalScore");
  const accuracy = gameOverModal.querySelector(".accuracy");
  const newHighScore = gameOverModal.querySelector(".newHighScore");

  if (score > highScores[selectedDifficulty]) {
    highScores[selectedDifficulty] = score;
    newHighScore.style.display = "block";
  } else {
    newHighScore.style.display = "none";
  }

  finalScore.textContent = `Score: ${score}`;
  const accuracyPercentage = totalShots > 0 ? ((totalHits / totalShots) * 100).toFixed(1) : 0;
  accuracy.textContent = `Accuracy: ${accuracyPercentage}%`;

  gameOverModal.style.display = "flex";

  // Save high scores to localStorage
  localStorage.setItem("highScores", JSON.stringify(highScores));
}

/**
 * Main game loop function that updates the target position and redraws it.
 * @param {number} timestamp - Current time in milliseconds
 */
function gameLoop(timestamp) {
  if (!lastTime) {
    lastTime = timestamp;
    timerStart = timestamp;
  }

  const delta = (timestamp - lastTime) / 1000; // seconds since last frame
  lastTime = timestamp;

  // Calculate remaining time and update timer
  const elapsed = timestamp - timerStart;
  const remaining = Math.max(timerDuration - elapsed, 0);
  updateTimer(Math.ceil(remaining / 1000));

  if (remaining > 0) {
    // Game is still running
    // Check if target is hit
    checkTargetHit();

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    updateTarget(delta);
    drawTarget();
    animationId = requestAnimationFrame(gameLoop);
  } else {
    // Game over. Time has run out
    cancelAnimationFrame(animationId);
    gameOver();
  }
}

/**
 * Function to draw the target on the canvas.
 */
function drawTarget() {
  ctx.beginPath();
  ctx.arc(target.x, target.y, target.size, 0, Math.PI * 2);
  ctx.fillStyle = "#ff4444";
  ctx.fill();
}

/**
 * Function to update target position based on its speed and direction.
 * Reverses direction if it hits canvas boundaries.
 * @param {number} delta - Time in seconds since last frame
 */
function updateTarget(delta) {
  // Move target
  if (target.x <= target.size || target.x >= canvas.width - target.size) {
    target.dx = -target.dx; // Reverse direction on x-axis
  }
  if (target.y <= target.size || target.y >= canvas.height - target.size) {
    target.dy = -target.dy; // Reverse direction on y-axis
  }
  target.x += target.dx * delta;
  target.y += target.dy * delta;
}

/**
 * Function to check if the target is hit by a click.
 * If hit, it creates a new randomized target and increments the score.
 */
function checkTargetHit() {
  if (inputQueue.length > 0) {
    const input = inputQueue.shift();
    const dx = input.x - target.x;
    const dy = input.y - target.y;

    // Increment total shots
    totalShots++;

    // Check if the click is within the target's radius
    if (Math.sqrt(dx * dx + dy * dy) <= target.size) {
      // Hit!
      target = randomizeTarget(); // New randomized target
      score += 100 * difficulty[selectedDifficulty].points;
      totalHits++;
      updateScore(score);
    } else {
      // Missed
      
    }
  }
}

/**
 * Function to randomize target position and speed based on selected difficulty.
 * @returns {Object} - Randomized target position and direction
 */
function randomizeTarget() {
  // Randomize target position and size
  const size = difficulty[selectedDifficulty].size;
  const speed = difficulty[selectedDifficulty].speed;
  const x = Math.random() * (canvas.width - size * 2) + size;
  const y = Math.random() * (canvas.height - size * 2) + size;

  const angle = Math.random() * Math.PI * 2;

  // Calculate dx and dy components
  const dx = Math.cos(angle) * speed;
  const dy = Math.sin(angle) * speed;
  return { x, y, size, dx, dy };
}

// ==============================================================================
// ============================= EVENT LISTENERS ================================
// ==============================================================================

window.addEventListener("resize", resizeCanvas);

const resetBtn = document.querySelector(".reset-btn");
resetBtn.addEventListener("click", () => {
  gameStart();
});

const restartBtn = document.querySelector(".restart-btn");
restartBtn.addEventListener("click", () => {
  const gameOverModal = document.querySelector(".gameover-modal");
  gameOverModal.style.display = "none"; // Hide modal
  gameStart(); // Restart the game
});

const difficultySelect = document.querySelector(".difficulty");
difficultySelect.addEventListener("change", e => {
  selectedDifficulty = e.target.value;
  gameStart(); // Restart game with new difficulty
});

canvas.addEventListener("mousedown", e => {
  const rect = canvas.getBoundingClientRect();

  inputQueue.push({
    x: e.clientX - rect.left,
    y: e.clientY - rect.top,
  });
});

// ==============================================================================
// =============================== INITIALIZATION ===============================
// ==============================================================================

document.addEventListener("DOMContentLoaded", () => {
  resizeCanvas();
  const startModal = document.querySelector(".start-modal");
  const diffBtns = startModal.querySelectorAll(".diff-option");
  const startBtn = document.querySelector(".start-btn");
  const difficultySelect = document.querySelector(".difficulty");

  // Retrieve saved high scores from localStorage
  const savedHighScores = JSON.parse(localStorage.getItem("highScores"));
  if (savedHighScores) {
    highScores = savedHighScores;
  }

  // Highlight selection on modal buttons
  diffBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      diffBtns.forEach(b => b.classList.remove("selected"));
      btn.classList.add("selected");
      selectedDifficulty = btn.dataset.value;
    });
  });

  startBtn.addEventListener("click", () => {
    // Set the difficulty dropdown in HUD to selected value
    difficultySelect.value = selectedDifficulty;

    // Hide modal
    startModal.style.display = "none";

    // Start the game
    gameStart();
  });
});
