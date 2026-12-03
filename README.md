# Sandwich

Amplify Link:
https://sandwichclicker.dlif1wnojd69a.amplifyapp.com/

---

The game lives in `public/`.


A redesigned browser clicker game built from the three starter files supplied in the conversation.

## Run it

- Keep the folder structure intact.
- For local play, open `index.html` in a modern browser. For Firebase authentication, use a local web server or deployed HTTPS site (not `file://`).
- A simple local server can be started from this folder with `python -m http.server 8000`, then visit `http://localhost:8000`.

## What's included

- New deli-themed responsive UI with a warm side-fading gradient sandwich stage.
- High-contrast dark mode; important buttons and controls use white surfaces in dark mode.
- 35 individual ingredient SVG sprites, including separate bread, meat, cheese, vegetables, avocado, sauces and salt/pepper dollops.
- Ingredient assembly animation: breads/meats/cheeses/avocado slide in from the side; vegetables, sauces and seasonings fall from above.
- Grilled cheese receives a two-sided flip/toast animation.
- All 13 sandwich recipes, unlock milestones, custom collection cards and one equipped sandwich ability at a time. PB&J joins the collection at 60 rebirths with its Sweet Streak ability.
- Eight balanced upgrades. Levels are capped at 20, except Wholesale Deals at 15.
- Rebirth progression, lifetime statistics, local saving, 8-hour offline passive production and settings.
- Online Firestore leaderboards (`leaderboard.js`): live top 10 for lifetime sandwiches and rebirths, a "your rank" row, a custom leaderboard name, and Google sign-in. Same `sandwichLeaderboard` / `rebirthLeaderboard` collections as the fix-leaderboard-firestore branch.

## Online leaderboards

`leaderboard.js` connects to the `sandwichclicker` Firebase project. Anyone can view the boards; signed-in (Google) players publish their scores every 15 seconds, when the tab is hidden, and when they change their name. Scores are written from the browser, so Firestore security rules are the only cheat protection — keep the rules that validate `sandwichLeaderboard` / `rebirthLeaderboard` writes deployed. Google sign-in needs the site's domain listed under Firebase Console → Authentication → Settings → Authorized domains.
