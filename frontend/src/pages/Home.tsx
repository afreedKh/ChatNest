import { useEffect, useState, useRef } from "react";
import Navbar from "../components/Navbar";
import { logoutUser } from "../features/auth/authSlice";
import { useAppDispatch, useAppSelector } from "../hooks/hook";
import { useSocket } from "../context/SocketContext";
import axios from "axios";
import { BASEURL } from "../utils/BaseURL";

interface User {
  _id: string;
  name: string;
  email: string;
  isOnline: boolean;
}

interface Message {
  _id: string;
  senderId: { _id: string; name: string };
  receiverId: { _id: string; name: string };
  message: string;
  createdAt: string;
  read: boolean;
}

const Home = () => {
  const dispatch = useAppDispatch();
  const { socket, onlineUsers } = useSocket();
  const { user: currentUser } = useAppSelector((state) => state.auth);

  const [users, setUsers] = useState<User[]>([]);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<number | null>(null);

  // Fetch users
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const res = await axios.get(`${BASEURL}/users`, {
          withCredentials: true,
        });
        setUsers(res.data.users);
      } catch (error) {
        console.error("Error fetching users:", error);
      }
    };
    fetchUsers();
  }, []);

  // Mark messages as read when opening a chat
  useEffect(() => {
    if (selectedUser && socket && messages.length > 0) {
      const unreadIds = messages
        .filter((msg) => msg.receiverId._id === currentUser?._id && !msg.read)
        .map((msg) => msg._id);

      if (unreadIds.length > 0) {
        socket.emit("mark-read", { messageIds: unreadIds });

        // Optimistic UI update → mark them read locally
        setMessages((prev) =>
          prev.map((msg) =>
            unreadIds.includes(msg._id) ? { ...msg, read: true } : msg
          )
        );
      }
    }
  }, [selectedUser, messages, socket, currentUser?._id]);

  // Fetch messages when user is selected
  useEffect(() => {
    if (selectedUser) {
      const fetchMessages = async () => {
        try {
          const res = await axios.get(
            `${BASEURL}/messages/${selectedUser._id}`,
            {
              withCredentials: true,
            }
          );
          setMessages(res.data.messages);
        } catch (error) {
          console.error("Error fetching messages:", error);
        }
      };
      fetchMessages();
    }
  }, [selectedUser]);

  // Notify server user is online
  useEffect(() => {
    if (socket && currentUser?._id) {
      socket.emit("user-online", currentUser._id); // ✅ fixed _id mismatch
    }
  }, [socket, currentUser?._id]);

  // Socket listeners
  useEffect(() => {
    if (!socket) return;

    socket.on("receive-message", (message: Message) => {
      if (
        selectedUser &&
        (message.senderId._id === selectedUser._id ||
          message.receiverId._id === selectedUser._id)
      ) {
        setMessages((prev) => [...prev, message]);
      }
    });

    socket.on("message-sent", (message: Message) => {
      setMessages((prev) => [...prev, message]);
    });

    socket.on("user-typing", (userId: string) => {
      if (selectedUser && userId === selectedUser._id) {
        setIsTyping(true);
      }
    });

    socket.on("user-stop-typing", (userId: string) => {
      if (selectedUser && userId === selectedUser._id) {
        setIsTyping(false);
      }
    });

    return () => {
      socket.off("receive-message");
      socket.off("message-sent");
      socket.off("user-typing");
      socket.off("user-stop-typing");
    };
  }, [socket, selectedUser]);

  // Scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedUser || !socket || !currentUser) return;

    socket.emit("send-message", {
      senderId: currentUser._id,
      receiverId: selectedUser._id,
      message: newMessage,
      messageType: "text",
    });

    setNewMessage("");
    handleStopTyping();
  };

  const handleTyping = () => {
    if (!socket || !selectedUser || !currentUser) return;

    socket.emit("typing", {
      senderId: currentUser._id,
      receiverId: selectedUser._id,
    });

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      handleStopTyping();
    }, 2000);
  };

  const handleStopTyping = () => {
    if (!socket || !selectedUser || !currentUser) return;

    socket.emit("stop-typing", {
      senderId: currentUser._id,
      receiverId: selectedUser._id,
    });
  };

  const formatTime = (date: string) => {
    return new Date(date).toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Helper: get unread count for a user
  const getUnreadCount = (userId: string) => {
    return messages.filter((msg) => msg.senderId._id === userId && !msg.read)
      .length;
  };

  return (
    <>
      <Navbar />
      <div className="flex h-screen pt-20 bg-gray-100">
        {/* Sidebar */}
        <aside
          className="fixed top-0 left-0 z-40 w-64 h-screen pt-20 transition-transform 
                     -translate-x-full  border-r border-gray-200 sm:translate-x-0 
                    bg-[#8ebdcc]"
        >
          <div className="h-full px-3 pb-4 overflow-y-auto bg-[#8ebdcc]">
            <div className="mb-4 p-2">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                Messages
              </h2>
            </div>

            <div className="space-y-1">
              {users.map((user) => {
                const unreadCount = getUnreadCount(user._id);

                return (
                  <div
                    key={user._id}
                    onClick={() => setSelectedUser(user)}
                    className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-all duration-200
                      ${
                        selectedUser?._id === user._id
                          ? "bg-blue-50 border-l-4 border-blue-600 dark:bg-blue-900/20"
                          : "hover:bg-gray-100 dark:hover:bg-gray-700"
                      }`}
                  >
                    <div className="relative">
                      <img
                        className="w-10 h-10 rounded-full"
                        src={`https://ui-avatars.com/api/?name=${user.name}&background=random`}
                        alt={user.name}
                      />
                      {onlineUsers.has(user._id) && (
                        <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white rounded-full dark:border-gray-800"></span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-blue-900  truncate">
                        {user.name}
                      </p>
                      <p className="text-xs text-blue-500 truncate">
                        {onlineUsers.has(user._id) ? "Online" : "Offline"}
                      </p>
                    </div>
                    {unreadCount > 0 && (
                      <span className="ml-auto bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-full">
                        {unreadCount}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
              <button
                onClick={() => dispatch(logoutUser())}
                className="flex items-center w-full p-2 text-gray-900 rounded-lg dark:text-white 
                         hover:bg-gray-100 dark:hover:bg-gray-700 group"
              >
                <svg
                  className="w-5 h-5 text-gray-500"
                  fill="none"
                  viewBox="0 0 18 16"
                >
                  <path
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M1 8h11m0 0L8 4m4 4-4 4m4-11h3a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-3"
                  />
                </svg>
                <span className="ml-3 text-black">Logout</span>
              </button>
            </div>
          </div>
        </aside>

        {/* Main Content - Chat Area */}
        <div className="flex-1 sm:ml-64">
          {selectedUser ? (
            <div className="flex flex-col h-full bg-white shadow-xl rounded-lg overflow-hidden">
              {/* Chat Header */}
              <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-r from-blue-600 to-blue-700 text-white">
                <div className="flex items-center space-x-3">
                  <div className="relative">
                    <img
                      src={`https://ui-avatars.com/api/?name=${selectedUser.name}&background=4F46E5&color=fff`}
                      alt="Avatar"
                      className="w-12 h-12 rounded-full border-2 border-white shadow-md"
                    />
                    {onlineUsers.has(selectedUser._id) && (
                      <span className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-green-400 border-2 border-white rounded-full"></span>
                    )}
                  </div>
                  <div>
                    <h2 className="font-semibold text-lg">
                      {selectedUser.name}
                    </h2>
                    <p className="text-xs text-blue-100">
                      {onlineUsers.has(selectedUser._id) ? "Online" : "Offline"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Messages Area */}
              <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-gradient-to-b from-gray-50 to-gray-100">
                {messages.map((msg) => {
                  const isCurrentUser = msg.senderId._id === currentUser?._id;

                  return (
                    <div
                      key={msg._id}
                      className={`flex items-start space-x-2 ${
                        isCurrentUser ? "justify-end" : ""
                      }`}
                    >
                      {!isCurrentUser && (
                        <img
                          src={`https://ui-avatars.com/api/?name=${msg.senderId.name}&background=4F46E5&color=fff`}
                          alt="Avatar"
                          className="w-8 h-8 rounded-full mt-1 flex-shrink-0"
                        />
                      )}
                      <div
                        className={`flex flex-col max-w-xs lg:max-w-md ${
                          isCurrentUser ? "items-end" : ""
                        }`}
                      >
                        <div
                          className={`rounded-2xl px-4 py-3 shadow-md ${
                            isCurrentUser
                              ? "bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-tr-sm"
                              : "bg-white text-gray-800 rounded-tl-sm"
                          }`}
                        >
                          <p className="text-sm leading-relaxed">
                            {msg.message}
                          </p>
                        </div>
                        <span
                          className={`text-xs text-gray-500 mt-1.5 ${
                            isCurrentUser ? "mr-3" : "ml-3"
                          }`}
                        >
                          {formatTime(msg.createdAt)}
                        </span>
                      </div>
                    </div>
                  );
                })}

                {isTyping && (
                  <div className="flex items-start space-x-2">
                    <img
                      src={`https://ui-avatars.com/api/?name=${selectedUser.name}&background=4F46E5&color=fff`}
                      alt="Avatar"
                      className="w-8 h-8 rounded-full mt-1"
                    />
                    <div className="bg-white rounded-2xl rounded-tl-sm px-5 py-3 shadow-md">
                      <div className="flex space-x-1.5">
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                        <div
                          className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                          style={{ animationDelay: "0.2s" }}
                        ></div>
                        <div
                          className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                          style={{ animationDelay: "0.4s" }}
                        ></div>
                      </div>
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {/* Input Area */}
              <form
                onSubmit={handleSendMessage}
                className="px-6 py-4 bg-white border-t border-gray-200"
              >
                <div className="flex items-center space-x-3">
                  <div className="flex-1 relative">
                    <input
                      type="text"
                      value={newMessage}
                      onChange={(e) => {
                        setNewMessage(e.target.value);
                        handleTyping();
                      }}
                      placeholder="Type a message..."
                      className="w-full px-5 py-3 border text-black border-gray-300 rounded-full 
                               focus:outline-none focus:border-blue-500 focus:ring-2 
                               focus:ring-blue-200 transition-all duration-200 "
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={!newMessage.trim()}
                    className="px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 
                             text-white rounded-full hover:from-blue-700 hover:to-blue-800 
                             transition-all duration-200 font-medium shadow-md 
                             hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Send
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <svg
                  className="mx-auto h-12 w-12 text-gray-400"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                  />
                </svg>
                <h3 className="mt-2 text-sm font-medium text-gray-900">
                  No conversation selected
                </h3>
                <p className="mt-1 text-sm text-gray-500">
                  Choose a user from the sidebar to start chatting
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default Home;
