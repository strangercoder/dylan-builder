import { useCallback, useState } from 'react';
import { useProjectStore } from '../../hooks/useProjectStore';
import type { ImageAsset, Item } from '../../types';
import DragList from '../shared/DragList';
import ImageUploader from '../shared/ImageUploader';

interface ItemFormState {
  name: string;
  year: string;
  image?: ImageAsset;
  quote: string;
}

const EMPTY_FORM: ItemFormState = { name: '', year: '', image: undefined, quote: '' };

export default function ItemsStep() {
  const { items, filters, addItem, updateItem, removeItem, reorderItems } = useProjectStore();

  const [form, setForm] = useState<ItemFormState>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (!form.name.trim()) return;

      const yearNum = form.year ? parseInt(form.year, 10) : undefined;

      if (editingId) {
        updateItem(editingId, {
          name: form.name.trim(),
          year: yearNum,
          image: form.image,
          quote: form.quote.trim() || undefined,
        });
        setEditingId(null);
      } else {
        addItem({
          id: crypto.randomUUID(),
          name: form.name.trim(),
          year: yearNum,
          image: form.image,
          quote: form.quote.trim() || undefined,
          filterKeys: {},
        });
      }
      setForm(EMPTY_FORM);
    },
    [form, editingId, addItem, updateItem],
  );

  const handleEdit = useCallback((item: Item) => {
    setEditingId(item.id);
    setForm({
      name: item.name,
      year: item.year?.toString() ?? '',
      image: item.image,
      quote: item.quote ?? '',
    });
  }, []);

  const handleCancelEdit = useCallback(() => {
    setEditingId(null);
    setForm(EMPTY_FORM);
  }, []);

  const handleDelete = useCallback(
    (item: Item) => {
      if (editingId === item.id) {
        setEditingId(null);
        setForm(EMPTY_FORM);
      }
      removeItem(item.id);
    },
    [editingId, removeItem],
  );

  const toggleFilterOption = useCallback(
    (itemId: string, filterKey: string, optionKey: string) => {
      const item = items.find((i) => i.id === itemId);
      if (!item) return;
      const current = item.filterKeys[filterKey] ?? [];
      const updated = current.includes(optionKey)
        ? current.filter((k) => k !== optionKey)
        : [...current, optionKey];
      updateItem(itemId, {
        filterKeys: { ...item.filterKeys, [filterKey]: updated },
      });
    },
    [items, updateItem],
  );

  const renderItem = useCallback(
    (item: Item) => (
      <div className="flex items-center gap-3">
        {item.image && (
          <img
            src={item.image.data}
            alt={item.name}
            className="w-10 h-10 rounded object-cover flex-shrink-0"
          />
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-2">
            <span className="font-medium text-gray-900 text-sm truncate">{item.name}</span>
            {item.year && <span className="text-xs text-gray-500">({item.year})</span>}
          </div>
          {item.quote && (
            <p className="text-xs text-gray-400 truncate italic">{item.quote}</p>
          )}
          {/* Filter tags */}
          {filters.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-1.5">
              {filters.map((fg) =>
                fg.options.map((opt) => {
                  const selected = item.filterKeys[fg.key]?.includes(opt.key) ?? false;
                  return (
                    <button
                      key={`${fg.key}-${opt.key}`}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleFilterOption(item.id, fg.key, opt.key);
                      }}
                      className={`text-xs px-2 py-0.5 rounded-full border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-blue-100 border-blue-300 text-blue-700'
                          : 'bg-gray-50 border-gray-200 text-gray-400 hover:border-gray-300'
                      }`}
                    >
                      {opt.name}
                    </button>
                  );
                }),
              )}
            </div>
          )}
        </div>
      </div>
    ),
    [filters, toggleFilterOption],
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-1">Items</h2>
        <p className="text-sm text-gray-500">
          Add the items users will sort. You need at least 2 items.
        </p>
      </div>

      {/* Add / Edit form */}
      <form onSubmit={handleSubmit} className="bg-gray-50 rounded-lg border border-gray-200 p-4 space-y-4">
        <h3 className="text-sm font-medium text-gray-700">
          {editingId ? 'Edit Item' : 'Add Item'}
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="item-name" className="block text-xs font-medium text-gray-600 mb-1">
              Name <span className="text-red-500">*</span>
            </label>
            <input
              id="item-name"
              type="text"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="e.g. Abbey Road"
              className="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label htmlFor="item-year" className="block text-xs font-medium text-gray-600 mb-1">
              Year (optional)
            </label>
            <input
              id="item-year"
              type="number"
              value={form.year}
              onChange={(e) => setForm((f) => ({ ...f, year: e.target.value }))}
              placeholder="e.g. 1969"
              className="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div>
          <label htmlFor="item-quote" className="block text-xs font-medium text-gray-600 mb-1">
            Quote (optional)
          </label>
          <input
            id="item-quote"
            type="text"
            value={form.quote}
            onChange={(e) => setForm((f) => ({ ...f, quote: e.target.value }))}
            placeholder='e.g. "Come together, right now..."'
            className="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <ImageUploader
          value={form.image}
          onChange={(asset) => setForm((f) => ({ ...f, image: asset }))}
          label="Image (optional)"
        />

        <div className="flex gap-2">
          <button
            type="submit"
            disabled={!form.name.trim()}
            className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            {editingId ? 'Save Changes' : 'Add Item'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={handleCancelEdit}
              className="px-4 py-2 bg-white border border-gray-300 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      {/* Items count */}
      <div className="flex items-center justify-between">
        <span className="text-sm text-gray-600">
          {items.length} item{items.length !== 1 ? 's' : ''} added
          {items.length < 2 && (
            <span className="text-amber-600 ml-1">(need at least 2)</span>
          )}
        </span>
      </div>

      {/* Hint about filters */}
      {filters.length === 0 && items.length > 0 && (
        <p className="text-xs text-gray-400 italic">
          Add filters in the next step to tag items
        </p>
      )}

      {/* Drag list */}
      <DragList
        items={items}
        onReorder={reorderItems}
        onEdit={handleEdit}
        onDelete={handleDelete}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
      />
    </div>
  );
}
