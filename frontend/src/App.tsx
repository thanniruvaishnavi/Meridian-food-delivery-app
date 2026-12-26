import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import Landing from './pages/Landing'
import Login from './pages/Login'
import Register from './pages/Register'
import CustomerRegister from './pages/CustomerRegister'
import RiderRegister from './pages/RiderRegister'
import RestaurantRegister from './pages/RestaurantRegister'
import UserProfile from './pages/UserProfile'
import CustomerDashboard from './pages/CustomerDashboard'
import RestaurantDashboard from './pages/RestaurantDashboard'
import DeliveryDashboard from './pages/DeliveryDashboard'
import AdminDashboard from './pages/AdminDashboard'
import Navbar from './components/Navbar'

const ProtectedRoute = ({ children, allowedRoles }: { children: React.ReactNode, allowedRoles?: string[] }) => {
  const { user, isAuthenticated, isLoading } = useAuth()

  if (isLoading) return <div className="page-container flex items-center justify-center">Loading...</div>
  if (!isAuthenticated) return <Navigate to="/login" />
  
  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" />
  }

  return <>{children}</>
}

function App() {
  const { user } = useAuth()
  
  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={user ? <Navigate to={`/${user.role === 'restaurant_owner' ? 'restaurant' : user.role === 'delivery_partner' ? 'delivery' : user.role}`} /> : <Login />} />
        
        {/* Dedicated Registration Pages for each role */}
        <Route path="/register" element={<Register />} />
        <Route path="/register/customer" element={<CustomerRegister />} />
        <Route path="/register/rider" element={<RiderRegister />} />
        <Route path="/register/restaurant" element={<RestaurantRegister />} />

        {/* User Profile matching Screenshot 2 */}
        <Route path="/profile" element={
          <ProtectedRoute>
            <UserProfile />
          </ProtectedRoute>
        } />
        
        <Route path="/customer" element={
          <ProtectedRoute allowedRoles={['customer']}>
            <CustomerDashboard />
          </ProtectedRoute>
        } />
        
        <Route path="/restaurant" element={
          <ProtectedRoute allowedRoles={['restaurant_owner']}>
            <RestaurantDashboard />
          </ProtectedRoute>
        } />
        
        <Route path="/delivery" element={
          <ProtectedRoute allowedRoles={['delivery_partner']}>
            <DeliveryDashboard />
          </ProtectedRoute>
        } />
        
        <Route path="/admin" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminDashboard />
          </ProtectedRoute>
        } />
      </Routes>
    </>
  )
}

export default App
