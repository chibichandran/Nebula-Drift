import { InputHandler } from './input.js';
import { SoundEngine } from './audio.js';
import { Game } from './game.js';

const canvas = document.getElementById('gameCanvas');
const hud = document.getElementById('hud');
const startScreen = document.getElementById('startScreen');
const pauseScreen = document.getElementById('pauseScreen');
const gameOverScreen = document.getElementById('gameOverScreen');

const scoreValue = document.getElementById('scoreValue');
const waveValue = document.getElementById('waveValue');
const highScoreValue = document.getElementById('highScoreValue');
const hullBar = document.getElementById('hullBar');
const hullPercent = document.getElementById('hullPercent');
const boostBar = document.getElementById('boostBar');
const boostPercent = document.getElementById('boostPercent');
const finalScore = document.getElementById('finalScore');
const finalWave = document.getElementById('finalWave');

const startBtn = document.getElementById('startBtn');
const resumeBtn = document.getElementById('resumeBtn');
const restartFromPauseBtn = document.getElementById('restartFromPauseBtn');
const restartBtn = document.getElementById('restartBtn');
const pauseBtn = document.getElementById('pauseBtn');
const muteBtn = document.getElementById('muteBtn');
const muteIcon = document.getElementById('muteIcon');

const input = new InputHandler(canvas);
const sound = new SoundEngine();

const ui = {
  updateHUD({ score, wave, highScore, hull, boost }) {
    scoreValue.textContent = score.toLocaleString();
    waveValue.textContent = wave;
    highScoreValue.textContent = highScore.toLocaleString();
    hullBar.style.width = `${hull}%`;
    hullPercent.textContent = `${hull}%`;
    boostBar.style.width = `${boost}%`;
    boostPercent.textContent = `${boost}%`;
  },
  onGameOver(score, wave, highScore) {
    hud.classList.add('hidden');
    finalScore.textContent = score.toLocaleString();
    finalWave.textContent = wave;
    highScoreValue.textContent = highScore.toLocaleString();
    gameOverScreen.classList.remove('hidden');
  },
};

const game = new Game(canvas, input, sound, ui);

function launchGame() {
  startScreen.classList.add('hidden');
  pauseScreen.classList.add('hidden');
  gameOverScreen.classList.add('hidden');
  hud.classList.remove('hidden');
  game.start();
}

function handlePauseToggle() {
  const paused = game.togglePause();
  if (paused === true) {
    pauseScreen.classList.remove('hidden');
  } else if (paused === false) {
    pauseScreen.classList.add('hidden');
  }
}

startBtn.addEventListener('click', launchGame);
restartBtn.addEventListener('click', launchGame);
restartFromPauseBtn.addEventListener('click', launchGame);
resumeBtn.addEventListener('click', handlePauseToggle);
pauseBtn.addEventListener('click', handlePauseToggle);

muteBtn.addEventListener('click', () => {
  const muted = sound.toggleMute();
  muteIcon.textContent = muted ? '🔇' : '🔊';
});

window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyP' || e.code === 'Escape') {
    handlePauseToggle();
  }
});

requestAnimationFrame((t) => game.loop(t));
