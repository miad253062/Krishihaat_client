import { betterAuth } from "better-auth";
import { MongoClient } from "mongodb";
import { mongodbAdapter } from "@better-auth/mongo-adapter";

const client = new MongoClient(process.env.BETTER_AUTH_DB_URL as string);
const db = client.db();

export const auth = betterAuth({
  database: mongodbAdapter(db, {
    client,
  }),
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
        required: false,
        input: true,
      },
      address: {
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
});