// SANDWICH CLICKER - online leaderboards (Firestore)
// Ported from the fix-leaderboard-firestore branch. The game still saves to localStorage
// (script.js). Anyone can view the live top 10; players who sign in with Google also
// have their scores published to the same Firestore collections as the other versions.
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signOut } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  getFirestore, doc, writeBatch, setDoc, serverTimestamp, collection, query, orderBy, limit, onSnapshot,
  where, getAggregateFromServer, sum, count, getDocs, documentId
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
const googleProvider = new GoogleAuthProvider();

let uid = null;
let lastPublished = "";
let publishing = false;
let selectedBoard = "sandwiches";

const boards = {
  sandwiches: {
    collection: "sandwichLeaderboard",
    order: [orderBy("digits", "desc"), orderBy("clicks", "desc")],
    valueOf: (data) => /^\d+$/.test(data.clicks || "") ? BigInt(data.clicks).toLocaleString() : "0",
    entries: [], status: "Connecting to the online leaderboard…"
  },
  rebirths: {
    collection: "rebirthLeaderboard",
    order: [orderBy("rebirths", "desc")],
    valueOf: (data) => Number.isSafeInteger(data.rebirths) ? data.rebirths.toLocaleString() : "0",
    entries: [], status: "Connecting to the online leaderboard…"
  }
};

// ---------- Player name ----------
function storedName() {
  try { return (localStorage.getItem(NAME_KEY) || "").trim().slice(0, 40); }
  catch { return ""; }
}

function playerName() {
  const googleName = (auth.currentUser?.displayName || "").trim().slice(0, 40);
  return storedName() || googleName || "Player";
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
  $("profileButtonLabel").textContent = uid ? name : "Player";
  $("profileTitle").textContent = `Welcome, ${name}!`;
}

// ---------- Google sign-in ----------
function updateAuthUI() {
  $("authButton").textContent = uid ? "Sign out" : "Sign in with Google";
  $("accountStatus").textContent = uid ? "Signed in with Google" : "Local game mode";
  $("authStatus").textContent = uid
    ? `Signed in as ${auth.currentUser.email || auth.currentUser.displayName || "Google user"}. Your scores appear on the leaderboards.`
    : "Sign in with Google to put your scores on the leaderboards.";
  $("myRankNote").textContent = uid ? "Your rank" : "Sign in to compete";
}

async function toggleSignIn() {
  try {
    if (uid) {
      await publishScores();
      await signOut(auth);
    } else {
      await signInWithPopup(auth, googleProvider);
    }
  } catch (error) {
    if (error.code === "auth/popup-closed-by-user" || error.code === "auth/cancelled-popup-request") return;
    console.error("Sign-in failed:", error);
    $("authStatus").textContent = `Sign-in failed: ${error.message}`;
  }
}

// ---------- Publishing ----------
function currentScores() {
  const game = window.getGameState?.();
  if (!game) return null;
  // Stored as a digit string to match the rules; "digits" lets Firestore sort it numerically.
  const clicks = BigInt(Math.max(0, Math.floor(game.lifetimeSandwiches || 0))).toString();
  return { clicks, rebirths: Math.max(0, Math.floor(game.rebirths || 0)), name: playerName() };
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

// ---------- Teams ----------
// Each signed-in player has one teamMembers/{uid} doc holding the sandwiches they made for each team.
// A team's score is the sum of everyone's contribution to it, so switching teams leaves old sandwiches behind.
let lastTeamPublished = "";
async function publishTeam(force = false) {
  if (!uid) return;
  const game = window.getGameState?.();
  if (!game || (!game.team && !game.teamContrib.classic && !game.teamContrib.weird)) return;
  const data = { name: playerName(), team: game.team || "classic",
    classic: Math.floor(game.teamContrib.classic), weird: Math.floor(game.teamContrib.weird) };
  if (!game.team) return; // contributions only exist once a team was picked
  const fp = JSON.stringify(data);
  if (!force && fp === lastTeamPublished) return;
  try {
    await setDoc(doc(db, "teamMembers", uid), { ...data, updatedAt: serverTimestamp() });
    lastTeamPublished = fp;
  } catch (error) {
    console.error("Team update failed:", error);
  }
}

async function loadTeamTotals() {
  const col = collection(db, "teamMembers");
  try {
    // One sum per request: summing two fields together would need a composite index.
    const [classicSum, weirdSum, classicN, weirdN] = await Promise.all([
      getAggregateFromServer(col, { s: sum("classic") }),
      getAggregateFromServer(col, { s: sum("weird") }),
      getAggregateFromServer(query(col, where("team", "==", "classic")), { n: count() }),
      getAggregateFromServer(query(col, where("team", "==", "weird")), { n: count() })
    ]);
    window.teamTotals = { classic: classicSum.data().s || 0, weird: weirdSum.data().s || 0,
      members: { classic: classicN.data().n, weird: weirdN.data().n } };
  } catch (error) {
    console.error("Team totals failed:", error);
    window.teamTotals = null;
    window.teamStatus = error.code === "permission-denied"
      ? "Team scores are offline (Firestore rules need updating)."
      : "Team scores unavailable right now.";
  }
  window.renderTeams?.();
}

// Which team each listed player is on (looked up from teamMembers, cached for a minute).
const teamOf = new Map();
let teamLookupAt = 0, teamLookupBusy = false;
async function lookupTeams() {
  const ids = [...new Set(Object.values(boards).flatMap((b) => b.entries.map((e) => e.id)))];
  const missing = ids.filter((id) => !teamOf.has(id));
  if (teamLookupBusy || !ids.length || (!missing.length && Date.now() - teamLookupAt < 60_000)) return;
  teamLookupBusy = true;
  try {
    for (let i = 0; i < ids.length; i += 30) {   // "in" queries take up to 30 ids
      const snap = await getDocs(query(collection(db, "teamMembers"), where(documentId(), "in", ids.slice(i, i + 30))));
      ids.slice(i, i + 30).forEach((id) => teamOf.set(id, null));
      snap.forEach((d) => teamOf.set(d.id, d.data().team));
    }
    teamLookupAt = Date.now();
    render();
  } catch (error) {
    if (error.code !== "permission-denied") console.error("Team lookup failed:", error);
    ids.forEach((id) => teamOf.has(id) || teamOf.set(id, null));
    teamLookupAt = Date.now();
  } finally {
    teamLookupBusy = false;
  }
}
const TEAM_BADGE = { classic: { icon: "🍕", label: "Team Righteous" }, weird: { icon: "🍍", label: "Team Chaos" } };
function teamBadge(team) {
  const info = TEAM_BADGE[team];
  if (!info) return null;
  const badge = document.createElement("span");
  badge.className = `team-badge ${team}`;
  badge.textContent = info.icon;
  badge.title = info.label;
  badge.setAttribute("aria-label", info.label);
  return badge;
}

// ---------- Rendering ----------
function render() {
  const board = boards[selectedBoard];
  const list = $("leaderList");
  list.replaceChildren();
  let myRank = null;

  if (!board.entries.length) {
    const empty = document.createElement("li");
    empty.className = "leader-empty";
    empty.textContent = "No players yet. Be the first!";
    list.append(empty);
  }

  board.entries.forEach((entry, index) => {
    const mine = entry.id === uid;
    if (mine) myRank = index + 1;

    const row = document.createElement("li");
    if (mine) row.className = "is-me";

    const rank = document.createElement("span");
    rank.className = "leader-rank";
    rank.textContent = `${index + 1}.`;

    const name = document.createElement("span");
    name.className = "leader-name";
    const team = mine ? window.getGameState?.().team : teamOf.get(entry.id);
    const badge = teamBadge(team);
    if (badge) name.append(badge);
    name.append(entry.data.name || "Guest");
    if (mine) {
      const tag = document.createElement("small");
      tag.textContent = " (You)";
      name.append(tag);
    }

    const value = document.createElement("strong");
    value.textContent = board.valueOf(entry.data);

    row.append(rank, name, value);
    list.append(row);
  });

  const scores = currentScores();
  $("myRank").textContent = uid && myRank ? `${myRank}.` : "–";
  $("myScore").textContent = !scores ? "0"
    : selectedBoard === "sandwiches" ? BigInt(scores.clicks).toLocaleString() : scores.rebirths.toLocaleString();
  $("leaderboardStatus").textContent = board.status;
}

function listen(key) {
  const board = boards[key];
  const q = query(collection(db, board.collection), ...board.order, limit(LEADERBOARD_SIZE));
  onSnapshot(q, (snapshot) => {
    board.entries = snapshot.docs.map((d) => ({ id: d.id, data: d.data() }));
    lookupTeams();
    board.status = "Live: top 10 players worldwide.";
    if (key === selectedBoard) render();
  }, (error) => {
    console.error(`${board.collection} listener failed:`, error);
    board.status = error.code === "failed-precondition"
      ? "Leaderboard index is missing in Firestore (see console for a link)."
      : "Online leaderboard unavailable right now.";
    if (key === selectedBoard) render();
  });
}

// ---------- Start ----------
setupNameField();
updateNameLabels();
updateAuthUI();
$("authButton").addEventListener("click", toggleSignIn);

document.querySelectorAll(".leader-tab").forEach((btn) => btn.addEventListener("click", () => {
  document.querySelectorAll(".leader-tab").forEach((b) => b.classList.remove("active"));
  btn.classList.add("active");
  selectedBoard = btn.dataset.board;
  render();
}));

// The leaderboards are public, so they load whether or not anyone is signed in.
listen("sandwiches");
listen("rebirths");

onAuthStateChanged(auth, (user) => {
  uid = user && !user.isAnonymous ? user.uid : null;
  lastPublished = "";
  updateNameLabels();
  updateAuthUI();
  render();
  if (uid) { publishScores(true); publishTeam(true); }
});

setInterval(() => { publishScores(); publishTeam(); render(); }, PUBLISH_INTERVAL);
loadTeamTotals();
setInterval(loadTeamTotals, 30_000);
window.addEventListener("teamchange", async () => { render(); await publishTeam(true); loadTeamTotals(); teamLookupAt = 0; lookupTeams(); });
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") { publishScores(); publishTeam(); }
});
