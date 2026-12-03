// SANDWICH CLICKER - online leaderboards (Firestore)
// The game itself still saves to localStorage (script.js). This module signs the
// browser in anonymously, publishes the player's scores, and shows the live top 10.
// It uses the same Firestore collections and security rules as the Firebase version.
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, onAuthStateChanged, signInAnonymously } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  getFirestore, doc, writeBatch, serverTimestamp, collection, query, orderBy, limit, onSnapshot
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCsdsIdq3mCkvGcNaikUmyHnAD7nGjQdUE",
  authDomain: "sandwichclicker.firebaseapp.com",
  projectId: "sandwichclicker",
  storageBucket: "sandwichclicker.firebasestorage.app",
  messagingSenderId: "227365631893",
  appId: "1:227365631893:web:9920e730b45a3d95bb689c"
};

const NAME_KEY = "sandwichClickerName";
const LEADERBOARD_SIZE = 10;
const PUBLISH_INTERVAL = 15_000;

const $ = (id) => document.getElementById(id);
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

let uid = null;
let lastPublished = "";
let publishing = false;
let started = false;

// ---------- Player name ----------
function storedName() {
  try { return (localStorage.getItem(NAME_KEY) || "").trim().slice(0, 40); }
  catch { return ""; }
}

function playerName() {
  return storedName() || `Guest ${uid ? uid.slice(0, 5) : ""}`.trim();
}

function setupNameField() {
  const input = $("playerNameInput");
  if (!input) return;
  input.value = storedName();
  input.addEventListener("change", () => {
    const name = input.value.trim().slice(0, 40);
    input.value = name;
    try { name ? localStorage.setItem(NAME_KEY, name) : localStorage.removeItem(NAME_KEY); } catch {}
    updateNameLabels();
    publishScores(true);
  });
}

function updateNameLabels() {
  const name = playerName();
  const profileName = $("profileName");
  const topbarName = $("topbarName");
  if (profileName) profileName.textContent = name;
  if (topbarName) topbarName.textContent = storedName() || "Player";
}

// ---------- Publishing ----------
function currentScores() {
  const game = window.getGameState?.();
  if (!game) return null;
  // Stored as a digit string to match the rules; "digits" lets Firestore sort it numerically.
  const clicks = BigInt(Math.max(0, Math.floor(game.sandwiches))).toString();
  return { clicks, rebirths: game.rebirths, name: playerName() };
}

async function publishScores(force = false) {
  if (!uid || publishing) return;
  const scores = currentScores();
  if (!scores) return;
  const fingerprint = JSON.stringify(scores);
  if (!force && fingerprint === lastPublished) return;

  publishing = true;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, "sandwichLeaderboard", uid), {
      name: scores.name, clicks: scores.clicks, digits: scores.clicks.length, updatedAt: serverTimestamp()
    });
    batch.set(doc(db, "rebirthLeaderboard", uid), {
      name: scores.name, rebirths: scores.rebirths, updatedAt: serverTimestamp()
    });
    await batch.commit();
    lastPublished = fingerprint;
  } catch (error) {
    console.error("Leaderboard update failed:", error);
  } finally {
    publishing = false;
  }
}

// ---------- Rendering ----------
function renderLeaderboard(listId, myRankId, entries, valueOf, icon) {
  const list = $(listId);
  list.replaceChildren();
  let myRank = null;

  if (!entries.length) {
    const empty = document.createElement("li");
    empty.className = "leader-empty";
    empty.textContent = "No players yet. Be the first!";
    list.append(empty);
  }

  entries.forEach((entry, index) => {
    const mine = entry.id === uid;
    if (mine) myRank = index + 1;

    const row = document.createElement("li");
    row.className = mine ? "leader-row is-me" : "leader-row";

    const rank = document.createElement("span");
    rank.className = "rank";
    rank.textContent = index + 1;

    const avatar = document.createElement("span");
    avatar.className = "leader-avatar";
    avatar.textContent = icon;

    const name = document.createElement("span");
    name.className = "leader-name";
    name.textContent = entry.data.name || "Guest";
    if (mine) {
      const tag = document.createElement("small");
      tag.textContent = "You";
      name.append(tag);
    }

    const value = document.createElement("strong");
    value.textContent = valueOf(entry.data);

    row.append(rank, avatar, name, value);
    list.append(row);
  });

  $(myRankId).textContent = myRank ?? "–";
}

function listen(collectionName, order, listId, statusId, myRankId, valueOf, icon) {
  const q = query(collection(db, collectionName), ...order, limit(LEADERBOARD_SIZE));
  onSnapshot(q, (snapshot) => {
    renderLeaderboard(listId, myRankId, snapshot.docs.map((d) => ({ id: d.id, data: d.data() })), valueOf, icon);
    $(statusId).textContent = "Live: top 10 players worldwide.";
  }, (error) => {
    console.error(`${collectionName} listener failed:`, error);
    $(statusId).textContent = error.code === "failed-precondition"
      ? "Leaderboard index is missing in Firestore (see console for a link)."
      : "Online leaderboard unavailable right now.";
  });
}

function startLeaderboards() {
  if (started) return;
  started = true;
  listen("sandwichLeaderboard", [orderBy("digits", "desc"), orderBy("clicks", "desc")],
    "sandwichLeaderboard", "sandwichLeaderboardStatus", "sandwichMyRank",
    (data) => /^\d+$/.test(data.clicks || "") ? BigInt(data.clicks).toLocaleString() : "0", "🥪");
  listen("rebirthLeaderboard", [orderBy("rebirths", "desc")],
    "rebirthLeaderboard", "rebirthLeaderboardStatus", "rebirthMyRank",
    (data) => Number.isSafeInteger(data.rebirths) ? data.rebirths.toLocaleString() : "0", "🏆");
}

// ---------- Start ----------
setupNameField();
updateNameLabels();

onAuthStateChanged(auth, (user) => {
  if (!user) {
    signInAnonymously(auth).catch((error) => {
      console.error("Anonymous sign-in failed:", error);
      ["sandwichLeaderboardStatus", "rebirthLeaderboardStatus"].forEach((id) => {
        $(id).textContent = "Couldn't connect to the online leaderboard.";
      });
    });
    return;
  }
  uid = user.uid;
  updateNameLabels();
  startLeaderboards();
  publishScores(true);
});

setInterval(() => publishScores(), PUBLISH_INTERVAL);
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") publishScores();
});
