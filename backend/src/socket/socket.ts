import { Server, Socket } from "socket.io";
import Message from "../models/messageSchema";
import User from "../models/userSchema";

interface IData {
  senderId: string;
  receiverId: string;
  message: string;
  messageType: string;
}

type SendRec = Pick<IData, "receiverId" | "senderId">;

const onlineUsers: Map<string, string> = new Map();

export const setUpSocketIO = (io: Server) => {
  io.on("connection", (socket: Socket) => {
    console.log("User connected:", socket.id);

    socket.on("user-online", async (userId: string) => {
      onlineUsers.set(userId, socket.id);
      await User.findByIdAndUpdate(userId, {
        isOnline: true,
        socketId: socket.id,
      });

      io.emit("user-status-change", { userId, isOnline: true });
    });

    socket.on("send-message", async (data: IData) => {
      try {
        const newMessage = await new Message({
          senderId: data.senderId,
          receiverId: data.receiverId,
          message: data.message,
          messageType: data.messageType || "text",
        }).save();

        const populatedMessage = await Message.findById(newMessage._id)
          .populate("senderId", "name email")
          .populate("receiverId", "name email");

        const receiverSocketId = onlineUsers.get(data.receiverId);
        if (receiverSocketId) {
          io.to(receiverSocketId).emit("receive-message", populatedMessage);
        }

        socket.emit("message-sent", populatedMessage);
      } catch (error) {
        console.error("Error sending message", error);
        socket.emit("message-error", { error: "Failed to send message" });
      }
    });

    socket.on("typing", (data: SendRec) => {
      const receiverSocketId = onlineUsers.get(data.receiverId);
      if (receiverSocketId) {
        io.to(receiverSocketId).emit("user-typing", data.senderId);
      }
    });

    socket.on("stop-typing", (data: SendRec) => {
      const receiverSocketId = onlineUsers.get(data.receiverId);
      if (receiverSocketId) {
        io.to(receiverSocketId).emit("user-stop-typing", data.senderId);
      }
    });

    socket.on("mark-read", async (data: { messageIds: string[] }) => {
      try {
        await Message.updateMany(
          { _id: { $in: data.messageIds } },
          { read: true }
        );
      } catch (error) {
        console.error("Error marking message as read:", error);
      }
    });

    socket.on("disconnect", async () => {
      console.log("User disconnected:", socket.id);

      const userId = Array.from(onlineUsers.entries()).find(
        ([_, socketId]) => socketId === socket.id
      )?.[0];

      if (userId) {
        onlineUsers.delete(userId);
        await User.findByIdAndUpdate(userId, {
          isOnline: false,
          lastSeen: new Date(),
          socketId: null,
        });

        io.emit("user-status-change", { userId, isOnline: false });
      }
    });
  });
};
