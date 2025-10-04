import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';

export default function ProtectedRoute({ roles = [], children }) {
  let token = '';
  let user = null;
  try {
    token = localStorage.getItem('token') || '';
    const raw = localStorage.getItem('user');
    user = raw ? JSON.parse(raw) : null;
  } catch {}

  const location = useLocation();

  if (!token || !user) {
    return <Navigate to="/" replace state={{ from: location }} />;
  }

  if (roles.length && !roles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return children;
}
