import { createAuthClient } from "better-auth/react"
import { inferAdditionalFields } from "better-auth/client/plugins"
import type { auth } from "./auth"

// Type-level plugin: makes the `additionalFields` declared on the server
// (role, phone, district, address, farmName, isVerified) show up on the
// client session/user types.
const additionalFieldsPlugin = [inferAdditionalFields<typeof auth>()]

export const authClient = createAuthClient({
    baseURL: process.env.BETTER_AUTH_URL || "http://localhost:3000",
    plugins: additionalFieldsPlugin
})

export const { signIn, signUp, useSession } = createAuthClient({
    plugins: additionalFieldsPlugin
})