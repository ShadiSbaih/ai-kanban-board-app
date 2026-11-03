import { lazy, Suspense } from "react";
import { FullScreenSpinner } from "../shared/ui/Spinner";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { AuthProvider } from "../features/auth/AuthContext";
import {
  ProtectedRoute,
  PublicOnlyRoute,
} from "../features/auth/ProtectedRoute";

const queryClient = new QueryClient();

const Landing = lazy(() => import("../features/landing/Landing"));
const Login = lazy(() => import("../features/auth/Login"));
const Register = lazy(() => import("../features/auth/Register"));
const Dashboard = lazy(() => import("../features/workspace/Dashboard"));
const BoardPage = lazy(() => import("../features/boards/BoardPage"));
const MyTasks = lazy(() => import("../features/workspace/MyTasks"));
const Calendar = lazy(() => import("../features/workspace/Calendar"));
const Team = lazy(() => import("../features/workspace/Team"));
const Settings = lazy(() => import("../features/settings/Settings"));
const NotFound = lazy(() => import("../features/workspace/NotFound"));
const AppLayout = lazy(() => import("./layout/AppLayout"));

const App = () => (
  <QueryClientProvider client={queryClient}>
    <BrowserRouter>
      <AuthProvider>
        <Suspense fallback={<FullScreenSpinner />}>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route
              path="/login"
              element={
                <PublicOnlyRoute>
                  <Login />
                </PublicOnlyRoute>
              }
            />
            <Route
              path="/register"
              element={
                <PublicOnlyRoute>
                  <Register />
                </PublicOnlyRoute>
              }
            />

            <Route
              element={
                <ProtectedRoute>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/my-tasks" element={<MyTasks />} />
              <Route path="/calendar" element={<Calendar />} />
              <Route path="/team" element={<Team />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/board/:boardId" element={<BoardPage />} />
            </Route>

            <Route path="/404" element={<NotFound />} />
            <Route path="*" element={<Navigate to="/404" replace />} />
          </Routes>
        </Suspense>

        <Toaster
          position="bottom-right"
          toastOptions={{
            style: {
              background: "#ffffff",
              color: "#16161d",
              border: "1px solid #e9e8f3",
              borderRadius: "999px",
              padding: "0.6rem 1rem",
              boxShadow: "0 8px 24px rgba(28,27,64,0.1)",
              fontSize: "0.875rem",
              fontWeight: 500,
            },
          }}
        />
      </AuthProvider>
    </BrowserRouter>
  </QueryClientProvider>
);

export default App;
