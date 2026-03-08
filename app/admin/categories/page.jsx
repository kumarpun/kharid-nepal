'use client';

import { useState, useEffect } from 'react';
import { authFetch } from '@/lib/auth-client';

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState('');
  const [editId, setEditId] = useState(null);
  const [editName, setEditName] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    fetchCategories();
  }, []);

  async function fetchCategories() {
    try {
      const res = await authFetch('/api/admin/categories');
      if (!res.ok) throw new Error('Failed');
      const data = await res.json();
      setCategories(data);
    } catch {
      setError('Failed to load categories');
    } finally {
      setLoading(false);
    }
  }

  async function addCategory(e) {
    e.preventDefault();
    if (!newName.trim()) return;
    setError('');

    try {
      const res = await authFetch('/api/admin/categories', {
        method: 'POST',
        body: JSON.stringify({ name: newName.trim() }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed');
      }

      setNewName('');
      fetchCategories();
    } catch (err) {
      setError(err.message);
    }
  }

  async function updateCategory(id) {
    if (!editName.trim()) return;
    setError('');

    try {
      const res = await authFetch(`/api/admin/categories/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ name: editName.trim() }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed');
      }

      setEditId(null);
      setEditName('');
      fetchCategories();
    } catch (err) {
      setError(err.message);
    }
  }

  async function deleteCategory(id) {
    if (!confirm('Delete this category?')) return;

    try {
      await authFetch(`/api/admin/categories/${id}`, { method: 'DELETE' });
      fetchCategories();
    } catch {
      setError('Failed to delete category');
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-zinc-900 mb-6">Categories</h1>

      {error && (
        <div className="mb-4 p-3 bg-red-50 text-red-700 border border-red-200 rounded-lg text-sm">
          {error}
        </div>
      )}

      {/* Add form */}
      <form onSubmit={addCategory} className="flex gap-2 mb-6 max-w-md">
        <input
          type="text"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="New category name"
          className="flex-1 px-3 py-2 border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-zinc-500 text-sm"
        />
        <button
          type="submit"
          className="px-4 py-2 bg-zinc-700 text-white rounded-lg hover:bg-zinc-600 text-sm"
        >
          Add
        </button>
      </form>

      {loading ? (
        <p className="text-zinc-500">Loading...</p>
      ) : (
        <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden max-w-md">
          {categories.length === 0 ? (
            <p className="p-4 text-zinc-500 text-sm">No categories yet</p>
          ) : (
            <ul className="divide-y divide-zinc-100">
              {categories.map((cat) => (
                <li key={cat.id} className="px-4 py-3 flex items-center justify-between">
                  {editId === cat.id ? (
                    <div className="flex gap-2 flex-1">
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="flex-1 px-2 py-1 border border-zinc-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-zinc-500"
                        autoFocus
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') updateCategory(cat.id);
                          if (e.key === 'Escape') { setEditId(null); setEditName(''); }
                        }}
                      />
                      <button
                        onClick={() => updateCategory(cat.id)}
                        className="text-xs px-2 py-1 bg-green-100 text-green-700 rounded hover:bg-green-200"
                      >
                        Save
                      </button>
                      <button
                        onClick={() => { setEditId(null); setEditName(''); }}
                        className="text-xs px-2 py-1 bg-zinc-100 text-zinc-700 rounded hover:bg-zinc-200"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <>
                      <span className="text-sm text-zinc-900">{cat.name}</span>
                      <div className="flex gap-2">
                        <button
                          onClick={() => { setEditId(cat.id); setEditName(cat.name); }}
                          className="text-xs px-2 py-1 bg-zinc-100 text-zinc-700 rounded hover:bg-zinc-200"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => deleteCategory(cat.id)}
                          className="text-xs px-2 py-1 bg-red-100 text-red-700 rounded hover:bg-red-200"
                        >
                          Delete
                        </button>
                      </div>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
