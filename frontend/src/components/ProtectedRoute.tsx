import { useEffect, type ReactNode } from "react";
import { useAppDispatch, useAppSelector } from "../hooks/hook";
import { Navigate } from "react-router-dom";
import { homePage } from "../features/auth/authSlice";

const ProtectedRoute = ({ children }: { children: ReactNode }) => {
  const dispatch = useAppDispatch();
  const auth = useAppSelector((state) => state.auth);
  useEffect(() => {
    dispatch(homePage());
  },[]);

  return auth.user ? children : <Navigate to={"/login"} replace />;
};

export default ProtectedRoute;
