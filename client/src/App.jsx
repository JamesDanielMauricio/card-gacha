import React, { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useStore } from './hooks/useStore';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import HomePage from './pages/HomePage';
import GachaPage from './pages/GachaPage';
import CollectionPage from './pages/CollectionPage';
import LeaderboardPage from './pages/LeaderboardPage';
import ShopPage from './pages/ShopPage';
import ProfilePage from './pages/ProfilePage';
import MissionsPage from './pages/MissionsPage';

function ProtectedRoute({ children }) {
  const { user, token } = useStore();
  if (!token && !user) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  const { token, refreshUser } = useStore();

  useEffect(() => {
    if (token) {
      refreshUser();
    }
  }, [token]);

  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/" element={
        <ProtectedRoute>
          <Layout />
        </ProtectedRoute>
      }>
        <Route index element={<HomePage />} />
        <Route path="gacha" element={<GachaPage />} />
        <Route path="collection" element={<CollectionPage />} />
        <Route path="leaderboard" element={<LeaderboardPage />} />
        <Route path="shop" element={<ShopPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="missions" element={<MissionsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
