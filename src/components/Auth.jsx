import { useState } from 'react';
import { supabase } from '../supabaseClient';

export default function Auth() {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [role, setRole] = useState('student'); // 'student' or 'teacher'
  const [verificationCode, setVerificationCode] = useState('');


  const handleAuth = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    if (!email || !password) {
      setErrorMsg('Please enter both email and password.');
      setLoading(false);
      return;
    }

    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters long.');
      setLoading(false);
      return;
    }

    try {
      if (isSignUp) {
        if (role === 'teacher' && verificationCode.trim() !== 'BU-FACULTY-2026') {
          setErrorMsg('Invalid Faculty Verification Code. Please check with your administrator.');
          setLoading(false);
          return;
        }

        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              role: role,
            }
          }
        });

        if (error) throw error;
        
        setSuccessMsg('Account created successfully! You are now signed in.');
        setEmail('');
        setPassword('');
        setVerificationCode('');
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) throw error;
      }
    } catch (err) {
      setErrorMsg(err.message || 'An error occurred during authentication.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card glass-panel">
        <div className="auth-header">
          <div className="logo-icon" style={{ margin: '0 auto 1rem auto' }}>CN</div>
          <h2>Campus Notice Board</h2>
          <p>{isSignUp ? 'Create a new account' : 'Sign in to your account'}</p>
        </div>

        <div className="auth-tabs">
          <div
            className={`auth-tab ${!isSignUp ? 'active' : ''}`}
            onClick={() => {
              setIsSignUp(false);
              setErrorMsg('');
              setSuccessMsg('');
            }}
          >
            Sign In
          </div>
          <div
            className={`auth-tab ${isSignUp ? 'active' : ''}`}
            onClick={() => {
              setIsSignUp(true);
              setErrorMsg('');
              setSuccessMsg('');
            }}
          >
            Sign Up
          </div>
        </div>

        {errorMsg && <div className="auth-error">{errorMsg}</div>}
        {successMsg && <div className="auth-success">{successMsg}</div>}

        <form onSubmit={handleAuth}>
          <div className="form-group">
            <label htmlFor="email">Email Address</label>
            <input
              id="email"
              type="email"
              className="form-input"
              placeholder="e.g. student@bahria.edu.pk"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              className="form-input"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          {isSignUp && (
            <>
              <div className="form-group">
                <label style={{ display: 'block', marginBottom: '0.5rem' }}>I am registering as:</label>
                <div style={{ display: 'flex', gap: '1rem' }}>
                  <button
                    type="button"
                    className={`btn ${role === 'student' ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ flex: 1, padding: '0.55rem' }}
                    onClick={() => setRole('student')}
                  >
                    👤 Student
                  </button>
                  <button
                    type="button"
                    className={`btn ${role === 'teacher' ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ flex: 1, padding: '0.55rem' }}
                    onClick={() => setRole('teacher')}
                  >
                    🔑 Teacher
                  </button>
                </div>
              </div>

              {role === 'teacher' && (
                <div className="form-group" style={{ animation: 'slideIn 0.2s ease-out' }}>
                  <label htmlFor="verificationCode">Faculty Verification Code</label>
                  <input
                    id="verificationCode"
                    type="password"
                    className="form-input"
                    placeholder="Enter BU-FACULTY-2026"
                    value={verificationCode}
                    onChange={(e) => setVerificationCode(e.target.value)}
                    required
                  />
                </div>
              )}
            </>
          )}


          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', marginTop: '1rem', padding: '0.85rem' }}
            disabled={loading}
          >
            {loading ? 'Processing...' : isSignUp ? 'Create Account' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}
