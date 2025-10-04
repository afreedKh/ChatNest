import { RequestHandler } from "express";
import Message from "../models/messageSchema";
import User from "../models/userSchema";

const getMessages: RequestHandler = async (req, res) => {
  try {
    const { userId } = req.params;
    const currentUserId = req.user?.userId;

    const messages = await Message.find({
      $or: [
        { senderId: currentUserId, receiverId: userId },
        { senderId: userId, receiverId: currentUserId },
      ],
    })
      .populate("senderId", "name email")
      .populate("receiverId", "name email")
      .sort({ createdAt: 1 });

    res.status(200).json({ success: true, messages });
  } catch (error: any) {
    console.error("Get messages error:", error.message);
    res.status(500).json({ success: false, message: "Something went wrong!" });
  }
};

const 
getUsers: RequestHandler = async (req, res) => {
  try {
    const currentUserId = req.user?.userId;

    const users = await User.find({ _id: { $ne: currentUserId } })
      .select("-password")
      .sort({ isOnline: -1, lastSeen: -1 });

    res.status(200).json({ success: true, users });
  } catch (error: any) {
    console.error("Get users error:", error.message);
    res.status(500).json({ success: false, message: "Something went wrong!" });
  }
};

export { getMessages, getUsers };
