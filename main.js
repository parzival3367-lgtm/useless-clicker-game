// DO NOT READ, CIA SECRETS
const achievements = {
  1: { name: 'Click', text: 'Click 1 time.', achieved: false },
  2: { name: 'Speed Racer', text: 'Reach 10 CPS', achieved: false },
  3: { name: 'Clickster', text: 'Click 100 times', achieved: false },
  4: { name: 'Click Mania', text: 'Click 1000 times, Wow!', achieved: false },
  5: { name: 'Speed Demon', text: 'Reach 15 CPS for some reason', achieved: false },
  6: { name: 'Speed God', text: 'How did you even reach 20 CPS', achieved: false, type: 'Golden' },
  7: { name: 'Speed Hacker', text: 'You hacked to get 200+ CPS', achieved: false, type: 'Hacker' },
  8: { name: 'Click Dedication', text: 'You really clicked 10000 times? Why?', achieved: false },
  9: { name: 'TOO FAR', text: `You didn't have to do this. Stop. . .`, achieved: false },
  10: { name: 'Unemployed', text: `I thought you were insane, but you're actually just unemployed`, achieved: false, type: 'Golden' },
};
// TO-DO: Revise names.

const SHIFT = 10;
const CHARSET =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZ" +
  "abcdefghijklmnopqrstuvwxyz" +
  "0123456789" +
  "!@#$%^&*()_+-=[]{}|;':\",./<>?`~\\";

const clickCounter = document.getElementById('clicks');
const cpsDisplay = document.getElementById('CPS');
const bestCpsDisplay = document.getElementById('bestCPS');
const usernameInput = document.getElementById('username');
const usernameSpan = document.getElementById('username-span');
const datalist = document.getElementById('saved-usernames');

function shiftChar(char, shift) {
  const index = CHARSET.indexOf(char);
  // Leave characters not in the set (like spaces or newlines) unchanged
  if (index === -1) return char;
  const length = CHARSET.length;
  const shifted = (((index + shift) % length) + length) % length;
  return CHARSET[shifted];
}

function encrypt(text, shift = SHIFT) {
  return [...text].map((char) => shiftChar(char, shift)).join('');
}

function decrypt(text, shift = SHIFT) {
  return [...text].map((char) => shiftChar(char, -shift)).join('');
}

// Safely parse encrypted storage (prevents crashes if unencrypted or corrupted data exists)
let userStats = {};
const rawStats = localStorage.getItem('userStats');
if (rawStats) {
  try {
    userStats = JSON.parse(decrypt(rawStats));
  } catch (e) {
    try {
      // Fallback in case older unencrypted data is still in localStorage
      userStats = JSON.parse(rawStats);
    } catch (err) {
      userStats = {};
    }
  }
}

let username = localStorage.getItem('lastUsername') || '';
let clicks = 0;
let cps = 0;
let bestCps = 0;
let bestCpsMult = 1;
let popupQueue = [];
let isShowingPopup = false;

function clickButton(amount = 1) {
  clicks += amount;
  cps += amount;
}

// Smoothly updates the on-screen counter at your monitor's refresh rate
function renderClicks() {
  if (clickCounter) {
    clickCounter.textContent = clicks;
  }
  requestAnimationFrame(renderClicks);
}

function updateBestCpsUI() {
  if (!bestCpsDisplay) return;
  if (bestCps === 0) {
    bestCpsDisplay.textContent = '0';
  } else if (bestCpsMult > 1) {
    bestCpsDisplay.textContent = `${bestCps} x ${bestCpsMult}`;
  } else {
    bestCpsDisplay.textContent = bestCps;
  }
}

function saveUserStats() {
  const activeUser = username || 'Guest';
  const achievedIds = Object.keys(achievements)
    .filter((id) => achievements[id].achieved)
    .map(Number);

  userStats[activeUser] = {
    bestCps,
    bestCpsMult,
    achievedIds,
    clicks,
  };
  localStorage.setItem('userStats', encrypt(JSON.stringify(userStats)));
}

function loadUserStats(name) {
  const targetUser = name || 'Guest';

  Object.keys(achievements).forEach((id) => {
    achievements[id].achieved = false;
  });

  if (userStats[targetUser]) {
    bestCps = userStats[targetUser].bestCps || 0;
    bestCpsMult = userStats[targetUser].bestCpsMult || 1;
    clicks = userStats[targetUser].clicks || 0;
    const savedIds = userStats[targetUser].achievedIds || [];
    savedIds.forEach((id) => {
      if (achievements[id]) {
        achievements[id].achieved = true;
      }
    });
  } else {
    bestCps = 0;
    bestCpsMult = 1;
    clicks = 0;
  }

  // Reset active CPS and clear pending popups when switching users
  cps = 0;
  if (cpsDisplay) cpsDisplay.textContent = '0';
  popupQueue = [];
  if (clickCounter) clickCounter.textContent = clicks;
  updateBestCpsUI();
}

function updateDropdown() {
  if (!datalist) return;
  datalist.innerHTML = '';
  Object.keys(userStats).forEach((name) => {
    if (name === 'Guest') return;
    const option = document.createElement('option');
    option.value = name;
    datalist.appendChild(option);
  });
}

// Initialize on page load (loads either lastUsername or Guest progress)
if (username && username !== 'Guest') {
  if (usernameSpan) usernameSpan.textContent = username;
  if (usernameInput) usernameInput.value = username;
  loadUserStats(username);
} else {
  username = '';
  if (usernameSpan) usernameSpan.textContent = 'Guest';
  loadUserStats('Guest');
}
updateDropdown();

// Drift-free 1-second CPS measurement loop
let lastCpsCheck = performance.now();
let expectedNextTick = lastCpsCheck + 1000;

function runCpsLoop() {
  const now = performance.now();
  const actualSeconds = (now - lastCpsCheck) / 1000;
  lastCpsCheck = now;

  // Normalize CPS to exact elapsed time so timer jitter doesn't skew 25,000 CPS
  const trueCps = actualSeconds > 0 ? Math.round(cps / actualSeconds) : 0;

  if (cpsDisplay) cpsDisplay.textContent = trueCps;
  if (trueCps > bestCps) {
    bestCps = trueCps;
    bestCpsMult = 1;
    updateBestCpsUI();
  } else if (trueCps === bestCps && trueCps !== 0) {
    bestCpsMult++;
    updateBestCpsUI();
  }

  checkAchievements(trueCps);
  saveUserStats(); // Saves once per second instead of 25,000 times per second
  cps = 0;

  // Self-correcting delay to eliminate cumulative timer drift
  expectedNextTick += 1000;
  const drift = now - (expectedNextTick - 1000);
  const nextDelay = Math.max(0, 1000 - drift);
  setTimeout(runCpsLoop, nextDelay);
}

setTimeout(runCpsLoop, 1000);

// Ensure progress is saved if the user closes or refreshes the tab mid-second
window.addEventListener('beforeunload', saveUserStats);

function submitUsername() {
  // Save current user's progress before switching
  saveUserStats();

  const inputVal = usernameInput.value.trim();
  if (!inputVal || inputVal.toLowerCase() === 'guest') {
    username = '';
    if (usernameSpan) usernameSpan.textContent = 'Guest';
    localStorage.removeItem('lastUsername');
    loadUserStats('Guest');
    usernameInput.blur();
    return;
  }

  const existingUser = Object.keys(userStats).find(
    (name) => name.toLowerCase() === inputVal.toLowerCase()
  );

  if (existingUser) {
    username = existingUser;
  } else {
    // New user: carry over current Guest clicks/stats if currently playing as Guest
    const wasGuest = !username;
    username = inputVal;
    const currentAchieved = Object.keys(achievements)
      .filter((id) => achievements[id].achieved)
      .map(Number);

    userStats[username] = wasGuest
      ? { bestCps, bestCpsMult, achievedIds: currentAchieved, clicks }
      : { bestCps: 0, bestCpsMult: 1, achievedIds: [], clicks: 0 };

    if (wasGuest) {
      delete userStats['Guest'];
    }

    localStorage.setItem('userStats', encrypt(JSON.stringify(userStats)));
    updateDropdown();
  }

  localStorage.setItem('lastUsername', username);
  if (usernameSpan) usernameSpan.textContent = username;
  usernameInput.value = username;
  loadUserStats(username);
  usernameInput.blur();
}

if (usernameInput) {
  usernameInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      submitUsername();
    }
  });
  usernameInput.addEventListener('change', submitUsername);
}

function showPopup(message) {
  popupQueue.push(message);
  if (!isShowingPopup) {
    processPopupQueue();
  }
}

function processPopupQueue() {
  if (popupQueue.length === 0) {
    isShowingPopup = false;
    return;
  }
  isShowingPopup = true;
  const message = popupQueue.shift();
  const popup = document.getElementById('bottom-popup');
  if (!popup) {
    isShowingPopup = false;
    return;
  }
  popup.textContent = message;
  popup.classList.add('show');
  setTimeout(() => {
    popup.classList.remove('show');
    setTimeout(() => {
      processPopupQueue();
    }, 300);
  }, 4000);
}

function unlockAchievement(id) {
  if (achievements[id] && !achievements[id].achieved) {
    achievements[id].achieved = true;
    showPopup(SAP(id));
    saveUserStats();
  }
}

function checkAchievements(currentCps = cps) {
  if (clicks >= 1) unlockAchievement(1);
  if (currentCps >= 10) unlockAchievement(2);
  if (clicks >= 100) unlockAchievement(3);
  if (clicks >= 1000) unlockAchievement(4);
  if (currentCps >= 15) unlockAchievement(5);
  if (currentCps >= 20) unlockAchievement(6);
  if (currentCps >= 200) unlockAchievement(7);
  if (clicks >= 10000) unlockAchievement(8);
  if (clicks >= 50000) unlockAchievement(9);
  if (clicks >= 100000) unlockAchievement(10);
}

function SAP(ID) {
  const achName = achievements[ID].name;
  const achText = achievements[ID].text;
  return `Achieved: ${achName} - ${achText}`;
}

let autoclick = false;
let intervalId = null;
const dialog = document.getElementById('autoclicker-dialog');
const form = dialog ? dialog.querySelector('form') : null;
const cpsInput = document.getElementById('cps-input');
const cancelBtn = document.getElementById('cancel-btn');

function startAutoclicker(clicksPerSecond) {
  if (autoclick) stopAutoclicker(); // Prevent overlapping intervals

  const MAX_CPS = 25000;
  const safeCps = Math.min(Math.max(clicksPerSecond, 1), MAX_CPS);
  autoclick = true;

  const startTime = performance.now();
  let totalClicksFired = 0;

  intervalId = setInterval(() => {
    const elapsedSeconds = (performance.now() - startTime) / 1000;
    const targetClicks = Math.floor(safeCps * elapsedSeconds);
const clicksToRun = targetClicks - totalClicksFired;
if (clicksToRun > 0) {
clickButton(clicksToRun);
totalClicksFired += clicksToRun;
}
}, 4);
console.log(`Autoclicker ON (${safeCps} CPS)`);
}
function stopAutoclicker() {
autoclick = false;
clearInterval(intervalId);
intervalId = null;
console.log('Autoclicker OFF');
}
// Start clicking when the form is submitted
if (form) {
form.addEventListener('submit', () => {
const cpsVal = Number(cpsInput.value);
if (cpsVal > 0) {
startAutoclicker(cpsVal);
}
});
}
// Close popup without starting if Cancel is clicked
if (cancelBtn) {
cancelBtn.addEventListener('click', () => {
dialog.close();
});
}
// Toggle on Alt + Shift + X
document.addEventListener('keydown', (event) => {
if (event.altKey && event.shiftKey && event.key.toLowerCase() === 'x') {
event.preventDefault();
if (autoclick) {
stopAutoclicker();
} else if (dialog && !dialog.open) {
dialog.showModal();
}
}
});
// Start the click display animation loop
requestAnimationFrame(renderClicks);
