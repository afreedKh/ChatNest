import express from "express";
import { login, logout, register } from "../controllers/auth";
import protect from "../middleware/protect";
import { home } from "../controllers/home";
import { getMessages, getUsers } from "../controllers/message";

const router = express.Router();

router.post("/auth/register", register);
router.post("/auth/login", login);
router.get("/auth/home", protect, home);
router.post("/auth/logout", protect, logout);

router.get("/messages/:userId", protect, getMessages);
router.get("/users", protect, getUsers);

export default router;
