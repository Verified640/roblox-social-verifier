import express from "express";

const app = express();

const PORT = process.env.PORT || 3000;
const REWARD_PROXY_SECRET = process.env.REWARD_PROXY_SECRET || "CHANGE_ME_SECRET";

const DEFAULT_OWNER_USER_ID = 2694044156; // verified6400

async function userFollowsTarget(playerUserId, ownerUserId) {
  let cursor = "";

  for (let page = 0; page < 25; page++) {
    const url =
      "https://friends.roblox.com/v1/users/" +
      encodeURIComponent(playerUserId) +
      "/followings?limit=100&sortOrder=Asc" +
      (cursor ? "&cursor=" + encodeURIComponent(cursor) : "");

    const response = await fetch(url, {
      headers: {
        "User-Agent": "PoolSocialRewardsVerifier/1.0"
      }
    });

    if (!response.ok) {
      console.log("Roblox request failed:", response.status, await response.text());
      return false;
    }

    const data = await response.json();
    const list = Array.isArray(data.data) ? data.data : [];

    for (const followedUser of list) {
      if (Number(followedUser.id) === Number(ownerUserId)) {
        return true;
      }
    }

    cursor = data.nextPageCursor || "";
    if (!cursor) break;
  }

  return false;
}

app.get("/", (req, res) => {
  res.send("Roblox social verifier is running.");
});

app.get("/roblox-social-rewards", async (req, res) => {
  try {
    const secret = String(req.query.secret || "");

    if (secret !== REWARD_PROXY_SECRET) {
      return res.status(401).json({
        followsOwner: false,
        likedGame: false,
        error: "Bad secret"
      });
    }

    const playerUserId = Number(req.query.playerUserId);
    const ownerUserId = Number(req.query.ownerUserId || DEFAULT_OWNER_USER_ID);

    if (!playerUserId || playerUserId < 1) {
      return res.status(400).json({
        followsOwner: false,
        likedGame: false,
        error: "Missing playerUserId"
      });
    }

    const followsOwner = await userFollowsTarget(playerUserId, ownerUserId);

    return res.json({
      followsOwner,
      likedGame: false
    });
  } catch (err) {
    console.error(err);

    return res.status(500).json({
      followsOwner: false,
      likedGame: false,
      error: "Verifier crashed"
    });
  }
});

app.listen(PORT, () => {
  console.log("Verifier running on port " + PORT);
});
