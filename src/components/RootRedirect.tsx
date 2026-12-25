import { Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import LoadingSpinner from './LoadingSpinner';
import Landing from '../features/landing/Landing';

export default function RootRedirect() {
    const { user, loading } = useAuth();

    if (loading) return <LoadingSpinner fullScreen />;

    if (!user) return <Landing />;

    if (user.role === 'admin') return <Navigate to="/admin/dashboard" replace />;
    if (user.role === 'teacher') return <Navigate to="/teacher/dashboard" replace />;
    return <Navigate to="/student/dashboard" replace />;
}
