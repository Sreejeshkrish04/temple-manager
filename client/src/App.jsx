import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './components/Dashboard';
import TransactionForm from './components/TransactionForm';
import ReportView from './components/ReportView';

import Login from './components/Login';

const ProtectedRoute = ({ children }) => {
    const isAuthenticated = localStorage.getItem('isAuthenticated') === 'true';
    if (!isAuthenticated) {
        return <Login />; // Or Redirect to /login
    }
    return children;
};

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={
            <ProtectedRoute>
                <Layout />
            </ProtectedRoute>
        }>
          <Route index element={<Dashboard />} />
          <Route path="income" element={<TransactionForm type="income" />} />
          <Route path="expense" element={<TransactionForm type="expense" />} />
          <Route path="reports" element={<ReportView />} />
          <Route path="scan" element={<div>Scan (Future)</div>} />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;
