import { useState, useEffect } from 'react';
import { supabase, isConfigured } from './supabaseClient';
import StudentDashboard from './components/StudentDashboard';
import TeacherDashboard from './components/TeacherDashboard';
import Auth from './components/Auth';


export default function App() {
  const [session, setSession] = useState(null);
  const [showAuth, setShowAuth] = useState(false);
  const [authChecking, setAuthChecking] = useState(true);
  const [userRole, setUserRole] = useState('student'); // 'student' or 'teacher'

  const fetchUserRole = async (userId) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', userId)
        .single();
      if (error) throw error;
      if (data) {
        setUserRole(data.role || 'student');
      }
    } catch (err) {
      console.error('Error fetching user role:', err);
    }
  };


  useEffect(() => {
    if (!isConfigured) {
      setAuthChecking(false);
      return;
    }

    // 1. Check current session on mount
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      setSession(session);
      if (session) {
        await fetchUserRole(session.user.id);
      }
      setAuthChecking(false);
    });

    // 2. Listen for auth changes (SignIn, SignOut, etc.)
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      setSession(session);
      if (session) {
        await fetchUserRole(session.user.id);
        setShowAuth(false); // Close auth screen once signed in
      } else {
        setUserRole('student');
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);


  const handleSignOut = async () => {
    if (window.confirm('Are you sure you want to sign out?')) {
      await supabase.auth.signOut();
    }
  };

  const getUsername = (email) => {
    if (!email) return 'User';
    return email.split('@')[0];
  };

  // -------------------------------------------------------------
  // Render guidance screen if keys are not set in .env.local
  // -------------------------------------------------------------
  if (!isConfigured) {
    return (
      <div className="app-container">
        {/* Premium Header Bar */}
        <header className="app-header glass-panel">
          <div className="logo-section">
            <div className="logo-icon">BU</div>
            <div className="logo-title">
              <h1>BAHRIA UNIVERSITY</h1>
              <div className="logo-subtitle">Department of Software Engineering</div>
            </div>
          </div>
        </header>

        {/* Configuration Setup Helper Banner */}
        <div className="glass-panel" style={{ padding: '3.5rem 2.5rem', textAlign: 'center', borderLeft: '4px solid var(--color-urgent)', animation: 'slideIn 0.4s ease-out' }}>
          <h2 className="title-gradient" style={{ fontSize: '1.8rem', marginBottom: '1.25rem' }}>
            🛠️ Backend Connection Required
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: '1.6', marginBottom: '1.75rem', maxWidth: '600px', margin: '0 auto 1.75rem auto' }}>
            The application is running successfully, but the environment API keys in your local <strong><code>.env.local</code></strong> file are currently empty. Let's bind them to connect to your Supabase project!
          </p>

          <div style={{ background: 'rgba(0,0,0,0.3)', padding: '1.5rem', borderRadius: '12px', textAlign: 'left', maxWidth: '550px', margin: '0 auto 2.25rem auto', fontSize: '0.9rem', border: '1px solid var(--surface-border)', lineHeight: '1.6' }}>
            <span style={{ color: 'var(--color-urgent)', fontWeight: '700', fontSize: '0.95rem', display: 'block', marginBottom: '0.5rem' }}>
              🔧 How to resolve this in 1 minute:
            </span>
            <ol style={{ marginLeft: '1.25rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <li>Open your project folder in your code editor and double-click the <code>.env.local</code> file.</li>
              <li>Go to your <strong>Supabase Dashboard</strong> &gt; <strong>Settings (Gear Icon)</strong> &gt; <strong>API</strong>.</li>
              <li>Copy the <strong>Project URL</strong> and paste it next to <code>VITE_SUPABASE_URL=</code></li>
              <li>Copy the <strong>anon public key</strong> and paste it next to <code>VITE_SUPABASE_ANON_KEY=</code></li>
              <li><strong>Save the file</strong>. The webpage will automatically reload with your beautiful Campus Notice Board active!</li>
            </ol>
          </div>

          <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>
            Vite Developer Tool • Local variables must be prefaced with <code>VITE_</code> to be accessible in code.
          </p>
        </div>

        <footer style={{ marginTop: '4rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.8rem', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '1.5rem' }}>
          <p>Bahria University, Islamabad Campus • Cloud Computing Lab 10A • Instructor: Engr. Salman Zafar</p>
        </footer>
      </div>
    );
  }

  return (
    <div className="app-container">
      {/* Premium Header Bar */}
      <header className="app-header glass-panel">
        <div className="logo-section">
          <div className="logo-icon">BU</div>
          <div className="logo-title">
            <h1>BAHRIA UNIVERSITY</h1>
            <div className="logo-subtitle">Department of Software Engineering</div>
          </div>
        </div>

        <div className="user-nav-status">
          {session ? (
            <>
              <div className="status-badge">
                <span className="status-indicator online"></span>
                <span style={{ color: 'var(--text-primary)' }}>
                  👤 @{getUsername(session.user.email)} ({userRole === 'teacher' ? 'Faculty 🔑' : 'Student 👤'})
                </span>
              </div>
              <button onClick={handleSignOut} className="btn btn-secondary">
                🚪 Sign Out
              </button>
            </>

          ) : (
            <>
              <div className="status-badge">
                <span className="status-indicator offline"></span>
                <span style={{ color: 'var(--text-secondary)' }}>Guest Mode</span>
              </div>
              {showAuth ? (
                <button onClick={() => setShowAuth(false)} className="btn btn-secondary">
                  ⬅️ View Feed
                </button>
              ) : (
                <button onClick={() => setShowAuth(true)} className="btn btn-primary">
                  🔑 Sign In / Sign Up
                </button>
              )}
            </>
          )}
        </div>
      </header>

      {/* Main Content Area */}
      {authChecking ? (
        <div className="glass-panel" style={{ padding: '4rem', textAlign: 'center' }}>
          <h2 className="title-gradient" style={{ fontSize: '1.5rem', marginBottom: '1rem' }}>
            Synchronizing Secure Core...
          </h2>
          <p style={{ color: 'var(--text-secondary)' }}>Loading security layers and auth configuration...</p>
        </div>
      ) : showAuth && !session ? (
        <div style={{ animation: 'slideIn 0.3s ease-out' }}>
          <Auth />
        </div>
      ) : userRole === 'teacher' ? (
        <TeacherDashboard session={session} />
      ) : (
        <StudentDashboard session={session} />
      )}

      {/* Bottom Lab Footer */}
      <footer style={{ marginTop: '4rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.8rem', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '1.5rem' }}>
        <p>Bahria University, Islamabad Campus • Cloud Computing Lab 10A • Instructor: Engr. Salman Zafar</p>
        <p style={{ marginTop: '0.25rem', opacity: 0.6 }}>Designed & Engineered with React, Supabase & Vercel</p>
      </footer>
    </div>
  );
}
