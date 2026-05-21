import { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import NoticeCard from './NoticeCard';

export default function StudentDashboard({ session }) {
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [toasts, setToasts] = useState([]);

  const addToast = (message, type = 'info') => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  };

  const fetchNotices = async () => {
    try {
      setErrorMsg('');
      const { data, error } = await supabase
        .from('notices')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setNotices(data || []);
    } catch (err) {
      setErrorMsg(err.message || 'Error loading notices.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotices();

    const channel = supabase
      .channel('student_notices_realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notices' },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            const newNotice = payload.new;
            addToast(`Notice: "${newNotice.title}" posted by @${newNotice.author_email.split('@')[0]}`, 'success');
            setNotices((prev) => {
              const exists = prev.some((n) => n.id === newNotice.id);
              if (exists) return prev;
              return [newNotice, ...prev];
            });
          } else if (payload.eventType === 'DELETE') {
            const oldId = payload.old.id;
            setNotices((prev) => prev.filter((n) => n.id !== oldId));
            addToast('A notice was removed by the administrator.', 'info');
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const counts = {
    all: notices.length,
    academic: notices.filter((n) => n.category === 'academic').length,
    event: notices.filter((n) => n.category === 'event').length,
    urgent: notices.filter((n) => n.category === 'urgent').length,
    general: notices.filter((n) => n.category === 'general').length,
  };

  const filteredNotices = notices.filter((notice) => {
    const matchesCategory = selectedCategory === 'all' || notice.category === selectedCategory;
    const matchesSearch =
      notice.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      notice.body.toLowerCase().includes(searchQuery.toLowerCase()) ||
      notice.author_email.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="board-layout">
      {/* Toast Layer */}
      <div className="toast-container">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.type}`}>
            <span>{t.type === 'success' ? '🚀' : 'ℹ️'}</span>
            <div>{t.message}</div>
            <span className="toast-close" onClick={() => setToasts(prev => prev.filter(x => x.id !== t.id))}>✕</span>
          </div>
        ))}
      </div>

      {/* Sidebar: Filters & Student Links */}
      <div className="sidebar-sticky">
        <div className="filter-card glass-panel">
          <div className="form-group" style={{ marginBottom: '1.25rem' }}>
            <label htmlFor="search-notices">🔍 Search Notices</label>
            <input
              id="search-notices"
              type="text"
              className="form-input"
              placeholder="Search title, email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <h3 className="filter-title">📁 Categories</h3>
          <div className="category-list">
            {[
              { id: 'all', label: 'All Notices' },
              { id: 'academic', label: '🔵 Academic' },
              { id: 'event', label: '🟡 Events' },
              { id: 'urgent', label: '🔴 Urgent Info' },
              { id: 'general', label: '🟢 General' },
            ].map((cat) => (
              <div
                key={cat.id}
                className={`category-item ${selectedCategory === cat.id ? 'active' : ''}`}
                onClick={() => setSelectedCategory(cat.id)}
              >
                <span>{cat.label}</span>
                <span className="category-count">{counts[cat.id]}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Student Quick Resources Widget */}
        <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <h3 style={{ fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', borderBottom: '1px solid var(--surface-border)', paddingBottom: '0.5rem', marginBottom: '0.25rem' }}>
            🎓 Student Portal
          </h3>
          <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.85rem' }}>
            <li>
              <a href="#" className="title-gradient" style={{ textDecoration: 'none', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                📅 Semester Timetable
              </a>
              <span style={{ display: 'block', color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: '0.15rem' }}>View class schedules & halls</span>
            </li>
            <li>
              <a href="#" className="title-gradient" style={{ textDecoration: 'none', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                📝 Exam Registration
              </a>
              <span style={{ display: 'block', color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: '0.15rem' }}>Submit exam sheets and forms</span>
            </li>
            <li>
              <a href="#" className="title-gradient" style={{ textDecoration: 'none', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                📚 Course Catalogs
              </a>
              <span style={{ display: 'block', color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: '0.15rem' }}>Reference course books and manuals</span>
            </li>
          </ul>
        </div>
      </div>

      {/* Main Feed: Read-only Notices */}
      <div className="feed-section">
        <div className="feed-header glass-panel" style={{ padding: '1rem 1.75rem' }}>
          <div className="feed-title-count">
            📚 Student Bulletin
            <span className="feed-count">
              ({filteredNotices.length} notices shown)
            </span>
          </div>
          <div className="live-badge">
            <span className="live-dot"></span> Syncing Live
          </div>
        </div>

        {loading ? (
          <div className="no-notices glass-panel">
            <div style={{ fontSize: '1.2rem', color: 'var(--text-secondary)' }}>
              ⚡ Syncing with Bahria database...
            </div>
          </div>
        ) : errorMsg ? (
          <div className="no-notices glass-panel" style={{ borderLeft: '4px solid var(--color-urgent)' }}>
            <div className="no-notices-icon">⚠️</div>
            <h3>Connection Error</h3>
            <p style={{ color: 'var(--color-urgent)' }}>{errorMsg}</p>
          </div>
        ) : filteredNotices.length === 0 ? (
          <div className="no-notices glass-panel">
            <div className="no-notices-icon">📭</div>
            <h3>No Active Notices</h3>
            <p>Everything is currently quiet on the bulletin board.</p>
          </div>
        ) : (
          <div className="notice-grid">
            {filteredNotices.map((notice) => (
              <NoticeCard
                key={notice.id}
                notice={notice}
                session={session}
                onNoticeDeleted={null} /* Students cannot delete notices */
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
