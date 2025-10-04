import { createContext, useContext, useEffect, useState } from "react";
import { io, Socket } from "socket.io-client";
import { useAppSelector } from "../hooks/hook";

interface SocketContextType {
  socket: Socket | null;
  onlineUsers: Set<string>;
}

const SocketContext = createContext<SocketContextType>({
  socket: null,
  onlineUsers: new Set(),
});

export const useSocket = () => useContext(SocketContext);

export const SocketProvider = ({children}:{children:React.ReactNode})=>{
    const [socket,setSocket] = useState<Socket | null>(null);
    const [onlineUsers,setOnlineUsers] = useState<Set<string>>(new Set());
    const {user} = useAppSelector(state=>state.auth);

    useEffect(()=>{
        if(user){
            const newSocket = io('http://localhost:8000',{withCredentials:true});

            newSocket.on('connect',()=>{
                console.log('Connected to socket server');
                newSocket.emit('user-online',user._id);
            })

            newSocket.on('user-status-change',(data:{userId:string;isOnline:boolean})=>{
                setOnlineUsers(prev =>{
                    const updated = new Set(prev);
                    if(data.isOnline) {
                        updated.add(data.userId)
                    }else{
                        updated.delete(data.userId)
                    }
                    return updated;
                })
            });

            setSocket(newSocket);

            return ()=>{
                newSocket.close();
            }
        }
    },[user]);

    return (
        <SocketContext.Provider value={{socket,onlineUsers}}>
            {children}
        </SocketContext.Provider>
    )
}