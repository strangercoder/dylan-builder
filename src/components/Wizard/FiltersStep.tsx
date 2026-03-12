import { useCallback, useState } from 'react';
import { useProjectStore } from '../../hooks/useProjectStore';
import { slugify } from '../../lib/slugify';
import type { FilterGroup } from '../../types';

interface FilterGroupForm {
  name: string;
  tooltip: string;
}

const EMPTY_GROUP_FORM: FilterGroupForm = { name: '', tooltip: '' };

export default function FiltersStep() {
  const { filters, items, addFilter, updateFilter, removeFilter, updateItem } = useProjectStore();

  const [groupForm, setGroupForm] = useState<FilterGroupForm>(EMPTY_GROUP_FORM);
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null);
  const [newOptionNames, setNewOptionNames] = useState<Record<string, string>>({});

  const handleAddGroup = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (!groupForm.name.trim()) return;

      if (editingGroupId) {
        const key = slugify(groupForm.name);
        updateFilter(editingGroupId, {
          name: groupForm.name.trim(),
          key,
          tooltip: groupForm.tooltip.trim(),
        });
        setEditingGroupId(null);
      } else {
        addFilter({
          id: crypto.randomUUID(),
          name: groupForm.name.trim(),
          key: slugify(groupForm.name),
          tooltip: groupForm.tooltip.trim(),
          checked: true,
          options: [],
        });
      }
      setGroupForm(EMPTY_GROUP_FORM);
    },
    [groupForm, editingGroupId, addFilter, updateFilter],
  );

  const handleEditGroup = useCallback((group: FilterGroup) => {
    setEditingGroupId(group.id);
    setGroupForm({ name: group.name, tooltip: group.tooltip });
  }, []);

  const handleCancelEditGroup = useCallback(() => {
    setEditingGroupId(null);
    setGroupForm(EMPTY_GROUP_FORM);
  }, []);

  const handleAddOption = useCallback(
    (groupId: string) => {
      const name = newOptionNames[groupId]?.trim();
      if (!name) return;
      const group = filters.find((f) => f.id === groupId);
      if (!group) return;
      const key = slugify(name);
      // Prevent duplicate keys
      if (group.options.some((o) => o.key === key)) return;
      updateFilter(groupId, {
        options: [...group.options, { name, key }],
      });
      setNewOptionNames((prev) => ({ ...prev, [groupId]: '' }));
    },
    [newOptionNames, filters, updateFilter],
  );

  const handleRemoveOption = useCallback(
    (groupId: string, optionKey: string) => {
      const group = filters.find((f) => f.id === groupId);
      if (!group) return;
      updateFilter(groupId, {
        options: group.options.filter((o) => o.key !== optionKey),
      });
      // Clean up items' filterKeys
      items.forEach((item) => {
        const current = item.filterKeys[group.key];
        if (current?.includes(optionKey)) {
          updateItem(item.id, {
            filterKeys: {
              ...item.filterKeys,
              [group.key]: current.filter((k) => k !== optionKey),
            },
          });
        }
      });
    },
    [filters, items, updateFilter, updateItem],
  );

  const toggleCell = useCallback(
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

  // Collect all filter options for matrix view
  const allOptions = filters.flatMap((fg) =>
    fg.options.map((opt) => ({ groupKey: fg.key, groupName: fg.name, ...opt })),
  );

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-1">Filters</h2>
        <p className="text-sm text-gray-500">
          Create filter groups with options. Users can filter items by these tags during sorting.
        </p>
      </div>

      {/* Add / Edit filter group form */}
      <form onSubmit={handleAddGroup} className="bg-gray-50 rounded-lg border border-gray-200 p-4 space-y-3">
        <h3 className="text-sm font-medium text-gray-700">
          {editingGroupId ? 'Edit Filter Group' : 'Add Filter Group'}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="fg-name" className="block text-xs font-medium text-gray-600 mb-1">
              Group Name <span className="text-red-500">*</span>
            </label>
            <input
              id="fg-name"
              type="text"
              value={groupForm.name}
              onChange={(e) => setGroupForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="e.g. Genre"
              className="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {groupForm.name.trim() && (
              <p className="mt-0.5 text-xs text-gray-400">
                Key: <code className="bg-gray-100 px-1 rounded">{slugify(groupForm.name)}</code>
              </p>
            )}
          </div>
          <div>
            <label htmlFor="fg-tooltip" className="block text-xs font-medium text-gray-600 mb-1">
              Tooltip
            </label>
            <input
              id="fg-tooltip"
              type="text"
              value={groupForm.tooltip}
              onChange={(e) => setGroupForm((f) => ({ ...f, tooltip: e.target.value }))}
              placeholder="Shown on hover"
              className="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
        <div className="flex gap-2">
          <button
            type="submit"
            disabled={!groupForm.name.trim()}
            className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            {editingGroupId ? 'Save Group' : 'Add Group'}
          </button>
          {editingGroupId && (
            <button
              type="button"
              onClick={handleCancelEditGroup}
              className="px-4 py-2 bg-white border border-gray-300 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      {/* Filter groups list */}
      {filters.length > 0 && (
        <div className="space-y-4">
          {filters.map((group) => (
            <div key={group.id} className="bg-white rounded-lg border border-gray-200 p-4">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h4 className="text-sm font-semibold text-gray-900">{group.name}</h4>
                  <p className="text-xs text-gray-400">
                    Key: <code className="bg-gray-50 px-1 rounded">{group.key}</code>
                    {group.tooltip && <span className="ml-2">-- {group.tooltip}</span>}
                  </p>
                </div>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => handleEditGroup(group)}
                    className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors cursor-pointer"
                    title="Edit group"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    onClick={() => removeFilter(group.id)}
                    className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors cursor-pointer"
                    title="Delete group"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              </div>

              {/* Options list */}
              <div className="flex flex-wrap gap-2 mb-3">
                {group.options.map((opt) => (
                  <span
                    key={opt.key}
                    className="inline-flex items-center gap-1 text-xs bg-gray-100 text-gray-700 px-2.5 py-1 rounded-full"
                  >
                    {opt.name}
                    <button
                      type="button"
                      onClick={() => handleRemoveOption(group.id, opt.key)}
                      className="text-gray-400 hover:text-red-500 cursor-pointer"
                    >
                      &times;
                    </button>
                  </span>
                ))}
                {group.options.length === 0 && (
                  <span className="text-xs text-gray-400 italic">No options yet</span>
                )}
              </div>

              {/* Add option */}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newOptionNames[group.id] ?? ''}
                  onChange={(e) =>
                    setNewOptionNames((prev) => ({ ...prev, [group.id]: e.target.value }))
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddOption(group.id);
                    }
                  }}
                  placeholder="Option name..."
                  className="flex-1 px-3 py-1.5 rounded-lg border border-gray-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  type="button"
                  onClick={() => handleAddOption(group.id)}
                  disabled={!newOptionNames[group.id]?.trim()}
                  className="px-3 py-1.5 bg-gray-100 text-gray-700 text-sm rounded-lg hover:bg-gray-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  + Add
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Matrix view */}
      {items.length > 0 && allOptions.length > 0 && (
        <div>
          <h3 className="text-sm font-medium text-gray-700 mb-3">Filter Matrix</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr>
                  <th className="text-left px-3 py-2 border-b border-gray-200 text-gray-600 font-medium">
                    Item
                  </th>
                  {allOptions.map((opt) => (
                    <th
                      key={`${opt.groupKey}-${opt.key}`}
                      className="px-3 py-2 border-b border-gray-200 text-gray-600 font-medium text-center"
                      title={`${opt.groupName}: ${opt.name}`}
                    >
                      <div className="text-xs truncate max-w-20">{opt.name}</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50">
                    <td className="px-3 py-2 border-b border-gray-100 text-gray-900 font-medium truncate max-w-40">
                      {item.name}
                    </td>
                    {allOptions.map((opt) => {
                      const checked =
                        item.filterKeys[opt.groupKey]?.includes(opt.key) ?? false;
                      return (
                        <td
                          key={`${opt.groupKey}-${opt.key}`}
                          className="px-3 py-2 border-b border-gray-100 text-center"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleCell(item.id, opt.groupKey, opt.key)}
                            className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                          />
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {items.length === 0 && filters.length > 0 && (
        <p className="text-sm text-gray-400 italic text-center py-4">
          Add items in the previous step to see the filter matrix.
        </p>
      )}
    </div>
  );
}
