import { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import NoticeCard from './NoticeCard';
import NoticeForm from './NoticeForm';

export default function TeacherDashboard({ session }) {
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
      .channel('teacher_notices_realtime')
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
            addToast('Notice removed successfully.', 'info');
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const handleLocalDelete = (deletedId) => {
    setNotices((prev) => prev.filter((n) => n.id !== deletedId));
    addToast('Your notice was deleted successfully.', 'success');
  };

  const handleLocalAdd = (newNotice) => {
    setNotices((prev) => {
      const exists = prev.some((n) => n.id === newNotice.id);
      if (exists) return prev;
      return [newNotice, ...prev];
    });
    addToast('Notice published successfully!', 'success');
  };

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

      {/* Sidebar: Filters & Post Form */}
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

        {/* Publish Notice Form */}
        <NoticeForm session={session} onNoticePosted={handleLocalAdd} />
      </div>

      {/* Main Feed: Teacher Feed */}
      <div className="feed-section">
        {/* Statistics Widgets */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
          <div className="glass-panel" style={{ padding: '1rem', textAlign: 'center' }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Total Posts</div>
            <div className="title-gradient" style={{ fontSize: '1.8rem', fontWeight: '800', marginTop: '0.25rem' }}>{counts.all}</div>
          </div>
          <div className="glass-panel" style={{ padding: '1rem', textAlign: 'center', borderLeft: '3px solid var(--color-urgent)' }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Urgent</div>
            <div style={{ fontSize: '1.8rem', fontWeight: '800', marginTop: '0.25rem', color: 'var(--color-urgent)' }}>{counts.urgent}</div>
          </div>
          <div className="glass-panel" style={{ padding: '1rem', textAlign: 'center', borderLeft: '3px solid var(--color-academic)' }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Academic</div>
            <div style={{ fontSize: '1.8rem', fontWeight: '800', marginTop: '0.25rem', color: 'var(--color-academic)' }}>{counts.academic}</div>
          </div>
          <div className="glass-panel" style={{ padding: '1rem', textAlign: 'center', borderLeft: '3px solid var(--color-event)' }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Events</div>
            <div style={{ fontSize: '1.8rem', fontWeight: '800', marginTop: '0.25rem', color: 'var(--color-event)' }}>{counts.event}</div>
          </div>
        </div>

        <div className="feed-header glass-panel" style={{ padding: '1rem 1.75rem' }}>
          <div className="feed-title-count">
            ⚙️ Faculty Notice Desk
            <span className="feed-count">
              ({filteredNotices.length} notices shown)
            </span>
          </div>
          <div className="live-badge">
            <span className="live-dot"></span> Admin Control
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
            <p>Publish a notice in the form on the left to get started.</p>
          </div>
        ) : (
          <div className="notice-grid">
            {filteredNotices.map((notice) => (
              <NoticeCard
                key={notice.id}
                notice={notice}
                session={session}
                onNoticeDeleted={handleLocalDelete}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
