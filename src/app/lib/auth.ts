import { betterAuth } from "better-auth";
import { MongoClient } from "mongodb";
import { mongodbAdapter } from "@better-auth/mongo-adapter";

const client = new MongoClient(process.env.BETTER_AUTH_DB_URL as string);
const db = client.db('krishihaat');

export const auth = betterAuth({
  database: mongodbAdapter(db, {
    client,
  }),
  baseURL: process.env.BETTER_AUTH_URL,
  trustedOrigins: [
    "https://krishihaat-client-teal.vercel.app",
    "http://localhost:3000",
  ],
  // Production serves the API from a different *.vercel.app domain, so cookies
  // must be SameSite=None to be sent on cross-site requests.
  advanced: {
    defaultCookieAttributes: {
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
      secure: process.env.NODE_ENV === "production",
    },
  },
    socialProviders: {
        google: { 
            clientId: process.env.GOOGLE_CLIENT_ID as string, 
            clientSecret: process.env.GOOGLE_CLIENT_SECRET as string, 
        }, 
    },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 6,
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        defaultValue: "user",
        required: false,
        input: true,
      },
      phone: {
        type: "string",
        required: false,
        input: true,
      },
      district: {
        type: "string",
        defaultValue: "",
        required: false,
        input: true,
      },
      address: {
        type: "string",
        defaultValue: "",
        required: false,
        input: true,
      },
      upazila: {
        type: "string",
        defaultValue: "",
        required: false,
        input: true,
      },
      farmName: {
        type: "string",
        defaultValue: "",
        required: false,
        input: true,
      },
      isVerified: {
        type: "boolean",
        defaultValue: false,
        required: false,
        input: false,
      },
      isBlocked: {
        type: "boolean",
        defaultValue: false,
        required: false,
        input: false,
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          if (user.role !== "user" && user.role !== "operator") {
            return {
              data: {
                role: "user",
              },
            };
          }
        },
      },
    },
  },
});