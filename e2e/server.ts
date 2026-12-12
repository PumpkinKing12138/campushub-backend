import { randomBytes } from "node:crypto";
import { once } from "node:events";
import express from "express";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { app } from "../src/app";
import { ResourceModel } from "../src/models/Resource.model";
import { initialResources } from "../src/scripts/seed";

export default async function setup(): Promise<() => Promise<void>> {
  process.env.JWT_SECRET = randomBytes(32).toString("hex");
  const database = await MongoMemoryServer.create();
  try {
    await mongoose.connect(database.getUri());
    await ResourceModel.insertMany(initialResources);
    const host = express();
    host.use(express.static("client/dist"));
    host.use(app);
    const server = host.listen(4189, "127.0.0.1");
    await once(server, "listening");
    return async (): Promise<void> => {
      server.close();
      server.closeAllConnections();
      await mongoose.disconnect();
      await database.stop();
    };
  } catch (error) {
    await mongoose.disconnect();
    await database.stop();
    throw error;
  }
}
