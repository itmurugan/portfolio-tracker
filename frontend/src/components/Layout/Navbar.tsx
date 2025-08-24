import React from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { LogOut, User } from 'lucide-react';

const Navbar: React.FC = () => {
  const { user, logout } = useAuth();

  return (
    <nav className="navbar">
      <div className="container">
        <div className="flex justify-between items-center" style={{height: '4rem'}}>
          <div className="flex items-center">
            <h1 style={{fontSize: '1.25rem', fontWeight: 'bold', color: '#111827'}}>Portfolio Tracker</h1>
          </div>

          <div className="flex items-center space-x-4">
            <div className="flex items-center" style={{gap: '0.5rem', color: '#374151'}}>
              <User size={20} />
              <span style={{fontWeight: '500'}}>{user?.firstName} {user?.lastName}</span>
            </div>
            
            <button
              onClick={logout}
              className="flex items-center"
              style={{
                gap: '0.5rem',
                color: '#6b7280',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                padding: '0.5rem',
                borderRadius: '0.375rem',
                transition: 'color 0.2s'
              }}
              title="Logout"
              onMouseOver={(e) => e.currentTarget.style.color = '#111827'}
              onMouseOut={(e) => e.currentTarget.style.color = '#6b7280'}
            >
              <LogOut size={20} />
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;