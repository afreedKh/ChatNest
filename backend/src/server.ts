import express from "express";
import "dotenv/config";
import database from "./config/database";
import router from "./routes/route";
import cors from "cors";
import cookieParser from 'cookie-parser'
import { createServer } from "http";
import { Server } from "socket.io";
import { setUpSocketIO } from "./socket/socket";

const app = express();
const httpServer = createServer(app);

const io = new Server(httpServer,{
  cors:{
    origin:'http://localhost:3000',
    credentials:true
  }
})

app.use(express.json());
app.use(cookieParser());
app.use(cors({ origin: "http://localhost:3000", credentials: true }));
app.use("/api", router);

setUpSocketIO(io);

const port = process.env.PORT as string;
httpServer.listen(port, () => {
  console.log(`Server started on http://localhost:${port} ✅`);
});
database();
