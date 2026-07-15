import { Navigate } from "react-router-dom"
import { useAppSelector } from "../../store/hooks"

export default function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const token = useAppSelector(s => s.auth.token)
  const hasValidSession = !!token || !!localStorage.getItem("demo_token")
  if (!hasValidSession) return <Navigate to="/login" replace />
  return <>{children}</>
}
