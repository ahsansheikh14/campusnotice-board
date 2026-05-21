import { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import NoticeCard from './NoticeCard';
import NoticeForm from './NoticeForm';

export default function NoticeBoard({ session }) {
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Real-time logs for display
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
      setErrorMsg(err.message || 'Error loading notices from database.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Initial fetch
    fetchNotices();

    // Listen to realtime updates
    const channel = supabase
      .channel('notices_realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notices' },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            const newNotice = payload.new;
            
            // Highlight addition
            addToast(`New notice posted: "${newNotice.title}" by @${newNotice.author_email.split('@')[0]}`, 'success');
            
            setNotices((prev) => {
              const alreadyExists = prev.some((n) => n.id === newNotice.id);
              if (alreadyExists) return prev;
              return [newNotice, ...prev];
            });
          } else if (payload.eventType === 'DELETE') {
            const oldId = payload.old.id;
            
            // Find deleted notice title
            const deletedNotice = notices.find(n => n.id === oldId);
            if (deletedNotice) {
              addToast(`Notice deleted: "${deletedNotice.title}"`, 'info');
            } else {
              addToast(`A notice has been removed`, 'info');
            }

            setNotices((prev) => prev.filter((n) => n.id !== oldId));
          }
        }
      )
      .subscribe((status) => {
        console.log('Realtime subscription status:', status);
      });

    // Cleanup subscription on unmount
    return () => {
      supabase.removeChannel(channel);
    };
  }, [notices]); // Add notices to dependency array to support finding names in payload triggers

  // Local delete callback to reflect immediately
  const handleLocalDelete = (deletedId) => {
    setNotices((prev) => prev.filter((n) => n.id !== deletedId));
    addToast('Your notice was deleted successfully.', 'success');
  };

  // Local addition callback to reflect immediately
  const handleLocalAdd = (newNotice) => {
    setNotices((prev) => {
      const alreadyExists = prev.some((n) => n.id === newNotice.id);
      if (alreadyExists) return prev;
      return [newNotice, ...prev];
    });
    addToast('Notice published successfully!', 'success');
  };

  // Compute notice counts per category for sidebar
  const getCategoryCounts = () => {
    const counts = { all: notices.length, academic: 0, event: 0, urgent: 0, general: 0 };
    notices.forEach((n) => {
      if (counts[n.category] !== undefined) {
        counts[n.category]++;
      }
    });
    return counts;
  };

  const counts = getCategoryCounts();

  // Filter & Search notices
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
      {/* Toast Notification Layer */}
      <div className="toast-container">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.type}`}>
            <span>{t.type === 'success' ? '🚀' : t.type === 'error' ? '❌' : 'ℹ️'}</span>
            <div>{t.message}</div>
            <span className="toast-close" onClick={() => setToasts(prev => prev.filter(x => x.id !== t.id))}>✕</span>
          </div>
        ))}
      </div>

      {/* Left Sidebar (Sticky Filters, Post Form) */}
      <div className="sidebar-sticky">
        {/* Search & Category Filter Panel */}
        <div className="filter-card glass-panel">
          <div className="form-group" style={{ marginBottom: '1.25rem' }}>
            <label htmlFor="search-notices">🔍 Search Feed</label>
            <input
              id="search-notices"
              type="text"
              className="form-input"
              placeholder="Search by title, email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <h3 className="filter-title">📁 Categories</h3>
          <div className="category-list">
            {[
              { id: 'all', label: 'All Notices', dot: 'all' },
              { id: 'academic', label: '🔵 Academic', dot: 'academic' },
              { id: 'event', label: '🟡 Events', dot: 'event' },
              { id: 'urgent', label: '🔴 Urgent Info', dot: 'urgent' },
              { id: 'general', label: '🟢 General', dot: 'general' },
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

        {/* Post Form (Only shown if user session exists) */}
        {session ? (
          <NoticeForm session={session} onNoticePosted={handleLocalAdd} />
        ) : (
          <div className="form-card glass-panel" style={{ textAlign: 'center', padding: '2rem 1.5rem' }}>
            <h3 style={{ marginBottom: '0.75rem', fontSize: '1.1rem' }}>🔒 Authorized Access</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', lineHeight: '1.5', marginBottom: '1rem' }}>
              Want to publish a notice? Sign in using your registered university credentials.
            </p>
          </div>
        )}
      </div>

      {/* Right Column (Notices Feed) */}
      <div className="feed-section">
        <div className="feed-header glass-panel" style={{ padding: '1rem 1.75rem' }}>
          <div className="feed-title-count">
            📰 Notices Board
            <span className="feed-count">
              ({filteredNotices.length} shown of {notices.length})
            </span>
          </div>
          <div className="live-badge">
            <span className="live-dot"></span> Live updates active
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
            <button className="btn btn-secondary" onClick={fetchNotices} style={{ marginTop: '0.5rem' }}>
              Retry Connection
            </button>
          </div>
        ) : filteredNotices.length === 0 ? (
          <div className="no-notices glass-panel">
            <div className="no-notices-icon">📭</div>
            <h3>No Notices Found</h3>
            <p>
              {searchQuery || selectedCategory !== 'all'
                ? "We couldn't find any notices matching your filters. Try clearing your search!"
                : "The bulletin board is empty right now. Be the first to publish a notice!"}
            </p>
            {(searchQuery || selectedCategory !== 'all') && (
              <button
                className="btn btn-secondary"
                onClick={() => {
                  setSelectedCategory('all');
                  setSearchQuery('');
                }}
                style={{ marginTop: '0.5rem' }}
              >
                Clear All Filters
              </button>
            )}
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
