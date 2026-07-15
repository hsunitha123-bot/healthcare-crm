import { lazy, Suspense } from "react"
import { createBrowserRouter, Navigate } from "react-router-dom"
import { CircularProgress, Box } from "@mui/material"
import AppLayout from "./components/layout/AppLayout"
import ProtectedRoute from "./components/common/ProtectedRoute"

const Login = lazy(() => import("./pages/Login"))
const Register = lazy(() => import("./pages/Register"))
const Dashboard = lazy(() => import("./pages/Dashboard"))
const Interactions = lazy(() => import("./pages/Interactions"))
const InteractionDetail = lazy(() => import("./pages/InteractionDetail"))
const LogInteraction = lazy(() => import("./pages/LogInteraction"))
const HCPDirectory = lazy(() => import("./pages/HCPDirectory"))
const HCPDetail = lazy(() => import("./pages/HCPDetail"))
const Analytics = lazy(() => import("./pages/Analytics"))
const NotFound = lazy(() => import("./pages/NotFound"))

function Loader() { return (<Box display="flex" justifyContent="center" alignItems="center" minHeight="100vh"><CircularProgress /></Box>) }

export const router = createBrowserRouter([{ path: "/login", element: <Suspense fallback={<Loader />}><Login /></Suspense> }, { path: "/register", element: <Suspense fallback={<Loader />}><Register /></Suspense> }, { path: "/", element: <ProtectedRoute><AppLayout /></ProtectedRoute>, children: [{ index: true, element: <Navigate to="/dashboard" replace /> }, { path: "dashboard", element: <Suspense fallback={<Loader />}><Dashboard /></Suspense> }, { path: "interactions", element: <Suspense fallback={<Loader />}><Interactions /></Suspense> }, { path: "interactions/:id", element: <Suspense fallback={<Loader />}><InteractionDetail /></Suspense> }, { path: "interactions/log", element: <Suspense fallback={<Loader />}><LogInteraction /></Suspense> }, { path: "hcp", element: <Suspense fallback={<Loader />}><HCPDirectory /></Suspense> },{ path: "hcp/:id", element: <Suspense fallback={<Loader />}><HCPDetail /></Suspense> }, { path: "analytics", element: <Suspense fallback={<Loader />}><Analytics /></Suspense> }] }, { path: "*", element: <Suspense fallback={<Loader />}><NotFound /></Suspense> }])
