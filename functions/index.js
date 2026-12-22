"use strict";

const { getAuth } = require("firebase-admin/auth");
const { initializeApp } = require("firebase-admin/app");
const { defineSecret } = require("firebase-functions/params");
const { onRequest } = require("firebase-functions/v2/https");
const {
  createSignedState,
  readCookie,
  verifySignedState,
} = require("./oauth-state");

initializeApp();

const tiktokClientKey = defineSecret("TIKTOK_CLIENT_KEY");
const tiktokClientSecret = defineSecret("TIKTOK_CLIENT_SECRET");
const tiktokRedirectUri = defineSecret("TIKTOK_REDIRECT_URI");
const tiktokSiteUrl = defineSecret("TIKTOK_SITE_URL");
const tiktokStateSecret = defineSecret("TIKTOK_STATE_SECRET");

const oauthSecrets = [
  tiktokClientKey,
  tiktokClientSecret,
  tiktokRedirectUri,
  tiktokSiteUrl,
  tiktokStateSecret,
];

function getSiteUrl() {
  const url = new URL(tiktokSiteUrl.value());
  const isLocal = ["localhost", "127.0.0.1"].includes(url.hostname);
  if (
    !["https:", ...(isLocal ? ["http:"] : [])].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  ) {
    throw new Error("TIKTOK_SITE_URL must be a trusted HTTPS site URL.");
  }
  return url;
}

function setSecurityHeaders(response) {
  response.set("Cache-Control", "no-store");
  response.set("Referrer-Policy", "no-referrer");
  response.set("X-Content-Type-Options", "nosniff");
}

function redirectToSite(response, siteUrl, params) {
  const target = new URL(siteUrl);
  target.hash = new URLSearchParams(params).toString();
  response.redirect(303, target.toString());
}

function clearStateCookie(response) {
  response.set(
    "Set-Cookie",
    "tiktok_oauth_state=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax",
  );
}

async function startTikTokLogin(request, response) {
  if (request.method !== "GET") {
    response.set("Allow", "GET").status(405).send("Method not allowed.");
    return;
  }

  try {
    const stateSecret = tiktokStateSecret.value();
    if (stateSecret.length < 32) {
      throw new Error("TIKTOK_STATE_SECRET must contain at least 32 characters.");
    }

    const state = createSignedState(stateSecret);
    const authorizationUrl = new URL(
      "https://www.tiktok.com/v2/auth/authorize/",
    );
    authorizationUrl.search = new URLSearchParams({
      client_key: tiktokClientKey.value(),
      response_type: "code",
      scope: "user.info.basic",
      redirect_uri: tiktokRedirectUri.value(),
      state,
    }).toString();

    response.set(
      "Set-Cookie",
      `tiktok_oauth_state=${state}; Path=/; Max-Age=600; HttpOnly; Secure; SameSite=Lax`,
    );
    response.redirect(302, authorizationUrl.toString());
  } catch (error) {
    console.error("TikTok OAuth start failed:", error.message);
    response.status(500).send("TikTok login is not configured.");
  }
}

async function completeTikTokLogin(request, response) {
  clearStateCookie(response);
  if (request.method !== "GET") {
    response.set("Allow", "GET").status(405).send("Method not allowed.");
    return;
  }

  let siteUrl;

  try {
    siteUrl = getSiteUrl();
    const state = request.query.state;
    const stateCookie = readCookie(
      request.get("cookie"),
      "tiktok_oauth_state",
    );
    if (!verifySignedState(state, stateCookie, tiktokStateSecret.value())) {
      redirectToSite(response, siteUrl, { tiktok_error: "invalid_state" });
      return;
    }

    if (request.query.error || typeof request.query.code !== "string") {
      redirectToSite(response, siteUrl, { tiktok_error: "cancelled" });
      return;
    }

    const tokenResponse = await fetch(
      "https://open.tiktokapis.com/v2/oauth/token/",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          client_key: tiktokClientKey.value(),
          client_secret: tiktokClientSecret.value(),
          code: request.query.code,
          grant_type: "authorization_code",
          redirect_uri: tiktokRedirectUri.value(),
        }),
        signal: AbortSignal.timeout(10000),
      },
    );
    if (!tokenResponse.ok) {
      throw new Error(`TikTok token exchange returned HTTP ${tokenResponse.status}.`);
    }

    const tokenData = await tokenResponse.json();
    if (typeof tokenData.access_token !== "string") {
      throw new Error("TikTok did not return an access token.");
    }

    const profileUrl = new URL("https://open.tiktokapis.com/v2/user/info/");
    profileUrl.searchParams.set("fields", "open_id,display_name");
    const profileResponse = await fetch(profileUrl, {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
      signal: AbortSignal.timeout(10000),
    });
    if (!profileResponse.ok) {
      throw new Error(`TikTok profile request returned HTTP ${profileResponse.status}.`);
    }

    const profileData = await profileResponse.json();
    const openId = profileData.data?.user?.open_id;
    if (
      typeof openId !== "string" ||
      openId.length === 0 ||
      openId.length > 100
    ) {
      throw new Error("TikTok returned an invalid user ID.");
    }

    const customToken = await getAuth().createCustomToken(`tiktok:${openId}`);
    redirectToSite(response, siteUrl, { tiktok_token: customToken });
  } catch (error) {
    console.error("TikTok OAuth callback failed:", error.message);
    if (siteUrl) {
      redirectToSite(response, siteUrl, { tiktok_error: "provider_error" });
    } else {
      response.status(500).send("TikTok login could not be completed.");
    }
  }
}

exports.tiktokAuth = onRequest(
  { maxInstances: 5, secrets: oauthSecrets },
  async (request, response) => {
    setSecurityHeaders(response);
    if (request.query.action === "start") {
      await startTikTokLogin(request, response);
    } else {
      await completeTikTokLogin(request, response);
    }
  },
);
