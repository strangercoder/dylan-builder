import { useCallback, useState } from 'react';
import { useProjectStore } from '../../hooks/useProjectStore';
import ImageUploader from '../shared/ImageUploader';
import type { ImageAsset } from '../../types';

export default function BasicsStep() {
  const { title, description, logo, setBasics } = useProjectStore();
  const [titleTouched, setTitleTouched] = useState(false);

  const handleTitleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setBasics(e.target.value, description, logo);
    },
    [description, logo, setBasics],
  );

  const handleDescriptionChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      setBasics(title, e.target.value, logo);
    },
    [title, logo, setBasics],
  );

  const handleLogoChange = useCallback(
    (asset?: ImageAsset) => {
      setBasics(title, description, asset);
    },
    [title, description, setBasics],
  );

  const showTitleError = titleTouched && !title.trim();

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-1">Project Basics</h2>
        <p className="text-sm text-gray-500">
          Give your sorter a name and description. These will appear on the landing page.
        </p>
      </div>

      <div>
        <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-1">
          Title <span className="text-red-500">*</span>
        </label>
        <input
          id="title"
          type="text"
          value={title}
          onChange={handleTitleChange}
          onBlur={() => setTitleTouched(true)}
          placeholder="e.g. Greatest Albums of All Time"
          className={`w-full px-4 py-2.5 rounded-lg border text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 ${
            showTitleError
              ? 'border-red-400 bg-red-50'
              : 'border-gray-300 bg-white'
          }`}
        />
        {showTitleError && (
          <p className="mt-1 text-xs text-red-500">Title is required</p>
        )}
      </div>

      <div>
        <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
          Description
        </label>
        <textarea
          id="description"
          value={description}
          onChange={handleDescriptionChange}
          placeholder="A brief description of what users will be sorting..."
          rows={3}
          className="w-full px-4 py-2.5 rounded-lg border border-gray-300 bg-white text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 resize-y"
        />
      </div>

      <div>
        <ImageUploader value={logo} onChange={handleLogoChange} label="Logo (optional)" />
      </div>
    </div>
  );
}
