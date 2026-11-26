import { ArrowLeft, Camera, User, Ruler, CheckCircle2, Shield } from 'lucide-react';
import { Product } from '@/app/types';
import { useState } from 'react';
import { api } from '@/app/api/client';

interface AIFitToolProps {
  product: Product;
  onBack: () => void;
}

export function AIFitTool({ product, onBack }: AIFitToolProps) {
  const [step, setStep] = useState<'input' | 'result'>('input');
  const [height, setHeight] = useState('170');
  const [weight, setWeight] = useState('70');

  const [result, setResult] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // The server compares your height/weight with the garment's QC-hub measurements (see backend/src/services/fit.ts)
  const handleAnalyze = async () => {
    setBusy(true); setError(null);
    try {
      setResult(await api('POST', '/api/fit', { productId: product.id, heightCm: Number(height), weightKg: Number(weight) }));
      setStep('result');
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not estimate fit'); }
    finally { setBusy(false); }
  };

  if (step === 'result') {
    return (
      <div className="min-h-screen bg-gradient-to-b from-blue-50 to-indigo-50">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-white/80 backdrop-blur-sm border-b px-4 py-3 flex items-center gap-4">
          <button onClick={onBack} className="p-2 hover:bg-gray-100 rounded-full">
            <ArrowLeft size={20} />
          </button>
          <h2 className="font-medium">Fit Analysis Results</h2>
        </div>

        <div className="px-4 py-6">
          {/* Match Score */}
          <div className="bg-white rounded-2xl p-6 mb-6 shadow-lg">
            <div className="text-center mb-6">
              <div className="relative inline-block">
                <svg className="w-40 h-40 transform -rotate-90">
                  <circle
                    cx="80"
                    cy="80"
                    r="70"
                    stroke="#E5E7EB"
                    strokeWidth="12"
                    fill="none"
                  />
                  <circle
                    cx="80"
                    cy="80"
                    r="70"
                    stroke="#2D5F3F"
                    strokeWidth="12"
                    fill="none"
                    strokeDasharray={`${2 * Math.PI * 70}`}
                    strokeDashoffset={`${2 * Math.PI * 70 * (1 - result.matchScore / 100)}`}
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <div className="text-4xl font-bold text-[#2D5F3F]">{result.matchScore}%</div>
                  <div className="text-sm text-gray-600">Match Score</div>
                </div>
              </div>
            </div>
            
            <div className="flex items-center justify-center gap-2 mb-4">
              <CheckCircle2 className="text-green-600" size={24} />
              <span className={`text-lg font-semibold ${result.matchScore >= 75 ? 'text-green-600' : result.matchScore >= 55 ? 'text-amber-600' : 'text-red-600'}`}>{result.verdict}</span>
            </div>
            
            <p className="text-center text-gray-600 text-sm">
              Estimated from your height and weight compared with this {product.name}'s measurements.
            </p>
          </div>

          {/* Measurement Comparison */}
          <div className="bg-white rounded-xl p-5 mb-6 shadow-sm">
            <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Ruler size={20} className="text-[#2D5F3F]" />
              Measurement Comparison
            </h3>
            
            <div className="space-y-4">
              {result.comparison.map((row: any) => (
                <div key={row.measurement}>
                  <div className="flex items-center justify-between text-sm mb-2">
                    <span className="text-gray-600 capitalize">{row.measurement}</span>
                    <span className="font-medium">{row.garmentCm} cm <span className="text-xs text-gray-500">(you ≈ {row.estimatedBodyCm} cm)</span></span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                      <div className="h-full bg-[#2D5F3F] rounded-full" style={{ width: `${row.score}%` }} />
                    </div>
                    <span className={`text-xs font-medium ${row.score >= 75 ? 'text-green-600' : 'text-amber-600'}`}>{row.score}% match</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Verified Badge */}
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-5 border border-blue-200">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-blue-500 rounded-full">
                <Shield className="text-white" size={20} />
              </div>
              <div>
                <h4 className="font-semibold text-gray-900 mb-1">Verified by GDM Hub</h4>
                <p className="text-sm text-gray-600">
                  The garment measurements were taken at our Quality Control Hub.
                </p>
              </div>
            </div>
          </div>

          {/* AI Tech Info */}
          <div className="mt-6 p-4 bg-gray-50 rounded-lg">
            <p className="text-xs text-gray-500 text-center">
              This is an estimate from height and weight, not a body scan. Garment measurements captured at GDM QC Hub.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-indigo-50">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-white/80 backdrop-blur-sm border-b px-4 py-3 flex items-center gap-4">
        <button onClick={onBack} className="p-2 hover:bg-gray-100 rounded-full">
          <ArrowLeft size={20} />
        </button>
        <h2 className="font-medium">Find My Perfect Fit</h2>
      </div>

      <div className="px-4 py-6">
        {/* Header Info */}
        <div className="bg-white rounded-xl p-5 mb-6 shadow-sm">
          <div className="flex items-start gap-4">
            <img 
              src={product.image} 
              alt={product.name}
              className="w-20 h-20 object-cover rounded-lg"
            />
            <div className="flex-1">
              <h3 className="font-semibold text-gray-900 mb-1">{product.name}</h3>
              <p className="text-sm text-gray-600 mb-2">{product.category}</p>
              <div className="text-lg font-semibold text-[#2D5F3F]">
                Ksh {product.price.toLocaleString()}
              </div>
            </div>
          </div>
        </div>

        {/* Input Method Selection */}
        <div className="mb-6">
          <h3 className="font-semibold text-gray-900 mb-4">Choose Input Method</h3>
          
          <button className="w-full mb-3 p-4 bg-white rounded-xl border-2 border-blue-500 hover:border-blue-600 transition-colors">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-blue-500 rounded-full">
                <User className="text-white" size={24} />
              </div>
              <div className="text-left flex-1">
                <div className="font-semibold text-gray-900">Enter Measurements</div>
                <div className="text-sm text-gray-600">Height & weight (Recommended)</div>
              </div>
              <div className="w-5 h-5 rounded-full border-2 border-blue-500 flex items-center justify-center">
                <div className="w-3 h-3 rounded-full bg-blue-500" />
              </div>
            </div>
          </button>

          <button disabled aria-disabled="true" className="w-full p-4 bg-white rounded-xl border-2 border-gray-200 opacity-60 cursor-not-allowed">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-gray-200 rounded-full">
                <Camera className="text-gray-600" size={24} />
              </div>
              <div className="text-left flex-1">
                <div className="font-semibold text-gray-900">Upload Photo</div>
                <div className="text-sm text-gray-600">Photo analysis is not available yet</div>
              </div>
              <div className="w-5 h-5 rounded-full border-2 border-gray-300" />
            </div>
          </button>
        </div>

        {/* Measurement Input */}
        <div className="bg-white rounded-xl p-5 mb-6 shadow-sm">
          <h3 className="font-semibold text-gray-900 mb-4">Your Measurements</h3>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Height (cm)
              </label>
              <input
                type="number"
                value={height}
                onChange={(e) => setHeight(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="e.g., 170"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Weight (kg)
              </label>
              <input
                type="number"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="e.g., 70"
              />
            </div>
          </div>
        </div>

        {/* Garment Measurements */}
        <div className="bg-white rounded-xl p-5 mb-6 shadow-sm">
          <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Ruler size={20} className="text-[#2D5F3F]" />
            Garment Measurements
          </h3>
          
          <div className="space-y-3">
            {product.measurements.chest && (
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Chest</span>
                <span className="text-sm font-medium">{product.measurements.chest} cm</span>
              </div>
            )}
            {product.measurements.length && (
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Length</span>
                <span className="text-sm font-medium">{product.measurements.length} cm</span>
              </div>
            )}
            {product.measurements.shoulders && (
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Shoulders</span>
                <span className="text-sm font-medium">{product.measurements.shoulders} cm</span>
              </div>
            )}
          </div>
          
          <div className="mt-4 p-3 bg-green-50 rounded-lg">
            <p className="text-xs text-green-700 flex items-start gap-2">
              <Shield size={14} className="flex-shrink-0 mt-0.5" />
              <span>Measured at GDM Quality Control Hub</span>
            </p>
          </div>
        </div>

        {/* Analyze Button */}
        <button 
          onClick={handleAnalyze}
          disabled={busy || !height || !weight}
          className="w-full bg-[#2D5F3F] text-white py-4 rounded-lg font-semibold hover:bg-[#234a32] transition-colors"
        >
          {busy ? 'Estimating…' : 'Analyze Fit Match'}
        </button>
        {error && <p className="text-sm text-center text-red-600 mt-3">{error}</p>}

        <p className="text-xs text-center text-gray-500 mt-3">
          Compared with the garment's actual QC-hub measurements
        </p>
      </div>
    </div>
  );
}
