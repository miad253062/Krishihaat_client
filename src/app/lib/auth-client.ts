import { createAuthClient } from "better-auth/react"
import { inferAdditionalFields } from "better-auth/client/plugins"
import type { auth } from "./auth"

const additionalFieldsPlugin = [inferAdditionalFields<typeof auth>()]

export const authClient = createAuthClient({
    plugins: additionalFieldsPlugin
})

export const { signIn, signUp, useSession } = authClient
