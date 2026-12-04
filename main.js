throw "hello";
throw "please don't hack";
// DO NOT READ, CIA SECRETS
const achievements = {
  1: { name: 'Click', text: 'Click 1 time.', achieved: false },
  2: { name: 'Speed Racer', text: 'Reach 10 CPS', achieved: false },
  3: { name: 'Clickster', text: 'Click 100 times', achieved: false },
  4: { name: 'Click Mania', text: 'Click 1000 times, Wow!', achieved: false },
  5: { name: 'Speed Demon', text: 'Reach 15 CPS for some reason', achieved: false },
  6: { name: 'Speed God', text: 'How did you even reach 20 CPS', achieved: false, type: 'Golden' },
  7: { name: 'Hacker', text: 'You hacked. I am VERY dissapointed with you.', achieved: false, type: 'Hacker' },
  8: { name: 'Click Dedication', text: 'You really clicked 10000 times? Why?', achieved: false },
  9: { name: 'TOO FAR', text: `You didn't have to do this. Stop. . .`, achieved: false },
  10: { name: 'Unemployed', text: `I thought you were insane, but you're actually just unemployed`, achieved: false, type: 'Golden' },
};
// TO-DO: Revise names.

const SHIFT = 10;
const CHARSET =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZ' +
  'abcdefghijklmnopqrstuvwxyz' +
  '0123456789' +
  "!@#$%^&*()_+-=[]{}|;':\",./<>?`~\\";


const clickCounter = document.getElementById('clicks');
const cpsDisplay = document.getElementById('CPS');
const bestCpsDisplay = document.getElementById('bestCPS');
const usernameInput = document.getElementById('username');
const usernameSpan = document.getElementById('username-span');
const datalist = document.getElementById('saved-usernames');

function shiftChar(char, shift) {
  const index = CHARSET.indexOf(char);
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
let popupHideTimer = null;
let popupNextTimer = null;

function clickButton(amount = 1) {
  clicks += amount;
  cps += amount;
  if (amount > 1){
    hacker = true;
    unlockAchievement(7);
    hackMsg();
  }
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

function clearPopupState() {
  popupQueue = [];
  isShowingPopup = false;
  clearTimeout(popupHideTimer);
  clearTimeout(popupNextTimer);

  const popup = document.getElementById('bottom-popup');
  if (popup) {
    popup.classList.remove('show', 'golden', 'hacker');
  }
}

function loadUserStats(name) {
  const targetUser = name || 'Guest';
  Object.keys(achievements).forEach((id) => {
    achievements[id].achieved = false;
  });

  // Fix: Use Object.hasOwn to prevent prototype collisions (e.g., "toString", "constructor")
  if (Object.hasOwn(userStats, targetUser)) {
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

  // Reset active CPS and clean up any active/pending popups when switching users
  cps = 0;
  if (cpsDisplay) cpsDisplay.textContent = '0';
  clearPopupState();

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
  saveUserStats();
  cps = 0;

  // Fix: Prevent rapid-fire catch-up loops if the browser throttled background tabs
  expectedNextTick += 1000;
  const drift = now - (expectedNextTick - 1000);
  if (drift > 1000) {
    expectedNextTick = now + 1000;
    setTimeout(runCpsLoop, 1000);
  } else {
    const nextDelay = Math.max(0, 1000 - drift);
    setTimeout(runCpsLoop, nextDelay);
  }
}

setTimeout(runCpsLoop, 1000);

// Reset clock cleanly when returning to the tab
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    lastCpsCheck = performance.now();
    expectedNextTick = lastCpsCheck + 1000;
  }
});

// Ensure progress is saved if the user closes or refreshes the tab mid-second
window.addEventListener('beforeunload', saveUserStats);

let isSubmittingUsername = false;

function submitUsername() {
  // Fix: Guard against double-firing when Enter triggers blur -> change
  if (isSubmittingUsername || !usernameInput) return;
  isSubmittingUsername = true;

  try {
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
    loadUserStats(username);
    usernameInput.blur();
  } finally {
    isSubmittingUsername = false;
  }
}

if (usernameInput) {
  usernameInput.addEventListener('change', submitUsername);
}
// --- Achievements & Popups ---
function SAP(ID) {
  const ach = achievements[ID];
  if (!ach) return '';
  return `Achieved: ${ach.name} - ${ach.text}`;
}

function unlockAchievement(id) {
  const ach = achievements[id];
  if (!ach || ach.achieved) return;

  ach.achieved = true;
  saveUserStats();

  // Print achievement unlock to the terminal dialog
  addMessage(SAP(id), 'system');

  // Queue the bottom screen popup
  popupQueue.push(ach);
  processPopupQueue();
}

function processPopupQueue() {
  if (isShowingPopup || popupQueue.length === 0) return;

  const popup = document.getElementById('bottom-popup');
  if (!popup) return;

  isShowingPopup = true;
  const ach = popupQueue.shift();

  // Reset previous tier classes and apply new one if applicable
  popup.classList.remove('golden', 'hacker');
  if (ach.type) {
    popup.classList.add(ach.type.toLowerCase());
  }

  popup.textContent = `${ach.name}: ${ach.text}`;
  popup.classList.add('show');

  popupHideTimer = setTimeout(() => {
    popup.classList.remove('show');
    popupNextTimer = setTimeout(() => {
      isShowingPopup = false;
      processPopupQueue();
    }, 400);
  }, 3000);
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

renderClicks();

// --- Terminal Dialog Controls & Commands ---
const dialog = document.getElementById('terminalDialog');
const openBtn = document.getElementById('openBtn');
const closeBtn = document.getElementById('closeBtn');
const form = document.getElementById('terminalForm');
const input = document.getElementById('userInput');
const messageBox = document.getElementById('messageBox');

if (dialog && openBtn && input) {
  openBtn.addEventListener('click', () => {
    dialog.showModal();
    input.focus();
  });
}

if (dialog && closeBtn) {
  closeBtn.addEventListener('click', () => {
    dialog.close();
  });
}

function addMessage(text, sender) {
  if (!messageBox) return null;
  const msgDiv = document.createElement('div');
  msgDiv.classList.add('message', sender);
  msgDiv.textContent = text;
  messageBox.appendChild(msgDiv);
  messageBox.scrollTop = messageBox.scrollHeight;
  return msgDiv; // Returned so we can remove the thinking bubble later
}

const greetings = ['hello', 'hey', 'yo', 'salutations', 'hi', 'what up', 'whats up'];
let isChatOpen = false;

function handleChat(rawText) {
  const lowerMsg = rawText.toLowerCase().trim();

  // Allow exiting chat mode back to normal terminal commands
  if (lowerMsg === '/exit' || lowerMsg === 'exit') {
    isChatOpen = false;
    if (input) input.placeholder = 'Enter command...';
    addMessage('--- Chat closed. Returned to terminal. ---', 'system');
    return;
  }

  // Check if the message includes any keyword from your greetings array
  const hasGreeting = greetings.some((greeting) => lowerMsg.includes(greeting));

  // Create thinking bubble and disable input while waiting
  const thinkingBubble = addMessage('System is thinking...', 'system');
  if (input) input.disabled = true;

  // Wait 2 seconds before replying
  setTimeout(() => {
    if (thinkingBubble) thinkingBubble.remove();

    const activeUser = username || 'Guest';

    if (hasGreeting) {
      addMessage(`Hello ${activeUser}!`, 'system');
    } else {
      addMessage("I didn't recognize any keywords.", 'system');
    }

    if (input) {
      input.disabled = false;
      input.focus();
    }
  }, 2000);
}

function handleCommand(rawText) {
  const cmd = rawText.toLowerCase().trim();

  // If chat mode is active, route messages to the chat handler
  if (isChatOpen) {
    handleChat(rawText);
    return;
  }

  if (cmd === '/help' || cmd === 'help') {
    addMessage(
      'Available commands: /stats, /achievements, /reset, /clear, /chat',
      'system'
    );
    return;
  }

  if (cmd === '/stats' || cmd === 'stats') {
    const activeUser = username || 'Guest';
    const unlockedCount = Object.values(achievements).filter((a) => a.achieved).length;
    const totalCount = Object.keys(achievements).length;
    addMessage(
      `User: ${activeUser} | Clicks: ${clicks} | Best CPS: ${bestCps} (x${bestCpsMult}) | Achievements: ${unlockedCount}/${totalCount}`,
      'system'
    );
    return;
  }

  if (cmd === '/achievements' || cmd === 'achievements') {
    const unlockedIds = Object.keys(achievements).filter(
      (id) => achievements[id].achieved
    );
    if (unlockedIds.length === 0) {
      addMessage('No achievements unlocked yet.', 'system');
    } else {
      unlockedIds.forEach((id) => addMessage(SAP(id), 'system'));
    }
    return;
  }

  if (cmd === '/reset' || cmd === 'reset') {
    clicks = 0;
    cps = 0;
    bestCps = 0;
    bestCpsMult = 1;
    hacker = false;
    
    Object.keys(achievements).forEach((id) => {
      achievements[id].achieved = false;
    });
    if (cpsDisplay) cpsDisplay.textContent = '0';
    updateBestCpsUI();
    clearPopupState();
    saveUserStats();
    addMessage('Progress and achievements have been reset.', 'system');
    return;
  }

  if (cmd === '/clear' || cmd === 'clear') {
    if (messageBox) messageBox.innerHTML = '';
    return;
  }

  if (cmd === '/chat' || cmd === 'chat') {
    isChatOpen = true;
    if (input) input.placeholder = 'Type a message (or /exit)...';
    addMessage('--- Chat opened. Type /exit to leave. ---', 'system');
    return;
  }

  addMessage(`Unknown command: "${rawText}". Type /help for a list of commands.`, 'system');
}

if (form && input && messageBox) {
  // Welcome message on load
  addMessage('Terminal ready. Type /help for commands.', 'system');

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text) return;
    addMessage(text, 'user');
    input.value = '';
    setTimeout(() => {
      handleCommand(text);
    }, 150);
  });
}
// Do yo like the chat feature??

let animationId;
let hacker = false;

function hackMsg() {
  addMessage('Nice try, Hacker.', 'System');
  
  
  if (hacker === true) { 
    animationId = requestAnimationFrame(hackMsg);
    throw "Hacker";
  } else {
    stopHackMsg(); 
  }
}

function stopHackMsg() {
  cancelAnimationFrame(animationId);
}


animationId = requestAnimationFrame(hackMsg);

function hack(){
    hacker = true;
    unlockAchievement(7);
    hackMsg();
}
