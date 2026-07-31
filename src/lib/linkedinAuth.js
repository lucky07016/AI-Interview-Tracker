/**
 * LinkedIn OAuth 2.0 + OIDC helpers using PKCE.
 *
 * Flow:
 *  1. initiateLinkedInLogin() — generates PKCE verifier/challenge, saves to
 *     sessionStorage, then redirects to LinkedIn's auth page.
 *  2. handleLinkedInCallback(code) — exchanges the code for tokens via the
 *     Vite dev proxy (/api/linkedin/token), then fetches the user's profile.
 */

const CLIENT_ID = import.meta.env.VITE_LINKEDIN_CLIENT_ID
const REDIRECT_URI = import.meta.env.VITE_LINKEDIN_REDIRECT_URI || window.location.origin + '/'
const SCOPES = 'openid profile email'

// ─── PKCE Utilities ──────────────────────────────────────────────────────────

/** Generates a cryptographically random code verifier (43–128 chars). */
function generateCodeVerifier() {
  const array = new Uint8Array(64)
  crypto.getRandomValues(array)
  return base64UrlEncode(array)
}

/** Creates a SHA-256 code challenge from a verifier. */
async function generateCodeChallenge(verifier) {
  const encoder = new TextEncoder()
  const data = encoder.encode(verifier)
  const digest = await crypto.subtle.digest('SHA-256', data)
  return base64UrlEncode(new Uint8Array(digest))
}

/** Base64URL-encodes a Uint8Array (no padding, URL-safe). */
function base64UrlEncode(array) {
  return btoa(String.fromCharCode(...array))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '')
}

/** Generates a random state string to prevent CSRF. */
function generateState() {
  const array = new Uint8Array(16)
  crypto.getRandomValues(array)
  return base64UrlEncode(array)
}

// ─── Public API ──────────────────────────────────────────────────────────────

/**
 * Starts the LinkedIn OAuth flow.
 * Saves PKCE verifier + state to sessionStorage, then redirects to LinkedIn.
 */
export async function initiateLinkedInLogin() {
  if (!CLIENT_ID || CLIENT_ID === 'your_client_id_here') {
    throw new Error(
      'LinkedIn Client ID is not configured. ' +
      'Please set VITE_LINKEDIN_CLIENT_ID in your .env.local file.'
    )
  }

  const verifier = generateCodeVerifier()
  const challenge = await generateCodeChallenge(verifier)
  const state = generateState()

  // Persist for use after redirect
  sessionStorage.setItem('linkedin_pkce_verifier', verifier)
  sessionStorage.setItem('linkedin_oauth_state', state)

  const params = new URLSearchParams({
    response_type: 'code',
    client_id: CLIENT_ID,
    redirect_uri: REDIRECT_URI,
    state,
    scope: SCOPES,
    code_challenge: challenge,
    code_challenge_method: 'S256',
  })

  window.location.href = `https://www.linkedin.com/oauth/v2/authorization?${params}`
}

/**
 * Handles the OAuth callback after LinkedIn redirects back.
 * Exchanges the authorization code for tokens, then fetches the user profile.
 *
 * @param {string} code  - The `code` query param from the redirect URL.
 * @param {string} state - The `state` query param from the redirect URL.
 * @returns {Promise<{ name: string, email: string, picture?: string, provider: 'linkedin' }>}
 */
export async function handleLinkedInCallback(code, state) {
  // Validate state to prevent CSRF
  const savedState = sessionStorage.getItem('linkedin_oauth_state')
  if (!savedState || savedState !== state) {
    throw new Error('OAuth state mismatch — possible CSRF attack. Please try again.')
  }

  const verifier = sessionStorage.getItem('linkedin_pkce_verifier')
  if (!verifier) {
    throw new Error('PKCE verifier not found. Please try signing in again.')
  }

  // Clean up sessionStorage
  sessionStorage.removeItem('linkedin_oauth_state')
  sessionStorage.removeItem('linkedin_pkce_verifier')

  // Exchange code for access token via the Vite proxy (injects client_secret server-side)
  const tokenResponse = await fetch('/api/linkedin/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: REDIRECT_URI,
      client_id: CLIENT_ID,
      code_verifier: verifier,
    }),
  })

  if (!tokenResponse.ok) {
    const errText = await tokenResponse.text()
    throw new Error(`LinkedIn token exchange failed: ${errText}`)
  }

  const { access_token } = await tokenResponse.json()

  if (!access_token) {
    throw new Error('No access token received from LinkedIn.')
  }

  // Fetch user profile using OIDC userinfo endpoint
  const profileResponse = await fetch('https://api.linkedin.com/v2/userinfo', {
    headers: { Authorization: `Bearer ${access_token}` },
  })

  if (!profileResponse.ok) {
    throw new Error('Failed to fetch LinkedIn profile.')
  }

  const profile = await profileResponse.json()

  // Log raw LinkedIn profile data to the browser console for inspection
  console.group('✅ LinkedIn OAuth — Profile Data')
  console.log('Raw profile (full):', JSON.stringify(profile, null, 2))

  const userData = {
    name: profile.name || profile.given_name || 'LinkedIn User',
    email: profile.email || '',
    picture: profile.picture || null,
    given_name: profile.given_name || null,
    family_name: profile.family_name || null,
    locale: profile.locale || null,
    provider: 'linkedin',
  }

  console.log('Parsed user data:', JSON.stringify(userData, null, 2))
  console.groupEnd()

  return userData
}
