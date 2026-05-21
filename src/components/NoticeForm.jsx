import { useState } from 'react';
import { supabase } from '../supabaseClient';

export default function NoticeForm({ session, onNoticePosted }) {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState('general');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');

    if (!title.trim() || !body.trim()) {
      setErrorMsg('Title and body text are required.');
      setLoading(false);
      return;
    }

    try {
      const user = session?.user;
      if (!user) throw new Error('You must be signed in to post a notice.');

      const { data, error } = await supabase
        .from('notices')
        .insert([
          {
            title: title.trim(),
            body: body.trim(),
            category,
            user_id: user.id,
            author_email: user.email,
          },
        ])
        .select();

      if (error) throw error;

      // Clear form inputs
      setTitle('');
      setBody('');
      setCategory('general');

      if (onNoticePosted) {
        onNoticePosted(data[0]);
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to submit notice.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="form-card glass-panel">
      <h3 className="form-title">
        <span style={{ color: 'var(--primary)' }}>📢</span> Post New Notice
      </h3>

      {errorMsg && <div className="auth-error" style={{ marginBottom: '1rem' }}>{errorMsg}</div>}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="notice-title">Notice Title</label>
          <input
            id="notice-title"
            type="text"
            className="form-input"
            placeholder="e.g. Midterm Exams Schedule"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            maxLength={100}
          />
        </div>

        <div className="form-group">
          <label htmlFor="notice-category">Category</label>
          <select
            id="notice-category"
            className="form-select"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="general">🟢 General</option>
            <option value="academic">🔵 Academic</option>
            <option value="event">🟡 Event</option>
            <option value="urgent">🔴 Urgent</option>
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="notice-body">Notice Description</label>
          <textarea
            id="notice-body"
            className="form-textarea"
            placeholder="Describe the notice in detail..."
            value={body}
            onChange={(e) => setBody(e.target.value)}
            required
            maxLength={1000}
          />
        </div>

        <button
          type="submit"
          className="btn btn-primary"
          style={{ width: '100%', padding: '0.75rem' }}
          disabled={loading}
        >
          {loading ? 'Posting...' : 'Publish Notice'}
        </button>
      </form>
    </div>
  );
}
