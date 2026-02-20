// script.js (ES Modules)

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";

import {
  getFirestore,
  collection,
  addDoc,
  deleteDoc,
  doc,
  updateDoc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

/**
 * ✅ STEP 1: Paste your Firebase config here
 * You will get it from Firebase console > Project Settings > Web App
 */
const firebaseConfig = {
  apiKey: "PASTE_HERE",
  authDomain: "PASTE_HERE",
  projectId: "PASTE_HERE",
  storageBucket: "PASTE_HERE",
  messagingSenderId: "PASTE_HERE",
  appId: "PASTE_HERE",
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const loginBtn = document.getElementById("loginBtn");
const logoutBtn = document.getElementById("logoutBtn");
const userInfo = document.getElementById("userInfo");
const appDiv = document.getElementById("app");

const addBtn = document.getElementById("addBtn");
const taskInput = document.getElementById("taskInput");
const startTime = document.getElementById("startTime");
const endTime = document.getElementById("endTime");
const priority = document.getElementById("priority");
const taskList = document.getElementById("taskList");

let unsubscribeTasks = null;

loginBtn.addEventListener("click", async () => {
  const provider = new GoogleAuthProvider();
  await signInWithPopup(auth, provider);
});

logoutBtn.addEventListener("click", async () => {
  await signOut(auth);
});

onAuthStateChanged(auth, (user) => {
  if (!user) {
    userInfo.textContent = "Not logged in.";
    loginBtn.style.display = "inline-block";
    logoutBtn.style.display = "none";
    appDiv.style.display = "none";
    taskList.innerHTML = "";

    if (unsubscribeTasks) {
      unsubscribeTasks();
      unsubscribeTasks = null;
    }
    return;
  }

  userInfo.textContent = `Logged in as: ${user.displayName || user.email}`;
  loginBtn.style.display = "none";
  logoutBtn.style.display = "inline-block";
  appDiv.style.display = "block";

  listenToTasks(user.uid);
});

function listenToTasks(uid) {
  if (unsubscribeTasks) unsubscribeTasks();

  const tasksRef = collection(db, "users", uid, "tasks");
  const q = query(tasksRef, orderBy("createdAt", "desc"));

  unsubscribeTasks = onSnapshot(q, (snap) => {
    const tasks = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    renderTasks(tasks, uid);
  });
}

addBtn.addEventListener("click", async () => {
  const user = auth.currentUser;
  if (!user) return;

  const title = taskInput.value.trim();
  const start = startTime.value;
  const end = endTime.value;
  const pr = priority.value;

  if (!title || !start || !end) {
    alert("Please fill all fields.");
    return;
  }

  if (new Date(start) >= new Date(end)) {
    alert("End time must be after start time.");
    return;
  }

  const tasksRef = collection(db, "users", user.uid, "tasks");
  await addDoc(tasksRef, {
    title,
    start,
    end,
    priority: pr,
    completed: false,
    createdAt: serverTimestamp()
  });

  taskInput.value = "";
});

async function toggleTask(uid, taskId, currentValue) {
  const ref = doc(db, "users", uid, "tasks", taskId);
  await updateDoc(ref, { completed: !currentValue });
}

async function removeTask(uid, taskId) {
  const ref = doc(db, "users", uid, "tasks", taskId);
  await deleteDoc(ref);
}

function renderTasks(tasks, uid) {
  taskList.innerHTML = "";

  tasks.forEach(task => {
    const div = document.createElement("div");
    div.className = "task";

    div.innerHTML = `
      <h3>${escapeHtml(task.title)} ${task.completed ? "✅" : ""}</h3>
      <p>Start: ${escapeHtml(task.start || "")}</p>
      <p>End: ${escapeHtml(task.end || "")}</p>
      <p>Priority: ${escapeHtml(task.priority || "")}</p>
      <p>Status: ${task.completed ? "Completed" : "In Progress"}</p>
      <button class="toggleBtn">Toggle Complete</button>
      <button class="danger deleteBtn">Delete</button>
    `;

    div.querySelector(".toggleBtn").addEventListener("click", () =>
      toggleTask(uid, task.id, !!task.completed)
    );

    div.querySelector(".deleteBtn").addEventListener("click", () =>
      removeTask(uid, task.id)
    );

    taskList.appendChild(div);
  });
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}