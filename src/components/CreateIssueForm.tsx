import React, { useState, useEffect } from 'react';
import { CIVIC_CATEGORIES } from '../server/ai';
import { Camera, MapPin, Upload, AlertTriangle, Sparkles, Check } from 'lucide-react';

interface CreateIssueFormProps {
  initialCoords: { lat: number; lng: number; address: string } | null;
  onSubmit: (formData: {
    title: string;
    description: string;
    latitude: number;
    longitude: number;
    address: string;
    imageBase64?: string;
  }) => Promise<void>;
}

const PRESET_LOCATIONS = [
  { name: 'Maple Avenue Crossing', lat: 37.7749, lng: -122.4194, address: '150 Maple Ave, San Francisco, CA' },
  { name: 'Union Square East', lat: 37.7885, lng: -122.4018, address: 'Union Square East, San Francisco, CA' },
  { name: 'Noe Valley Park', lat: 37.7500, lng: -122.4400, address: 'Noe Valley Park, San Francisco, CA' }
];

export default function CreateIssueForm({ initialCoords, onSubmit }: CreateIssueFormProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [latitude, setLatitude] = useState<number>(37.7749);
  const [longitude, setLongitude] = useState<number>(-122.4194);
  const [address, setAddress] = useState('150 Maple Ave, San Francisco, CA');
  const [imageBase64, setImageBase64] = useState<string>('');
  
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  
  // Custom thoughts to display while Gemini is running
  const [thinkingStep, setThinkingStep] = useState(0);
  const thinkingMessages = [
    "Analyzing report description...",
    "Sending visual content to Gemini 3.5 Flash...",
    "Classifying into civic municipal categories...",
    "Detecting duplicate report probability...",
    "Estimating severity and immediate hazard level...",
    "Calculating priority risk indexes & nearby school/hospital impact...",
    "Selecting responsible agency department..."
  ];

  useEffect(() => {
    if (initialCoords) {
      setLatitude(initialCoords.lat);
      setLongitude(initialCoords.lng);
      setAddress(initialCoords.address);
    }
  }, [initialCoords]);

  // Handle thinking messages ticker
  useEffect(() => {
    let interval: any;
    if (loading) {
      interval = setInterval(() => {
        setThinkingStep((prev) => (prev + 1) % thinkingMessages.length);
      }, 1800);
    } else {
      setThinkingStep(0);
    }
    return () => clearInterval(interval);
  }, [loading]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImageBase64(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handlePresetSelect = (p: typeof PRESET_LOCATIONS[0]) => {
    setLatitude(p.lat);
    setLongitude(p.lng);
    setAddress(p.address);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !description || !address) {
      setError('Please fill out all required fields.');
      return;
    }
    setError('');
    setLoading(true);

    try {
      await onSubmit({
        title,
        description,
        latitude,
        longitude,
        address,
        imageBase64: imageBase64 || undefined
      });
      setSuccess(true);
      setTitle('');
      setDescription('');
      setImageBase64('');
      setTimeout(() => setSuccess(false), 5000);
    } catch (err: any) {
      setError(err.message || 'An error occurred during report submission.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-slate-800/30 backdrop-blur-md border border-white/10 rounded-2xl p-5 shadow-xl h-full flex flex-col justify-between">
      <form onSubmit={handleFormSubmit} className="space-y-4 flex-1">
        <div className="flex items-center gap-2 mb-1 border-b border-white/5 pb-2">
          <Sparkles className="w-5 h-5 text-cyan-400" />
          <div>
            <h3 className="font-semibold text-white text-sm">AI-Powered Rapid Reporting</h3>
            <p className="text-xs text-slate-400">Classified, verified, and prioritized by Gemini AI</p>
          </div>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl p-3 text-xs flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 rounded-xl p-3 text-xs flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0" />
            <span>Report submitted! Gemini completed automatic classification & priority engine logs.</span>
          </div>
        )}

        {/* Title */}
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1">Issue Title *</label>
          <input
            type="text"
            required
            disabled={loading}
            placeholder="e.g. Giant dangerous pothole"
            className="w-full bg-slate-950/40 border border-white/10 rounded-lg px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-colors"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        {/* Description */}
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1">Detailed Description *</label>
          <textarea
            required
            disabled={loading}
            rows={3}
            placeholder="Describe the issue, hazard details, nearby buildings, etc. Our AI will analyze impact on hospitals, schools, and safety metrics."
            className="w-full bg-slate-950/40 border border-white/10 rounded-lg px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-colors resize-none"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        {/* Coords & Address Picker */}
        <div className="space-y-2 bg-slate-950/40 border border-white/5 p-3 rounded-xl">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-300">
            <div className="flex items-center gap-1.5 text-cyan-400">
              <MapPin className="w-3.5 h-3.5" />
              <span>Location Coordinates *</span>
            </div>
            <span className="text-[10px] text-slate-500 font-normal">Click map to auto-fill</span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-[10px]">
            <div>
              <span className="text-slate-400 block mb-0.5">Latitude</span>
              <input
                type="number"
                step="any"
                required
                disabled={loading}
                className="w-full bg-slate-950/60 border border-white/10 rounded px-2 py-1 text-slate-300 focus:outline-none focus:border-cyan-500"
                value={latitude}
                onChange={(e) => setLatitude(parseFloat(e.target.value) || 37.7749)}
              />
            </div>
            <div>
              <span className="text-slate-400 block mb-0.5">Longitude</span>
              <input
                type="number"
                step="any"
                required
                disabled={loading}
                className="w-full bg-slate-950/60 border border-white/10 rounded px-2 py-1 text-slate-300 focus:outline-none focus:border-cyan-500"
                value={longitude}
                onChange={(e) => setLongitude(parseFloat(e.target.value) || -122.4194)}
              />
            </div>
          </div>

          <div>
            <span className="text-slate-400 block mb-0.5">Address</span>
            <input
              type="text"
              required
              disabled={loading}
              className="w-full bg-slate-950/60 border border-white/10 rounded px-2 py-1 text-[11px] text-slate-300 focus:outline-none focus:border-cyan-500"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
          </div>

          {/* Quick Preset Coordinates */}
          <div className="pt-2 border-t border-white/5">
            <span className="text-[9px] text-slate-500 block mb-1">Quick Presets:</span>
            <div className="flex flex-wrap gap-1">
              {PRESET_LOCATIONS.map(p => (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => handlePresetSelect(p)}
                  className="bg-white/5 hover:bg-white/10 text-slate-300 text-[9px] px-2 py-0.5 rounded border border-white/5 transition-colors"
                >
                  {p.name}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Media Upload */}
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1">Visual Evidence (Image)</label>
          <div className="flex gap-3 items-center">
            {imageBase64 ? (
              <div className="relative w-16 h-16 rounded-xl border border-white/10 overflow-hidden bg-slate-950/60 flex-shrink-0">
                <img src={imageBase64} className="w-full h-full object-cover" alt="visual proof" />
                <button
                  type="button"
                  onClick={() => setImageBase64('')}
                  className="absolute top-0.5 right-0.5 bg-slate-950/80 hover:bg-slate-900 w-4 h-4 rounded-full flex items-center justify-center text-[8px] text-slate-400 hover:text-white border border-slate-800"
                >
                  ×
                </button>
              </div>
            ) : (
              <label className="w-16 h-16 rounded-xl border border-dashed border-white/20 hover:border-cyan-500/50 bg-slate-950/40 flex flex-col items-center justify-center cursor-pointer transition-colors flex-shrink-0">
                <Camera className="w-5 h-5 text-slate-500" />
                <span className="text-[8px] text-slate-500 mt-1 font-medium">Add Photo</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                  disabled={loading}
                />
              </label>
            )}

            <div className="text-[11px] text-slate-400">
              {imageBase64 ? (
                <span className="text-cyan-400 flex items-center gap-1 font-medium">
                  <Check className="w-3.5 h-3.5" /> Evidence uploaded and ready
                </span>
              ) : (
                "Upload a live photo. Gemini will perform direct image diagnostics to detect damage levels, severity, and recommend prioritizations."
              )}
            </div>
          </div>
        </div>

        {/* Loading thoughts overlay */}
        {loading && (
          <div className="bg-slate-950/60 border border-white/10 rounded-xl p-4 flex flex-col items-center justify-center space-y-3 shadow-inner my-2">
            <div className="w-8 h-8 rounded-full border-2 border-slate-800 border-t-cyan-400 animate-spin" />
            <div className="text-center">
              <span className="text-[10px] text-cyan-400 font-bold uppercase tracking-wider font-mono">Gemini AI Active</span>
              <p className="text-xs text-slate-200 mt-1 h-4 animate-pulse">{thinkingMessages[thinkingStep]}</p>
            </div>
          </div>
        )}

        {/* Submit */}
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold py-2.5 rounded-xl text-xs transition-all shadow-lg hover:shadow-cyan-500/20 flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
        >
          <Sparkles className="w-4 h-4" />
          <span>{loading ? "Analyzing & Dispatching..." : "Analyze & Submit Report"}</span>
        </button>
      </form>
    </div>
  );
}
