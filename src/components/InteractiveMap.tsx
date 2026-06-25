import React, { useState, useMemo } from 'react';
import { Issue, Prediction } from '../types';
import { MapPin, Search, ZoomIn, ZoomOut, Compass, Layers, AlertCircle, RefreshCw } from 'lucide-react';

interface InteractiveMapProps {
  issues: Issue[];
  predictions: Prediction[];
  activeTab: 'issues' | 'predictions';
  onSelectIssue?: (issueId: string) => void;
  onPlacePin?: (lat: number, lng: number, address: string) => void;
}

// Map bounds for projection
const LAT_MIN = 37.70;
const LAT_MAX = 37.82;
const LNG_MIN = -122.52;
const LNG_MAX = -122.38;

// Map projection functions
function getX(lng: number, width: number): number {
  return ((lng - LNG_MIN) / (LNG_MAX - LNG_MIN)) * width;
}

function getY(lat: number, height: number): number {
  return height - ((lat - LAT_MIN) / (LAT_MAX - LAT_MIN)) * height;
}

function getLatLng(x: number, y: number, width: number, height: number) {
  const lng = LNG_MIN + (x / width) * (LNG_MAX - LNG_MIN);
  const lat = LAT_MIN + ((height - y) / height) * (LAT_MAX - LAT_MIN);
  return {
    lat: parseFloat(lat.toFixed(6)),
    lng: parseFloat(lng.toFixed(6))
  };
}

// SF Neighborhood Polygons representation for municipal graphics
const NEIGHBORHOODS = [
  {
    name: 'Richmond District',
    labelX: 180, labelY: 260,
    path: 'M 30,200 L 260,200 L 260,310 L 30,310 Z',
    color: 'rgba(59, 130, 246, 0.04)'
  },
  {
    name: 'Sunset District',
    labelX: 180, labelY: 440,
    path: 'M 30,320 L 260,320 L 260,560 L 30,560 Z',
    color: 'rgba(16, 185, 129, 0.04)'
  },
  {
    name: 'The Presidio',
    labelX: 180, labelY: 120,
    path: 'M 50,50 L 250,50 L 250,190 L 80,190 Z',
    color: 'rgba(34, 197, 94, 0.07)'
  },
  {
    name: 'Marina & Pacific Heights',
    labelX: 400, labelY: 130,
    path: 'M 260,50 L 520,50 L 520,180 L 260,180 Z',
    color: 'rgba(139, 92, 246, 0.04)'
  },
  {
    name: 'Financial District / SOMA',
    labelX: 620, labelY: 200,
    path: 'M 530,50 L 770,80 L 770,320 L 530,320 Z',
    color: 'rgba(234, 179, 8, 0.04)'
  },
  {
    name: 'Mission District',
    labelX: 520, labelY: 370,
    path: 'M 400,310 L 600,310 L 600,480 L 400,480 Z',
    color: 'rgba(239, 68, 68, 0.04)'
  },
  {
    name: 'Castro & Noe Valley',
    labelX: 380, labelY: 370,
    path: 'M 270,310 L 390,310 L 390,480 L 270,480 Z',
    color: 'rgba(6, 182, 212, 0.04)'
  },
  {
    name: 'Bayview / Hunter Point',
    labelX: 640, labelY: 510,
    path: 'M 610,330 L 770,330 L 770,580 L 610,580 Z',
    color: 'rgba(249, 115, 22, 0.04)'
  }
];

export default function InteractiveMap({
  issues,
  predictions,
  activeTab,
  onSelectIssue,
  onPlacePin
}: InteractiveMapProps) {
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  
  const [filterCategory, setFilterCategory] = useState<string>('All');
  const [filterSeverity, setFilterSeverity] = useState<string>('All');
  const [showHeatmap, setShowHeatmap] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  
  const [placedPin, setPlacedPin] = useState<{ lat: number; lng: number; address: string } | null>(null);

  const mapWidth = 800;
  const mapHeight = 600;

  // Filtered lists
  const filteredIssues = useMemo(() => {
    return issues.filter(issue => {
      const matchCategory = filterCategory === 'All' || issue.category === filterCategory;
      const matchSeverity = filterSeverity === 'All' || issue.severity === filterSeverity;
      const matchSearch = searchQuery === '' || 
        issue.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        issue.address.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCategory && matchSeverity && matchSearch;
    });
  }, [issues, filterCategory, filterSeverity, searchQuery]);

  const filteredPredictions = useMemo(() => {
    return predictions.filter(pred => {
      const matchCategory = filterCategory === 'All' || pred.category === filterCategory;
      const matchSearch = searchQuery === '' || 
        pred.locationName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        pred.details.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCategory && matchSearch;
    });
  }, [predictions, filterCategory, searchQuery]);

  // Handle map click to drop report pin
  const handleMapClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (isDragging) return;
    
    // Get mouse coordinate relative to map SVG
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * mapWidth;
    const y = ((e.clientY - rect.top) / rect.height) * mapHeight;

    const coords = getLatLng(x, y, mapWidth, mapHeight);
    
    // Rough reverse geocoding descriptions based on zone coordinates
    let neighborhood = 'San Francisco Sector';
    NEIGHBORHOODS.forEach(n => {
      // Very simple boundary approximation for visual geocoding
      if (Math.abs(x - n.labelX) < 150 && Math.abs(y - n.labelY) < 100) {
        neighborhood = n.name;
      }
    });
    
    const simulatedAddress = `${Math.floor(100 + Math.random() * 800)} ${neighborhood.split(' ')[0]} Rd, San Francisco, CA`;
    
    setPlacedPin({ lat: coords.lat, lng: coords.lng, address: simulatedAddress });
    
    if (onPlacePin) {
      onPlacePin(coords.lat, coords.lng, simulatedAddress);
    }
  };

  const handleZoomIn = () => setZoom(prev => Math.min(prev + 0.25, 3));
  const handleZoomOut = () => setZoom(prev => Math.max(prev - 0.25, 0.75));
  const handleResetMap = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setPlacedPin(null);
  };

  return (
    <div className="bg-slate-800/30 backdrop-blur-md border border-white/10 rounded-2xl overflow-hidden flex flex-col h-full shadow-2xl">
      {/* Map Control Header */}
      <div className="p-4 border-b border-white/5 flex flex-wrap gap-3 justify-between items-center bg-slate-900/60 backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <Compass className="w-5 h-5 text-cyan-400 animate-spin-slow" />
          <div>
            <h3 className="font-semibold text-white text-sm">Interactive Municipal Command Center</h3>
            <p className="text-xs text-slate-400">Click or tap anywhere on the map grid to drop a localized reporting pin</p>
          </div>
        </div>
        
        {/* Search */}
        <div className="relative w-full sm:w-64">
          <input
            type="text"
            placeholder="Search address or title..."
            className="w-full bg-slate-950/40 border border-white/10 rounded-lg px-3 py-1.5 pl-9 text-xs text-slate-200 focus:outline-none focus:border-cyan-500 transition-all"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
        </div>
      </div>

      {/* Grid Filters */}
      <div className="px-4 py-2 bg-slate-950/40 backdrop-blur-md border-b border-white/5 flex flex-wrap gap-2 text-xs">
        <div className="flex items-center gap-1.5 mr-4 text-slate-400">
          <Layers className="w-3.5 h-3.5" />
          <span>Filters:</span>
        </div>

        {/* Category Filter */}
        <select
          className="bg-slate-950/60 border border-white/10 text-slate-300 rounded px-2 py-1 text-xs focus:outline-none focus:border-cyan-500"
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
        >
          <option value="All">All Categories</option>
          <option value="Road Damage">Road Damage</option>
          <option value="Pothole">Pothole</option>
          <option value="Streetlight Failure">Streetlight Failure</option>
          <option value="Water Leakage">Water Leakage</option>
          <option value="Garbage Overflow">Garbage Overflow</option>
          <option value="Illegal Dumping">Illegal Dumping</option>
          <option value="Tree Fall">Tree Fall</option>
          <option value="Electric Hazard">Electric Hazard</option>
          <option value="Public Safety">Public Safety</option>
        </select>

        {activeTab === 'issues' && (
          <select
            className="bg-slate-950/60 border border-white/10 text-slate-300 rounded px-2 py-1 text-xs focus:outline-none focus:border-cyan-500"
            value={filterSeverity}
            onChange={(e) => setFilterSeverity(e.target.value)}
          >
            <option value="All">All Severities</option>
            <option value="Low">Low</option>
            <option value="Medium">Medium</option>
            <option value="High">High</option>
            <option value="Critical">Critical</option>
          </select>
        )}

        <button
          onClick={() => setShowHeatmap(!showHeatmap)}
          className={`px-3 py-1 rounded transition-all cursor-pointer ${showHeatmap ? 'bg-cyan-500 text-slate-950 font-semibold' : 'bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white border border-white/5'}`}
        >
          Toggle Density Heatmap
        </button>

        <div className="ml-auto flex items-center gap-1">
          <button onClick={handleZoomIn} className="p-1 hover:bg-white/5 text-slate-300 rounded cursor-pointer" title="Zoom In">
            <ZoomIn className="w-4 h-4" />
          </button>
          <button onClick={handleZoomOut} className="p-1 hover:bg-white/5 text-slate-300 rounded cursor-pointer" title="Zoom Out">
            <ZoomOut className="w-4 h-4" />
          </button>
          <button onClick={handleResetMap} className="p-1 hover:bg-white/5 text-slate-300 rounded text-slate-400 hover:text-white cursor-pointer" title="Reset View">
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Map Canvas Zone */}
      <div className="relative flex-1 bg-slate-950 min-h-[400px] overflow-hidden select-none">
        
        {/* District overlays and grid paths */}
        <svg
          viewBox={`0 0 ${mapWidth} ${mapHeight}`}
          className="w-full h-full cursor-crosshair"
          onClick={handleMapClick}
        >
          {/* Map Grid Water Lines */}
          <defs>
            <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(255, 255, 255, 0.03)" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid)" />

          {/* San Francisco Peninsular Outlines (stylized vector) */}
          <path
            d="M 10,50 C 100,20 200,30 250,50 C 350,20 480,10 520,50 C 650,40 750,70 780,100 C 800,220 780,380 780,580 L 10,580 Z"
            fill="#090d16"
            stroke="rgba(255, 255, 255, 0.05)"
            strokeWidth="3"
          />

          {/* District Neighborhood Zones */}
          {NEIGHBORHOODS.map((zone) => (
            <g key={zone.name}>
              <path
                d={zone.path}
                fill={zone.color}
                stroke="rgba(255, 255, 255, 0.03)"
                strokeDasharray="4,4"
                strokeWidth="1.5"
                className="transition-colors duration-300 hover:fill-slate-800/10"
              />
              <text
                x={zone.labelX}
                y={zone.labelY}
                fill="rgba(148, 163, 184, 0.35)"
                fontSize="11"
                fontWeight="500"
                fontFamily="sans-serif"
                textAnchor="middle"
                className="pointer-events-none"
              >
                {zone.name.toUpperCase()}
              </text>
            </g>
          ))}

          {/* Pacific Ocean & SF Bay label */}
          <text x="80" y="80" fill="rgba(6, 182, 212, 0.1)" fontSize="14" fontWeight="600" letterSpacing="0.2em">PACIFIC OCEAN</text>
          <text x="650" y="80" fill="rgba(6, 182, 212, 0.1)" fontSize="14" fontWeight="600" letterSpacing="0.2em">SAN FRANCISCO BAY</text>

          {/* Heatmap overlay when enabled */}
          {showHeatmap && (
            <g className="pointer-events-none">
              {(activeTab === 'issues' ? filteredIssues : filteredPredictions).map((item, idx) => {
                const x = getX(item.longitude, mapWidth);
                const y = getY(item.latitude, mapHeight);
                const score = 'riskScore' in item ? item.riskScore : 50;
                const radius = 30 + (score / 100) * 45;
                const opacity = 0.15 + (score / 100) * 0.2;
                
                // Color ramp: red/orange/yellow
                let color = 'rgba(239, 68, 68,'; // Red
                if (score < 50) color = 'rgba(234, 179, 8,'; // Yellow
                else if (score < 75) color = 'rgba(249, 115, 22,'; // Orange

                return (
                  <g key={`heat-${idx}`}>
                    <circle cx={x} cy={y} r={radius} fill={`${color} ${opacity})`} />
                    <circle cx={x} cy={y} r={radius * 0.5} fill={`${color} ${opacity * 1.5})`} />
                    <circle cx={x} cy={y} r={radius * 0.2} fill={`${color} ${opacity * 2.2})`} />
                  </g>
                );
              })}
            </g>
          )}

          {/* Active Issues Plot Mode */}
          {activeTab === 'issues' && !showHeatmap && (
            <g>
              {filteredIssues.map((issue) => {
                const x = getX(issue.longitude, mapWidth);
                const y = getY(issue.latitude, mapHeight);
                
                // Severity based colors
                let color = '#10b981'; // Green (Low)
                if (issue.severity === 'Medium') color = '#eab308'; // Yellow
                else if (issue.severity === 'High') color = '#f97316'; // Orange
                else if (issue.severity === 'Critical') color = '#ef4444'; // Red

                // Status based pulses
                const isPulse = issue.status === 'Open' || issue.status === 'In Progress';

                return (
                  <g
                    key={issue.id}
                    className="cursor-pointer group"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (onSelectIssue) onSelectIssue(issue.id);
                    }}
                  >
                    {isPulse && (
                      <circle
                        cx={x}
                        cy={y}
                        r="14"
                        fill="none"
                        stroke={color}
                        strokeWidth="1.5"
                        opacity="0.4"
                        className="animate-ping"
                      />
                    )}
                    <circle
                      cx={x}
                      cy={y}
                      r="7.5"
                      fill={color}
                      stroke="#ffffff"
                      strokeWidth="1.5"
                      className="transition-transform group-hover:scale-130 shadow-lg"
                    />
                    {/* Tiny visual marker indicator */}
                    <circle cx={x} cy={y} r="2.5" fill="#000000" />
                  </g>
                );
              })}
            </g>
          )}

          {/* AI Hotspots Predictive Analytics Plot Mode */}
          {activeTab === 'predictions' && !showHeatmap && (
            <g>
              {filteredPredictions.map((pred) => {
                const x = getX(pred.longitude, mapWidth);
                const y = getY(pred.latitude, mapHeight);
                
                let color = '#ec4899'; // High risk pink
                if (pred.riskScore < 70) color = '#a855f7'; // Purple
                if (pred.riskScore > 80) color = '#ef4444'; // High Red

                return (
                  <g
                    key={pred.id}
                    className="group"
                  >
                    {/* Ring showing predicted high density zone */}
                    <circle
                      cx={x}
                      cy={y}
                      r={20 + (pred.density * 5)}
                      fill="none"
                      stroke={color}
                      strokeDasharray="3,3"
                      strokeWidth="1.5"
                      opacity="0.5"
                    />
                    {/* Pulsing warning zone */}
                    <circle
                      cx={x}
                      cy={y}
                      r={15 + (pred.density * 3)}
                      fill={color}
                      opacity="0.08"
                      className="animate-pulse"
                    />
                    
                    {/* Diamond Marker */}
                    <polygon
                      points={`${x},${y - 8} ${x + 8},${y} ${x},${y + 8} ${x - 8},${y}`}
                      fill={color}
                      stroke="#ffffff"
                      strokeWidth="1.5"
                      className="cursor-help transition-transform group-hover:scale-125"
                    />

                    {/* Popover Hover detail simulation as svg tip */}
                    <g className="opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                      <rect
                        x={x + 12}
                        y={y - 50}
                        width="240"
                        height="90"
                        rx="8"
                        fill="rgba(15, 23, 42, 0.95)"
                        stroke="rgba(236, 72, 153, 0.4)"
                        strokeWidth="1"
                      />
                      <text x={x + 22} y={y - 34} fill="#ffffff" fontSize="11" fontWeight="bold">AI Predicted {pred.category} Hotspot</text>
                      <text x={x + 22} y={y - 18} fill="#f472b6" fontSize="10" fontWeight="600">Risk Score: {pred.riskScore}% | Trend: {pred.trend}</text>
                      <text x={x + 22} y={y - 4} fill="#94a3b8" fontSize="9" width="200">
                        {pred.locationName}
                      </text>
                      <text x={x + 22} y={y + 10} fill="#94a3b8" fontSize="8" width="200">
                        *Correlation: {pred.weatherCorrelation.substring(0, 42)}...
                      </text>
                    </g>
                  </g>
                );
              })}
            </g>
          )}

          {/* User Placed Pin (For Reporting New Issues) */}
          {placedPin && (
            <g>
              <circle
                cx={getX(placedPin.lng, mapWidth)}
                cy={getY(placedPin.lat, mapHeight)}
                r="18"
                fill="none"
                stroke="#06b6d4"
                strokeWidth="2"
                className="animate-ping"
              />
              <path
                d={`M ${getX(placedPin.lng, mapWidth) - 10},${getY(placedPin.lat, mapHeight) - 24} 
                    h 20 
                    v 10 
                    l -10,14 
                    l -10,-14 
                    z`}
                fill="#06b6d4"
                stroke="#ffffff"
                strokeWidth="1.5"
                className="animate-bounce"
              />
              <circle
                cx={getX(placedPin.lng, mapWidth)}
                cy={getY(placedPin.lat, mapHeight) - 16}
                r="4"
                fill="#0f172a"
              />
            </g>
          )}
        </svg>

        {/* Dynamic Float Details */}
        <div className="absolute bottom-3 left-3 bg-slate-950/80 border border-white/5 backdrop-blur-md rounded-lg p-2.5 flex flex-col gap-1 text-[10px] text-slate-300 pointer-events-none font-mono">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
            <span>Critical Severity</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-orange-500" />
            <span>High Severity / Urgent</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-yellow-500" />
            <span>Medium / Standard</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-green-500" />
            <span>Low / Routine</span>
          </div>
          <div className="flex items-center gap-1.5 mt-1 border-t border-white/5 pt-1 text-cyan-400">
            <polygon points="0,3 3,0 6,3 3,6" fill="#ec4899" className="w-2.5 h-2.5 inline mr-1" />
            <span>AI Predictive Target</span>
          </div>
        </div>

        {/* Legend */}
        <div className="absolute top-3 right-3 bg-slate-950/80 backdrop-blur-md border border-white/5 px-3 py-1.5 rounded-lg text-[10px] text-slate-400">
          <span>Projection Bounds: {LAT_MIN.toFixed(2)}°N to {LAT_MAX.toFixed(2)}°N | {LNG_MIN.toFixed(2)}°W to {LNG_MAX.toFixed(2)}°W</span>
        </div>
      </div>
    </div>
  );
}
