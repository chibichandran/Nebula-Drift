import { InputHandler } from './input.js';
import { SoundEngine } from './audio.js';
import { Game } from './game.js';

const canvas = document.getElementById('gameCanvas');
const hud = document.getElementById('hud');
const startScreen = document.getElementById('startScreen');
const pauseScreen = document.getElementById('pauseScreen');
const levelCompleteScreen = document.getElementById('levelCompleteScreen');
const victoryScreen = document.getElementById('victoryScreen');
const gameOverScreen = document.getElementById('gameOverScreen');

const scoreValue = document.getElementById('scoreValue');
const waveValue = document.getElementById('waveValue');
const timerValue = document.getElementById('timerValue');
const highScoreValue = document.getElementById('highScoreValue');
const navDot = document.getElementById('navDot');
const navStatusEl = document.getElementById('navStatus');
const hullBar = document.getElementById('hullBar');
const hullPercent = document.getElementById('hullPercent');
const boostBar = document.getElementById('boostBar');
const boostPercent = document.getElementById('boostPercent');
const finalScore = document.getElementById('finalScore');
const finalWave = document.getElementById('finalWave');
const levelBonusValue = document.getElementById('levelBonusValue');
const levelScoreValue = document.getElementById('levelScoreValue');
const victoryScore = document.getElementById('victoryScore');
const victoryBest = document.getElementById('victoryBest');

const startBtn = document.getElementById('startBtn');
const instructionsBtn = document.getElementById('instructionsBtn');
const settingsBtn = document.getElementById('settingsBtn');
const backFromInstructionsBtn = document.getElementById('backFromInstructionsBtn');
const backFromSettingsBtn = document.getElementById('backFromSettingsBtn');
const instructionsScreen = document.getElementById('instructionsScreen');
const settingsScreen = document.getElementById('settingsScreen');
const settingAudioToggle = document.getElementById('settingAudioToggle');
const musicVolumeSlider = document.getElementById('musicVolumeSlider');
const sfxVolumeSlider = document.getElementById('sfxVolumeSlider');
const settingShakeToggle = document.getElementById('settingShakeToggle');
const resumeBtn = document.getElementById('resumeBtn');
const restartFromPauseBtn = document.getElementById('restartFromPauseBtn');
const menuFromPauseBtn = document.getElementById('menuFromPauseBtn');
const nextLevelBtn = document.getElementById('nextLevelBtn');
const playAgainVictoryBtn = document.getElementById('playAgainVictoryBtn');
const menuFromVictoryBtn = document.getElementById('menuFromVictoryBtn');
const menuFromGameOverBtn = document.getElementById('menuFromGameOverBtn');
const restartBtn = document.getElementById('restartBtn');
const pauseBtn = document.getElementById('pauseBtn');
const muteBtn = document.getElementById('muteBtn');
const muteIcon = document.getElementById('muteIcon');

const input = new InputHandler(canvas);
const sound = new SoundEngine();

const ui = {
  updateHUD({ score, wave, timer, highScore, hull, boost, navStatus }) {
    scoreValue.textContent = score.toLocaleString();
    waveValue.textContent = wave;
    const mins = String(Math.floor(timer / 60)).padStart(2, '0');
    const secs = String(timer % 60).padStart(2, '0');
    timerValue.textContent = `${mins}:${secs}`;
    timerValue.classList.toggle('timer-warn', timer <= 10);
    highScoreValue.textContent = highScore.toLocaleString();
    hullBar.style.width = `${hull}%`;
    hullPercent.textContent = `${hull}%`;
    boostBar.style.width = `${boost}%`;
    boostPercent.textContent = `${boost}%`;

    navStatusEl.textContent = navStatus;
    navDot.className = 'nav-dot';
    if (navStatus === 'DRIFTING') navDot.classList.add('drift');
    else if (navStatus === 'HAZARD') navDot.classList.add('hazard');
    else if (navStatus === 'BOOST') navDot.classList.add('boost');
  },
  onLevelComplete(wave, bonus, score) {
    levelBonusValue.textContent = `+${bonus.toLocaleString()}`;
    levelScoreValue.textContent = score.toLocaleString();
    levelCompleteScreen.classList.remove('hidden');
  },
  onVictory(score, highScore) {
    hud.classList.add('hidden');
    victoryScore.textContent = score.toLocaleString();
    victoryBest.textContent = highScore.toLocaleString();
    victoryScreen.classList.remove('hidden');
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

function hideAllOverlays() {
  startScreen.classList.add('hidden');
  instructionsScreen.classList.add('hidden');
  settingsScreen.classList.add('hidden');
  pauseScreen.classList.add('hidden');
  levelCompleteScreen.classList.add('hidden');
  victoryScreen.classList.add('hidden');
  gameOverScreen.classList.add('hidden');
}

function launchGame() {
  hideAllOverlays();
  hud.classList.remove('hidden');
  game.start();
}

function goToMenu() {
  hideAllOverlays();
  hud.classList.add('hidden');
  game.returnToMenu();
  startScreen.classList.remove('hidden');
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
instructionsBtn.addEventListener('click', () => {
  startScreen.classList.add('hidden');
  instructionsScreen.classList.remove('hidden');
});
settingsBtn.addEventListener('click', () => {
  startScreen.classList.add('hidden');
  settingsScreen.classList.remove('hidden');
});
backFromInstructionsBtn.addEventListener('click', () => {
  instructionsScreen.classList.add('hidden');
  startScreen.classList.remove('hidden');
});
backFromSettingsBtn.addEventListener('click', () => {
  settingsScreen.classList.add('hidden');
  startScreen.classList.remove('hidden');
});
settingAudioToggle.addEventListener('change', (e) => {
  sound.setMuted(!e.target.checked);
  muteIcon.textContent = sound.muted ? '🔇' : '🔊';
});
musicVolumeSlider.addEventListener('input', (e) => {
  sound.setMusicVolume(Number(e.target.value));
});
sfxVolumeSlider.addEventListener('input', (e) => {
  sound.setSfxVolume(Number(e.target.value));
});
settingShakeToggle.addEventListener('change', (e) => {
  game.shakeEnabled = e.target.checked;
});
document.querySelectorAll('button').forEach((btn) => {
  btn.addEventListener('click', () => sound.playClick());
});
restartBtn.addEventListener('click', launchGame);
restartFromPauseBtn.addEventListener('click', launchGame);
playAgainVictoryBtn.addEventListener('click', launchGame);
nextLevelBtn.addEventListener('click', () => {
  levelCompleteScreen.classList.add('hidden');
  game.nextLevel();
});
menuFromPauseBtn.addEventListener('click', goToMenu);
menuFromVictoryBtn.addEventListener('click', goToMenu);
menuFromGameOverBtn.addEventListener('click', goToMenu);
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
