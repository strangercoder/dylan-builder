import { useCallback, useRef, useState } from 'react';
import { useProjectStore } from '../../hooks/useProjectStore';
import { generateAndDownloadZip, generatePreviewHtml } from '../../lib/generateZip';
import type { ProjectConfig } from '../../types';

function getProjectConfig(state: ReturnType<typeof useProjectStore.getState>): ProjectConfig {
  return {
    title: state.title,
    description: state.description,
    logo: state.logo,
    heroLeft: state.heroLeft,
    heroRight: state.heroRight,
    items: state.items,
    filters: state.filters,
    theme: state.theme,
    themePreset: state.themePreset,
    step: state.step,
  };
}

export default function ExportStep() {
  const store = useProjectStore();
  const { title, items, exportJSON, importJSON } = store;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [previewHtml, setPreviewHtml] = useState<string | null>(null);
  const [zipping, setZipping] = useState(false);

  const errors: string[] = [];
  if (!title.trim()) errors.push('Project title is required');
  if (items.length < 2) errors.push('At least 2 items are required');

  const handleRefreshPreview = useCallback(() => {
    const config = getProjectConfig(useProjectStore.getState());
    setPreviewHtml(generatePreviewHtml(config));
  }, []);

  const handleDownloadZip = useCallback(async () => {
    setZipping(true);
    try {
      const config = getProjectConfig(useProjectStore.getState());
      await generateAndDownloadZip(config);
    } catch (err) {
      alert(`Zip generation failed: ${err instanceof Error ? err.message : err}`);
    } finally {
      setZipping(false);
    }
  }, []);

  const handleDownloadJSON = useCallback(() => {
    const json = exportJSON();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title.trim() || 'sorter-project'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [exportJSON, title]);

  const handleLoadJSON = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          importJSON(reader.result as string);
        } catch {
          alert('Invalid project file. Please select a valid JSON file.');
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    },
    [importJSON],
  );

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-1">Export &amp; Preview</h2>
        <p className="text-sm text-gray-500">
          Preview your sorter, export the project, or download a deployable zip.
        </p>
      </div>

      {errors.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <h3 className="text-sm font-medium text-red-800 mb-2">
            Please fix before exporting:
          </h3>
          <ul className="list-disc list-inside text-sm text-red-700 space-y-1">
            {errors.map((err) => (
              <li key={err}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Live Preview */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-medium text-gray-700">Live Preview</h3>
          <button
            type="button"
            onClick={handleRefreshPreview}
            disabled={errors.length > 0}
            className="px-3 py-1.5 text-xs font-medium bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            Refresh Preview
          </button>
        </div>
        {previewHtml ? (
          <iframe
            srcDoc={previewHtml}
            className="w-full h-[500px] border border-gray-300 rounded-lg bg-white"
            sandbox="allow-scripts allow-same-origin"
            title="Sorter Preview"
          />
        ) : (
          <div className="bg-gray-100 border-2 border-dashed border-gray-300 rounded-lg h-64 flex items-center justify-center">
            <p className="text-gray-400 text-sm">Click "Refresh Preview" to see your sorter</p>
          </div>
        )}
      </div>

      {/* Export actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={handleDownloadZip}
          disabled={errors.length > 0 || zipping}
          className="flex items-center justify-center gap-2 px-4 py-3 bg-gray-900 text-white text-sm font-medium rounded-lg hover:bg-gray-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          {zipping ? 'Generating...' : 'Download Zip'}
        </button>

        <button
          type="button"
          onClick={handleDownloadJSON}
          className="flex items-center justify-center gap-2 px-4 py-3 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors cursor-pointer"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
          </svg>
          Save Project JSON
        </button>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="flex items-center justify-center gap-2 px-4 py-3 bg-white border border-gray-300 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50 transition-colors cursor-pointer sm:col-span-2"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
          </svg>
          Load Project JSON
        </button>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        onChange={handleLoadJSON}
        className="hidden"
      />
    </div>
  );
}
