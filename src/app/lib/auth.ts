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
        // Empty for buyers; operators pick one on the register form.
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
      // Profile page address fields (updated via authClient.updateUser).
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
    },
  },
  databaseHooks: {
    user: {
      create: {
        // Only "user" and "operator" may be set on sign-up; anything else
        // (e.g. "admin") is forced back to "user".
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