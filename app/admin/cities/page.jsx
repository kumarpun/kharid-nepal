'use client';

import { useState, useEffect } from 'react';
import { authFetch } from '@/lib/auth-client';

export default function AdminCitiesPage() {
  const [cities, setCities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState('');
  const [newCharge, setNewCharge] = useState('');
  const [editId, setEditId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editCharge, setEditCharge] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    fetchCities();
  }, []);

  async function fetchCities() {
    try {
      const res = await authFetch('/api/admin/cities');
      if (!res.ok) throw new Error('Failed');
      const data = await res.json();
      setCities(data);
    } catch {
      setError('Failed to load cities');
    } finally {
      setLoading(false);
    }
  }

  async function addCity(e) {
    e.preventDefault();
    if (!newName.trim()) return;
    setError('');

    try {
      const res = await authFetch('/api/admin/cities', {
        method: 'POST',
        body: JSON.stringify({ name: newName.trim(), deliveryCharge: parseFloat(newCharge) || 0 }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed');
      }

      setNewName('');
      setNewCharge('');
      fetchCities();
    } catch (err) {
      setError(err.message);
    }
  }

  async function updateCity(id) {
    if (!editName.trim()) return;
    setError('');

    try {
      const res = await authFetch(`/api/admin/cities/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ name: editName.trim(), deliveryCharge: parseFloat(editCharge) || 0 }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed');
      }

      setEditId(null);
      fetchCities();
    } catch (err) {
      setError(err.message);
    }
  }

  async function deleteCity(id) {
    if (!confirm('Delete this city?')) return;

    try {
      await authFetch(`/api/admin/cities/${id}`, { method: 'DELETE' });
      fetchCities();
    } catch {
      setError('Failed to delete city');
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-zinc-900 mb-6">Cities & Delivery Charges</h1>

      {error && (
        <div className="mb-4 p-3 bg-red-50 text-red-700 border border-red-200 rounded-lg text-sm">{error}</div>
      )}

      {/* Add form */}
      <form onSubmit={addCity} className="flex flex-wrap gap-2 mb-6 max-w-lg">
        <input
          type="text"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="City name"
          className="flex-1 min-w-[150px] px-3 py-2 border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-zinc-500 text-sm"
        />
        <input
          type="number"
          step="0.01"
          value={newCharge}
          onChange={(e) => setNewCharge(e.target.value)}
          placeholder="Delivery charge"
          className="w-36 px-3 py-2 border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-zinc-500 text-sm"
        />
        <button
          type="submit"
          className="px-4 py-2 bg-zinc-700 text-white rounded-lg hover:bg-zinc-600 text-sm"
        >
          Add City
        </button>
      </form>

      {loading ? (
        <p className="text-zinc-500">Loading...</p>
      ) : (
        <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden max-w-lg">
          {cities.length === 0 ? (
            <p className="p-4 text-zinc-500 text-sm">No cities yet</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-zinc-50 border-b border-zinc-200">
                <tr>
                  <th className="text-left px-4 py-3 font-medium text-zinc-600">City</th>
                  <th className="text-left px-4 py-3 font-medium text-zinc-600">Delivery Charge</th>
                  <th className="text-right px-4 py-3 font-medium text-zinc-600">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {cities.map((city) => (
                  <tr key={city.id}>
                    {editId === city.id ? (
                      <>
                        <td className="px-4 py-2">
                          <input
                            type="text"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="w-full px-2 py-1 border border-zinc-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-zinc-500"
                            autoFocus
                          />
                        </td>
                        <td className="px-4 py-2">
                          <input
                            type="number"
                            step="0.01"
                            value={editCharge}
                            onChange={(e) => setEditCharge(e.target.value)}
                            className="w-full px-2 py-1 border border-zinc-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-zinc-500"
                          />
                        </td>
                        <td className="px-4 py-2 text-right space-x-1">
                          <button
                            onClick={() => updateCity(city.id)}
                            className="text-xs px-2 py-1 bg-green-100 text-green-700 rounded hover:bg-green-200"
                          >
                            Save
                          </button>
                          <button
                            onClick={() => setEditId(null)}
                            className="text-xs px-2 py-1 bg-zinc-100 text-zinc-700 rounded hover:bg-zinc-200"
                          >
                            Cancel
                          </button>
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="px-4 py-3 text-zinc-900">{city.name}</td>
                        <td className="px-4 py-3 text-zinc-600">Rs. {city.deliveryCharge}</td>
                        <td className="px-4 py-3 text-right space-x-1">
                          <button
                            onClick={() => {
                              setEditId(city.id);
                              setEditName(city.name);
                              setEditCharge(String(city.deliveryCharge));
                            }}
                            className="text-xs px-2 py-1 bg-zinc-100 text-zinc-700 rounded hover:bg-zinc-200"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => deleteCity(city.id)}
                            className="text-xs px-2 py-1 bg-red-100 text-red-700 rounded hover:bg-red-200"
                          >
                            Delete
                          </button>
                        </td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}
