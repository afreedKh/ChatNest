import { useEffect, type ReactNode } from "react";
import { useAppDispatch, useAppSelector } from "../hooks/hook";
import { homePage } from "../features/auth/authSlice";
import { Navigate } from "react-router-dom";

const PublicRoute = ({ children }: { children: ReactNode }) => {
  const dispatch = useAppDispatch();
  const auth = useAppSelector((state) => state.auth);
  useEffect(() => {
    dispatch(homePage());
  }, []);

  return auth.user ? <Navigate to={"/"} replace /> : children;
};

export default PublicRoute;
