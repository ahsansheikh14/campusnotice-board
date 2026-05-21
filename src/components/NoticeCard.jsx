import { useState } from 'react';
import { supabase } from '../supabaseClient';

export default function NoticeCard({ notice, session, onNoticeDeleted }) {
  const [deleting, setDeleting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const isAuthor = session?.user && session.user.id === notice.user_id;

  const formatTime = (isoString) => {
    try {
      const date = new Date(isoString);
      const now = new Date();
      const diffMs = now - date;
      const diffMins = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMins / 60);
      const diffDays = Math.floor(diffHours / 24);

      if (diffMins < 1) return 'Just now';
      if (diffMins < 60) return `${diffMins}m ago`;
      if (diffHours < 24) return `${diffHours}h ago`;
      if (diffDays < 7) return `${diffDays}d ago`;

      return date.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }) + ' ' + date.toLocaleTimeString(undefined, {
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch (e) {
      return 'Recent';
    }
  };

  const getAbsoluteDate = (isoString) => {
    try {
      return new Date(isoString).toLocaleString();
    } catch (e) {
      return '';
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this notice?')) {
      return;
    }

    setDeleting(true);
    setErrorMsg('');

    try {
      const { error } = await supabase
        .from('notices')
        .delete()
        .eq('id', notice.id);

      if (error) throw error;

      if (onNoticeDeleted) {
        onNoticeDeleted(notice.id);
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to delete notice.');
      setDeleting(false);
    }
  };

  const getAuthorDisplay = (email) => {
    if (!email) return 'Student';
    return email.split('@')[0];
  };

  return (
    <div className={`notice-card glass-panel ${notice.category}`}>
      <div className="card-top">
        <span className={`badge ${notice.category}`}>{notice.category}</span>
        <div className="card-meta">
          <span className="card-author" title={notice.author_email}>
            👤 @{getAuthorDisplay(notice.author_email)}
          </span>
          <span className="meta-dot"></span>
          <span className="card-time" title={getAbsoluteDate(notice.created_at)}>
            🕒 {formatTime(notice.created_at)}
          </span>
        </div>
      </div>

      <div className="card-body">
        <h3>{notice.title}</h3>
        <p>{notice.body}</p>
      </div>

      {(isAuthor || errorMsg) && (
        <div className="card-actions">
          {errorMsg && (
            <span className="auth-error" style={{ fontSize: '0.8rem', padding: '0.2rem 0.5rem', margin: 0, marginRight: 'auto' }}>
              {errorMsg}
            </span>
          )}
          {isAuthor && (
            <button
              onClick={handleDelete}
              className="btn btn-danger"
              style={{ fontSize: '0.8rem', padding: '0.4rem 0.8rem' }}
              disabled={deleting}
            >
              {deleting ? 'Deleting...' : '🗑️ Delete Notice'}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
