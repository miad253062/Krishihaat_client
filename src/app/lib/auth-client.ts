import { createAuthClient } from "better-auth/react"
import { inferAdditionalFields } from "better-auth/client/plugins"
import type { auth } from "./auth"

// Type-level plugin: makes the `additionalFields` declared on the server
// (role, phone, district, address, farmName, isVerified) show up on the
// client session/user types.
const additionalFieldsPlugin = [inferAdditionalFields<typeof auth>()]

// No explicit `baseURL`: in the browser better-auth resolves it to
// window.location.origin, so requests hit `/api/auth` on whatever host/port
// the app runs on (the `BETTER_AUTH_URL` env var is read by the *server*
// config in auth.ts, not here — non-NEXT_PUBLIC vars are not inlined into
// client bundles, so passing it here would hardcode localhost in production).
export const authClient = createAuthClient({
    plugins: additionalFieldsPlugin
})

export const { signIn, signUp, useSession } = authClient
