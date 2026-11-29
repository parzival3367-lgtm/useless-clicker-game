const achievements = {
  1: {
    name: 'Click',
    text: 'Click 1 time.',
    achieved: false,
  },
  2: {
    name: 'speed racer',
    text: 'Have a best of at least 10 CPS',
    achieved: false,
  },
  
  // Example of adding more:
  // 2: { name: 'Speedster', text: 'Reach 10 CPS.', achieved: false },
};

const clickCounter = document.getElementById('clicks');
const cpsDisplay = document.getElementById('CPS');
const bestCpsDisplay = document.getElementById('bestCPS');
const usernameInput = document.getElementById('username');
const usernameSpan = document.getElementById('username-span');
const datalist = document.getElementById('saved-usernames');

// Stores users as: { Username: { bestCps: 10, bestCpsMult: 2, achievedIds: [1] } }
let userStats = JSON.parse(localStorage.getItem('userStats')) || {};
let username = localStorage.getItem('lastUsername') || '';

let clicks = 0;
let cps = 0;
let bestCps = 0;
let bestCpsMult = 1;

let popupQueue = [];
let isShowingPopup = false;

function clickButton() {
  clicks++;
  cps++;
  clickCounter.textContent = clicks;
  checkAchievements();
  saveUserStats();
}

function updateBestCpsUI() {
  if (bestCps === 0) {
    bestCpsDisplay.textContent = '0';
  } else if (bestCpsMult > 1) {
    bestCpsDisplay.textContent = `${bestCps} x ${bestCpsMult}`;
  } else {
    bestCpsDisplay.textContent = bestCps;
  }
}

function saveUserStats() {
  if (username) {
    const achievedIds = Object.keys(achievements)
      .filter((id) => achievements[id].achieved)
      .map(Number);

    userStats[username] = { bestCps, bestCpsMult, achievedIds, clicks };
    localStorage.setItem('userStats', JSON.stringify(userStats));
  }
}

function loadUserStats(name) {
  Object.keys(achievements).forEach((id) => {
    achievements[id].achieved = false;
  });

  if (name && userStats[name]) {
    bestCps = userStats[name].bestCps || 0;
    bestCpsMult = userStats[name].bestCpsMult || 1;
    clicks = userStats[name].clicks || 0;
    const savedIds = userStats[name].achievedIds || [];
    savedIds.forEach((id) => {
      if (achievements[id]) {
        achievements[id].achieved = true;
      }
    });
  } else {
    bestCps = 0;
    bestCpsMult = 1;
    clicks = 0; // Reset clicks for new users or Guest
  }

  clickCounter.textContent = clicks; // Update the UI immediately
  updateBestCpsUI();
}

function updateDropdown() {
  datalist.innerHTML = '';
  Object.keys(userStats).forEach((name) => {
    const option = document.createElement('option');
    option.value = name;
    datalist.appendChild(option);
  });
}

if (username) {
  usernameSpan.textContent = username;
  usernameInput.value = username;
  loadUserStats(username);
}
updateDropdown();

const CPSLoop = setInterval(() => {
  cpsDisplay.textContent = cps;

  if (cps > bestCps) {
    bestCps = cps;
    bestCpsMult = 1;
    updateBestCpsUI();
    saveUserStats();
  } else if (cps === bestCps && cps !== 0) {
    bestCpsMult++;
    updateBestCpsUI();
    saveUserStats();
  }

  checkAchievements();
  cps = 0;
}, 1000);

function submitUsername() {
  const inputVal = usernameInput.value.trim();

  if (!inputVal) {
    username = '';
    usernameSpan.textContent = 'Guest';
    localStorage.removeItem('lastUsername');
    loadUserStats('');
    usernameInput.blur();
    return;
  }

  const existingUser = Object.keys(userStats).find(
    (name) => name.toLowerCase() === inputVal.toLowerCase()
  );

  if (existingUser) {
    username = existingUser;
  } else {
    username = inputVal;
    userStats[username] = { bestCps: 0, bestCpsMult: 1, achievedIds: [] };
    localStorage.setItem('userStats', JSON.stringify(userStats));
    updateDropdown();
  }

  localStorage.setItem('lastUsername', username);
  usernameSpan.textContent = username;
  usernameInput.value = username;
  loadUserStats(username);
  usernameInput.blur();
}

usernameInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    event.preventDefault();
    submitUsername();
  }
});

usernameInput.addEventListener('change', submitUsername);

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

function checkAchievements() {
  if (clicks >= 1) {
    unlockAchievement(1);
  }
  if (CPS === >=10){
    unlockAchievment(2);
  }
}

function SAP(ID) {
  const achName = achievements[ID].name;
  const achText = achievements[ID].text;
  return `Achieved: ${achName} - ${achText}`;
}

