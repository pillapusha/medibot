const API = ""; // same-origin backend
let currentUser = null;

/* ================= ALARM ================= */
const alarmAudio = new Audio("/sounds/alarm.wav");
alarmAudio.loop = true;

/* ================= INIT ================= */
renderHome();

/* ================= NAVBAR ================= */
function renderNavbar() {
  return `
    <div class="flex flex-wrap gap-3 mb-6 border-b pb-3">
      <button class="btn" onclick="renderHome()">🏠 Home</button>
      <button class="btn" onclick="renderSymptoms()">🩺 Symptoms</button>
      <button class="btn" onclick="renderAppointment()">📅 Appointment</button>
      <button class="btn" onclick="renderReminder()">⏰ Reminder</button>
    </div>
  `;
}

/* ================= HOME ================= */
function renderHome() {
  currentUser = null;

  app.innerHTML = `
    <h1 class="text-3xl font-bold mb-6 text-center">🩺 MediBot AI</h1>

    <div class="card max-w-md mx-auto">
      <label class="font-medium">Name</label>
      <input id="name" class="input mt-1" placeholder="Enter your name" />

      <label class="font-medium mt-4 block">Role</label>
      <select id="role" class="input mt-1">
        <option value="patient">Patient</option>
        <option value="doctor">Doctor</option>
      </select>

      <button onclick="submitUser()" class="btn btn-primary w-full mt-6">
        Submit
      </button>
    </div>
  `;
}

/* ================= SUBMIT ================= */
async function submitUser() {
  const name = document.getElementById("name").value.trim();
  const role = document.getElementById("role").value;

  if (!name) return alert("Please enter your name");

  const res = await fetch(`${API}/api/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, role })
  });

  currentUser = await res.json();

  role === "doctor" ? renderDoctorUI() : renderSymptoms();
}

/* ================= SYMPTOMS ================= */
function renderSymptoms() {
  if (!currentUser) return renderHome();

  app.innerHTML = `
    ${renderNavbar()}

    <div class="card">
      <h3 class="text-xl font-semibold mb-3">🩺 Symptom Checker</h3>

      <textarea id="symptoms" class="textarea"
        placeholder="Enter symptoms like fever, headache..."></textarea>

      <select id="lang" class="input mt-3">
        <option>English</option>
        <option>Hindi</option>
        <option>Telugu</option>
      </select>

      <button onclick="analyze()" class="btn btn-primary mt-4">
        Analyze Symptoms
      </button>
    </div>

    <div id="result"></div>
  `;
}

/* ================= ANALYZE ================= */
async function analyze() {
  const symptoms = document.getElementById("symptoms").value.trim();
  const language = document.getElementById("lang").value;

  if (!symptoms) return alert("Enter symptoms");

  result.innerHTML = "⏳ Analyzing...";

  const res = await fetch(`${API}/api/analyze`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      userId: currentUser.id,
      symptoms,
      language
    })
  });

  const data = await res.json();
  if (data.error) {
    result.innerHTML = `<p class="text-red-600">${data.error}</p>`;
    return;
  }

  result.innerHTML = `
    <div class="card mt-4">
      <h3 class="font-semibold mb-2">AI Assessment</h3>
      <ul class="list-disc list-inside mb-3">
        ${data.conditions.map(c => `
          <li><b>${c.name}</b> — ${c.probability}</li>
        `).join("")}
      </ul>
      <p><b>Severity:</b> ${data.severity}</p>
      <ul class="list-disc list-inside mt-2">
        ${data.recommendations.map(r => `<li>${r}</li>`).join("")}
      </ul>
      ${
        data.emergency
          ? `<p class="text-red-700 font-semibold mt-3">🚨 Emergency detected</p>`
          : `<p class="text-green-700 mt-3">✅ No emergency</p>`
      }
    </div>
  `;
}

/* ================= APPOINTMENT ================= */
function renderAppointment() {
  if (!currentUser) return renderHome();

  app.innerHTML = `
    ${renderNavbar()}

    <div class="card">
      <h3 class="text-xl font-semibold mb-3">📅 Book Appointment</h3>

      <input id="doctor" class="input" placeholder="Doctor name" />
      <input id="apptDate" type="date" class="input mt-3" />
      <input id="apptTime" type="time" class="input mt-3" />

      <button onclick="bookAppointment()" class="btn btn-primary mt-4">
        Book Appointment
      </button>

      <div id="appointmentStatus" class="mt-3"></div>
    </div>
  `;
}

function bookAppointment() {
  appointmentStatus.innerHTML = `
    <p class="text-green-700 font-medium">
      ✅ Appointment booked successfully
    </p>
  `;
}

/* ================= REMINDER ================= */
function renderReminder() {
  if (!currentUser) return renderHome();

  app.innerHTML = `
    ${renderNavbar()}

    <div class="card">
      <h3 class="text-xl font-semibold mb-3">⏰ Medication Reminder</h3>

      <input id="medicine" class="input" placeholder="Medicine name" />
      <input id="reminderTime" type="time" class="input mt-3" />

      <button onclick="setReminder()" class="btn btn-primary mt-4">
        Set Reminder
      </button>

      <div id="reminderStatus" class="mt-3"></div>
    </div>
  `;
}

function setReminder() {
  const medicine = document.getElementById("medicine").value.trim();
  const time = document.getElementById("reminderTime").value;

  if (!medicine || !time) return alert("Enter medicine & time");

  alarmAudio.play().then(() => {
    alarmAudio.pause();
    alarmAudio.currentTime = 0;
  }).catch(() => {});

  const now = new Date();
  const [h, m] = time.split(":").map(Number);
  const t = new Date();
  t.setHours(h, m, 0, 0);
  if (t <= now) t.setDate(t.getDate() + 1);

  setTimeout(() => {
    alarmAudio.currentTime = 0;
    alarmAudio.play();
    showStopAlarmButton(medicine);
  }, t - now);

  reminderStatus.innerHTML = `✅ Alarm set for ${time}`;
}

function showStopAlarmButton(medicine) {
  reminderStatus.innerHTML = `
    <p class="text-red-700 font-semibold mb-2">
      ⏰ Time to take ${medicine}
    </p>
    <button onclick="stopAlarm()" class="btn btn-primary">
      Stop Alarm
    </button>
  `;
}

function stopAlarm() {
  alarmAudio.pause();
  alarmAudio.currentTime = 0;
  reminderStatus.innerHTML = `✅ Alarm stopped`;
}

/* ================= DOCTOR ================= */
async function renderDoctorUI() {
  const res = await fetch(`${API}/api/doctor/patients`);
  const patients = await res.json();

  app.innerHTML = `
    ${renderNavbar()}
    <h2 class="text-2xl font-bold mb-4">👨‍⚕️ Doctor Dashboard</h2>

    ${patients.map(p => `
      <button onclick="viewPatient('${p.id}')"
        class="btn btn-primary w-full mb-2">
        ${p.name}
      </button>
    `).join("")}

    <div id="patientData"></div>
  `;
}

async function viewPatient(id) {
  const res = await fetch(`${API}/api/doctor/history/${id}`);
  const data = await res.json();

  patientData.innerHTML = `
    <h3 class="font-semibold mt-4">Patient History</h3>
    ${data.map(h => `
      <div class="card mt-3">
        <p><b>Symptoms:</b> ${h.symptoms}</p>
      </div>
    `).join("")}
  `;
}
