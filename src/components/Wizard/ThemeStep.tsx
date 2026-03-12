import { useProjectStore } from '../../hooks/useProjectStore';
import { THEME_PRESETS } from '../../types';
import type { ImageAsset, ThemeColors } from '../../types';
import ColorPicker from '../shared/ColorPicker';
import ImageUploader from '../shared/ImageUploader';

export default function ThemeStep() {
  const { theme, themePreset, heroLeft, heroRight, setTheme, setHeroImages } = useProjectStore();

  const handlePreset = (name: string) => {
    setTheme(THEME_PRESETS[name], name);
  };

  const handleColorChange = (key: keyof ThemeColors, hex: string) => {
    setTheme({ ...theme, [key]: hex }, 'Custom');
  };

  const handleHeroLeft = (asset?: ImageAsset) => {
    setHeroImages(asset, heroRight);
  };

  const handleHeroRight = (asset?: ImageAsset) => {
    setHeroImages(heroLeft, asset);
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-1">Theme &amp; Appearance</h2>
        <p className="text-sm text-gray-500">
          Choose a preset or customize colors. Upload hero images for the landing page.
        </p>
      </div>

      {/* Preset buttons */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-3">Theme Presets</label>
        <div className="flex flex-wrap gap-3">
          {Object.entries(THEME_PRESETS).map(([name, colors]) => (
            <button
              key={name}
              type="button"
              onClick={() => handlePreset(name)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border-2 transition-all cursor-pointer ${
                themePreset === name
                  ? 'border-blue-500 bg-blue-50 shadow-sm'
                  : 'border-gray-200 bg-white hover:border-gray-300'
              }`}
            >
              {/* Color swatch dots */}
              <div className="flex gap-1">
                <span
                  className="w-4 h-4 rounded-full border border-gray-200"
                  style={{ backgroundColor: colors.background }}
                />
                <span
                  className="w-4 h-4 rounded-full border border-gray-200"
                  style={{ backgroundColor: colors.accent }}
                />
                <span
                  className="w-4 h-4 rounded-full border border-gray-200"
                  style={{ backgroundColor: colors.text }}
                />
              </div>
              <span className="text-sm font-medium text-gray-700">{name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Color pickers */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-3">
          Custom Colors
          {themePreset === 'Custom' && (
            <span className="ml-2 text-xs text-blue-600 font-normal">(custom)</span>
          )}
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <ColorPicker
            label="Background"
            value={theme.background}
            onChange={(hex) => handleColorChange('background', hex)}
          />
          <ColorPicker
            label="Text"
            value={theme.text}
            onChange={(hex) => handleColorChange('text', hex)}
          />
          <ColorPicker
            label="Accent"
            value={theme.accent}
            onChange={(hex) => handleColorChange('accent', hex)}
          />
          <ColorPicker
            label="Card Border"
            value={theme.cardBorder}
            onChange={(hex) => handleColorChange('cardBorder', hex)}
          />
        </div>
      </div>

      {/* Theme preview */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-3">Preview</label>
        <div
          className="rounded-lg border p-6 transition-colors"
          style={{
            backgroundColor: theme.background,
            borderColor: theme.cardBorder,
          }}
        >
          <h3 className="text-lg font-bold mb-1" style={{ color: theme.text }}>
            Sample Heading
          </h3>
          <p className="text-sm mb-3" style={{ color: theme.text, opacity: 0.7 }}>
            This is how your sorter theme will look.
          </p>
          <div
            className="inline-block px-4 py-1.5 rounded-md text-sm font-medium text-white"
            style={{ backgroundColor: theme.accent }}
          >
            Accent Button
          </div>
          <div
            className="mt-3 rounded border p-3"
            style={{ borderColor: theme.cardBorder }}
          >
            <span className="text-sm" style={{ color: theme.text }}>
              Card with border
            </span>
          </div>
        </div>
      </div>

      {/* Hero images */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-3">
          Hero Images (optional)
        </label>
        <p className="text-xs text-gray-500 mb-3">
          These appear on either side of the title on the landing page.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <ImageUploader value={heroLeft} onChange={handleHeroLeft} label="Left Hero" />
          <ImageUploader value={heroRight} onChange={handleHeroRight} label="Right Hero" />
        </div>
      </div>
    </div>
  );
}
