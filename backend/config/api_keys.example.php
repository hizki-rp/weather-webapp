<?php
/*
 * =============================================================================
 *  api_keys.example.php — Third-party API keys TEMPLATE
 *
 *  Copy this file to api_keys.php and fill in your keys:
 *    cp backend/config/api_keys.example.php backend/config/api_keys.php
 *
 *  api_keys.php is gitignored so real keys are never committed.
 *  The live demo at https://deepskyblue-wolf-400252.hostingersite.com
 *  already has this configured — the keys below are only needed if you
 *  want to run your own instance.
 *
 *  HOW TO GET EACH KEY (all free tiers are sufficient):
 *  ─────────────────────────────────────────────────────────────────────────
 *  GIPHY
 *    1. Go to developers.giphy.com → Log in → Create an App
 *    2. Copy the API Key (not the SDK key)
 *    Free tier: 100 requests/hour — more than enough for demos
 *
 *  YOUTUBE DATA API v3
 *    1. console.cloud.google.com → Enable "YouTube Data API v3"
 *    2. Credentials → Create API Key
 *    3. Restrict the key to your domain (optional but recommended)
 *    Free quota: 10,000 units/day (1 search = 100 units = 100 searches/day)
 *
 *  GOOGLE MAPS  (optional — the app uses Leaflet.js by default, no key needed)
 *    Only needed if you switch MapPanel.tsx back to Google Maps Embed API.
 *    1. console.cloud.google.com → Enable "Maps Embed API"
 *    2. Credentials → Create API Key → restrict to your domain
 * =============================================================================
 */

define('GOOGLE_MAPS_API_KEY', 'YOUR_GOOGLE_MAPS_API_KEY');   // optional — app uses Leaflet
define('GIPHY_API_KEY',       'YOUR_GIPHY_API_KEY');
define('YOUTUBE_API_KEY',     'YOUR_YOUTUBE_API_KEY');
