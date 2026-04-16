import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';

/**
 * ProtectedRoute — Guards routes that require payment/activation.
 * If `isActivated` is not set in localStorage, redirects the user
 * back to the SuperAdmin Dashboard where the subscription lock overlay shows.
 */
const ProtectedRoute = ({ children }) => {
    const isActivated = localStorage.getItem('isActivated') === 'true';
    const location = useLocation();

    if (!isActivated) {
        // Redirect to dashboard (which will show the lock/plan overlay)
        return <Navigate to="/dashboard/superadmindashboard" replace state={{ from: location }} />;
    }

    return children;
};

export default ProtectedRoute;
