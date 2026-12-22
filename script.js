// ===================================
// LUMAHOME - SMART LIGHT CONTROLLER
// ===================================

const roomCards = document.querySelectorAll(".room-card");
const totalLights = document.getElementById("totalLights");
const activeLights = document.getElementById("activeLights");
const energyUsage = document.getElementById("energyUsage");
const energyDetail = document.getElementById("energyDetail");
const allLightsBtn = document.getElementById("allLightsBtn");
const activityList = document.getElementById("activityList");

const POWER_PER_LIGHT = 12;

// Load saved settings
let savedSettings = {};

try {
    savedSettings = JSON.parse(
        localStorage.getItem("lumaHomeSettings") || "{}"
    );
} catch {
    savedSettings = {};
}

// Activity history
let activities = [];

try {
    activities = JSON.parse(
        localStorage.getItem("lumaHomeActivity") || "[]"
    );

    if (!Array.isArray(activities)) activities = [];
} catch {
    activities = [];
}

// Update activity history
function addActivity(message) {
    const time = new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit"
    });

    activities.unshift(`${time} — ${message}`);
    activities = activities.slice(0, 8);

    localStorage.setItem(
        "lumaHomeActivity",
        JSON.stringify(activities)
    );

    renderActivities();
}

// Display activity history
function renderActivities() {
    activityList.innerHTML = "";

    if (activities.length === 0) {
        activityList.innerHTML = "<li>No activity yet.</li>";
        return;
    }

    activities.forEach(activity => {
        const li = document.createElement("li");
        li.textContent = activity;
        activityList.appendChild(li);
    });
}

// Save settings
function saveSettings() {
    const settings = {};

    roomCards.forEach(card => {
        settings[card.dataset.room] = {
            on: card.classList.contains("is-on"),
            brightness: Number(
                card.querySelector(".brightness").value
            )
        };
    });

    localStorage.setItem(
        "lumaHomeSettings",
        JSON.stringify(settings)
    );
}

// Update dashboard statistics
function updateDashboard() {
    let activeCount = 0;
    let totalPower = 0;

    roomCards.forEach(card => {
        if (card.classList.contains("is-on")) {
            activeCount++;

            const brightness = Number(
                card.querySelector(".brightness").value
            );

            totalPower += POWER_PER_LIGHT * brightness / 100;
        }
    });

    totalLights.textContent = roomCards.length;
    activeLights.textContent = activeCount;
    energyUsage.textContent = Math.round(totalPower) + " W";
    energyDetail.textContent = Math.round(totalPower) + " W";

    allLightsBtn.textContent =
        activeCount === roomCards.length
            ? "Turn All Off"
            : "Turn All On";

    saveSettings();
}

// Change one light
function setLight(card, turnOn, brightness = null) {
    const status = card.querySelector(".status");
    const button = card.querySelector(".toggle-btn");
    const slider = card.querySelector(".brightness");

    card.classList.toggle("is-on", turnOn);

    if (brightness !== null) {
        slider.value = brightness;
    } else if (turnOn && Number(slider.value) === 0) {
        slider.value = 100;
    }

    if (!turnOn) {
        slider.value = 0;
    }

    status.textContent = turnOn ? "ON" : "OFF";
    button.textContent = turnOn ? "Turn Off" : "Turn On";

    updateDashboard();
}

// Individual light switches
roomCards.forEach(card => {
    const button = card.querySelector(".toggle-btn");
    const slider = card.querySelector(".brightness");
    const roomName = card.dataset.room;

    button.addEventListener("click", () => {
        const isCurrentlyOn = card.classList.contains("is-on");

        setLight(card, !isCurrentlyOn);

        addActivity(
            `${roomName} light turned ${isCurrentlyOn ? "OFF" : "ON"}`
        );
    });

    slider.addEventListener("input", () => {
        const brightness = Number(slider.value);

        if (brightness === 0) {
            setLight(card, false);
        } else {
            setLight(card, true, brightness);
        }

        updateDashboard();
    });
});

// Master light switch
allLightsBtn.addEventListener("click", () => {
    const allOn = [...roomCards].every(card =>
        card.classList.contains("is-on")
    );

    roomCards.forEach(card => {
        setLight(card, !allOn);
    });

    addActivity(
        allOn
            ? "All lights turned OFF"
            : "All lights turned ON"
    );
});

// Lighting scenes
const scenes = {
    Relax: [30, 40, 0, 0],
    Focus: [100, 100, 100, 0],
    Reading: [80, 100, 0, 0],
    Night: [0, 15, 0, 0],
    Movie: [15, 0, 0, 0],
    Custom: [70, 70, 70, 70]
};

document.querySelectorAll(".scene-btn").forEach(button => {
    button.addEventListener("click", () => {
        const sceneName = button.dataset.scene;
        const brightnessValues = scenes[sceneName];

        if (!brightnessValues) return;

        roomCards.forEach((card, index) => {
            const brightness = brightnessValues[index];

            setLight(
                card,
                brightness > 0,
                brightness
            );
        });

        document.querySelectorAll(".scene-btn").forEach(btn => {
            btn.classList.remove("selected");
        });

        button.classList.add("selected");

        addActivity(`${sceneName} scene activated`);
    });
});

// Restore saved lights
roomCards.forEach(card => {
    const room = savedSettings[card.dataset.room];

    if (room && typeof room === "object") {
        const brightness = Math.max(
            0,
            Math.min(100, Number(room.brightness) || 0)
        );

        setLight(
            card,
            Boolean(room.on) && brightness > 0,
            brightness
        );
    }
});

// Initial dashboard setup
totalLights.textContent = roomCards.length;

renderActivities();
updateDashboard();
// ======================================
// LUMAHOME - AUTOMATIC LIGHT SCHEDULING
// ======================================

const scheduleForm = document.getElementById("scheduleForm");
const scheduleList = document.getElementById("scheduleList");

let schedules = [];

try {
    schedules = JSON.parse(
        localStorage.getItem("lumaHomeSchedules") || "[]"
    );

    if (!Array.isArray(schedules)) schedules = [];
} catch {
    schedules = [];
}

// Save schedules
function saveSchedules() {
    localStorage.setItem(
        "lumaHomeSchedules",
        JSON.stringify(schedules)
    );
}

// Display saved schedules
function renderSchedules() {
    scheduleList.innerHTML = "";

    if (schedules.length === 0) {
        scheduleList.innerHTML =
            "<p>No schedules created yet.</p>";
        return;
    }

    schedules.forEach(schedule => {
        const item = document.createElement("div");

        item.className = "schedule-item";

        if (!schedule.enabled) {
            item.classList.add("disabled");
        }

        const info = document.createElement("div");
        info.className = "schedule-info";

        const title = document.createElement("strong");
        title.textContent =
            `${schedule.room} — Turn ${schedule.action}`;

        const detail = document.createElement("span");
        detail.textContent =
            `${schedule.time} | ${schedule.enabled ? "Enabled" : "Disabled"}`;

        info.append(title, detail);

        const actions = document.createElement("div");
        actions.className = "schedule-actions";

        const toggle = document.createElement("button");
        toggle.textContent = schedule.enabled ? "Disable" : "Enable";

        toggle.addEventListener("click", () => {
            schedule.enabled = !schedule.enabled;
            saveSchedules();
            renderSchedules();
        });

        const remove = document.createElement("button");
        remove.textContent = "Delete";
        remove.className = "delete-schedule";

        remove.addEventListener("click", () => {
            schedules = schedules.filter(
                s => s.id !== schedule.id
            );

            saveSchedules();
            renderSchedules();
        });

        actions.append(toggle, remove);
        item.append(info, actions);

        scheduleList.appendChild(item);
    });
}

// Add a new schedule
scheduleForm.addEventListener("submit", event => {
    event.preventDefault();

    const room = document.getElementById("scheduleRoom").value;
    const action = document.getElementById("scheduleAction").value;
    const time = document.getElementById("scheduleTime").value;

    if (!time) {
        alert("Please select a schedule time.");
        return;
    }

    if (schedules.length >= 50) {
        alert("Maximum 50 schedules allowed.");
        return;
    }

    const newSchedule = {
        id: Date.now().toString() + Math.random().toString(36).slice(2),
        room,
        action,
        time,
        enabled: true,
        lastRunDate: null
    };

    schedules.push(newSchedule);

    saveSchedules();
    renderSchedules();

    addActivity(
        `${room} light scheduled to turn ${action} at ${time}`
    );

    scheduleForm.reset();
});

// Execute scheduled actions
function checkSchedules() {
    const now = new Date();

    const currentTime = [
        String(now.getHours()).padStart(2, "0"),
        String(now.getMinutes()).padStart(2, "0")
    ].join(":");

    const today = [
        now.getFullYear(),
        String(now.getMonth() + 1).padStart(2, "0"),
        String(now.getDate()).padStart(2, "0")
    ].join("-");

    schedules.forEach(schedule => {
        if (!schedule.enabled) return;

        if (schedule.time !== currentTime) return;

        if (schedule.lastRunDate === today) return;

        const card = [...roomCards].find(
            item => item.dataset.room === schedule.room
        );

        if (!card) return;

        setLight(
            card,
            schedule.action === "ON"
        );

        schedule.lastRunDate = today;

        addActivity(
            `Automatic schedule: ${schedule.room} turned ${schedule.action}`
        );

        saveSchedules();
    });
}

// Start scheduler
renderSchedules();
checkSchedules();
setInterval(checkSchedules, 1000);
// ======================================
// SETTINGS AND PREFERENCES
// ======================================

const homeNameInput = document.getElementById("homeNameInput");
const defaultBrightness = document.getElementById("defaultBrightness");
const soundToggle = document.getElementById("soundToggle");
const saveSettingsButton = document.getElementById("saveSettings");
const resetDashboardButton = document.getElementById("resetDashboard");
const settingsMessage = document.getElementById("settingsMessage");

let preferences = {};

try {
    preferences = JSON.parse(
        localStorage.getItem("lumaHomePreferences") || "{}"
    );
} catch {
    preferences = {};
}

homeNameInput.value = preferences.homeName || "LumaHome";
defaultBrightness.value = preferences.defaultBrightness || 100;
soundToggle.checked = Boolean(preferences.soundEnabled);

function savePreferences() {
    preferences = {
        homeName: homeNameInput.value.trim() || "LumaHome",
        defaultBrightness: Number(defaultBrightness.value),
        soundEnabled: soundToggle.checked
    };

    localStorage.setItem(
        "lumaHomePreferences",
        JSON.stringify(preferences)
    );

    document.querySelector(".logo").textContent =
        "✦ " + preferences.homeName;

    settingsMessage.textContent = "Preferences saved successfully.";
}

saveSettingsButton.addEventListener("click", savePreferences);

resetDashboardButton.addEventListener("click", () => {
    if (!confirm("Reset all dashboard data?")) return;

    localStorage.removeItem("lumaHomeSettings");
    localStorage.removeItem("lumaHomePreferences");
    localStorage.removeItem("lumaHomeActivity");
    localStorage.removeItem("lumaHomeSchedules");

    location.reload();
});

document.querySelector(".logo").textContent =
    "✦ " + (preferences.homeName || "LumaHome");
    // ======================================
// ENERGY ANALYTICS
// ======================================

const electricityRate = 8; // Example ₹ per kWh

const chartCanvas = document.getElementById("energyChart");
const costDisplay = document.getElementById("estimatedCost");

let energyChart;

if (chartCanvas && window.Chart) {
    energyChart = new Chart(chartCanvas, {
        type: "line",
        data: {
            labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
            datasets: [{
                label: "Estimated energy (kWh)",
                data: [1.2, 1.8, 1.4, 2.1, 1.7, 2.4, 1.9],
                borderColor: "#c4f06a",
                backgroundColor: "rgba(196,240,106,0.12)",
                fill: true,
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    labels: { color: "#f3f5f8" }
                }
            },
            scales: {
                x: {
                    ticks: { color: "#929cab" },
                    grid: { color: "#29313d" }
                },
                y: {
                    beginAtZero: true,
                    ticks: { color: "#929cab" },
                    grid: { color: "#29313d" }
                }
            }
        }
    });
}

function updateEnergyCost() {
    const currentPower = Number(
        energyUsage.textContent.replace(" W", "")
    );

    // Illustrative one-hour estimate, not measured usage.
    const estimatedKWh = currentPower / 1000;

    const estimatedCost = estimatedKWh * electricityRate;

    costDisplay.textContent =
        `Estimated cost per hour: ₹${estimatedCost.toFixed(2)}`;
}

const originalUpdateDashboard = updateDashboard;

updateDashboard = function () {
    originalUpdateDashboard();
    updateEnergyCost();
};

updateEnergyCost();
// ======================================
// ACTIVITY HISTORY MANAGEMENT
// ======================================

const clearActivityButton = document.getElementById("clearActivity");

clearActivityButton.addEventListener("click", () => {
    if (!confirm("Clear all activity history?")) return;

    activities = [];

    localStorage.setItem(
        "lumaHomeActivity",
        JSON.stringify(activities)
    );
    renderActivities();
});
// ======================================
// MASTER BRIGHTNESS
// ======================================

const masterBrightness = document.getElementById("masterBrightness");

masterBrightness.addEventListener("input", () => {
    const value = Number(masterBrightness.value);

    roomCards.forEach(card => {
        if (card.classList.contains("is-on")) {
            setLight(card, true, value);
        }
    });

    addActivity(`Master brightness changed to ${value}%`);
});

// ======================================
// NOTIFICATION SYSTEM
// ======================================

const notificationBox = document.createElement("div");

notificationBox.id = "lumaNotification";
notificationBox.setAttribute("role", "status");
notificationBox.setAttribute("aria-live", "polite");

document.body.appendChild(notificationBox);

function showNotification(message) {
    notificationBox.textContent = message;
    notificationBox.classList.add("show");

    clearTimeout(showNotification.timer);

    showNotification.timer = setTimeout(() => {
        notificationBox.classList.remove("show");
    }, 2500);
}

// Example: notify when a light changes.
roomCards.forEach(card => {
    card.querySelector(".toggle-btn").addEventListener("click", () => {
        showNotification(
            `${card.dataset.room} light updated`
        );
    });
});