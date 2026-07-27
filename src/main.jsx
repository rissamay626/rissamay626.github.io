import React, { useState, useEffect, useCallback, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import L from 'leaflet';
import { motion } from 'motion/react';
import { 
  MapPin, 
  Building, 
  X, 
  ArrowRight, 
  CheckCircle2, 
  XCircle, 
  Phone, 
  ExternalLink, 
  Calendar, 
  Send, 
  AlertCircle,
  Sparkles
} from 'lucide-react';
import initialData from './data/serviceAreas.json';
import './index.css';

/* ------------------ LEAFLET MAP COMPONENT ------------------ */
function LeafletMap({ items, selectedZip, height = '320px' }) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersRef = useRef([]);

  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const defaultLat = 30.4515;
      const defaultLng = -91.1871;
      const map = L.map(mapContainerRef.current).setView([defaultLat, defaultLng], 9);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      }).addTo(map);

      mapInstanceRef.current = map;
    }

    const map = mapInstanceRef.current;
    markersRef.current.forEach(m => m.remove());
    markersRef.current = [];

    const validItems = items.filter(i => i.lat !== null && i.lng !== null);
    if (validItems.length === 0) return;

    const defaultIcon = L.divIcon({
      className: 'custom-leaflet-icon',
      html: `<div style="background-color: #ea580c; width: 24px; height: 24px; border-radius: 50%; border: 3px solid white; box-shadow: 0 4px 6px rgba(0,0,0,0.3); display: flex; align-items: center; justify-content: center;"><div style="width: 8px; height: 8px; background-color: white; border-radius: 50%;"></div></div>`,
      iconSize: [24, 24],
      iconAnchor: [12, 12]
    });

    const activeIcon = L.divIcon({
      className: 'custom-leaflet-icon-active',
      html: `<div style="background-color: #16a34a; width: 32px; height: 32px; border-radius: 50%; border: 3px solid white; box-shadow: 0 6px 12px rgba(22,163,74,0.5); display: flex; align-items: center; justify-content: center; transform: scale(1.1);"><div style="width: 12px; height: 12px; background-color: white; border-radius: 50%;"></div></div>`,
      iconSize: [32, 32],
      iconAnchor: [16, 16]
    });

    const bounds = L.latLngBounds([]);
    let selectedMarker = null;

    const locationGroups = new Map();
    validItems.forEach(item => {
      const key = `${item.lat?.toFixed(3)},${item.lng?.toFixed(3)}`;
      if (!locationGroups.has(key)) {
        locationGroups.set(key, []);
      }
      locationGroups.get(key).push(item);
    });

    locationGroups.forEach((groupItems) => {
      const mainItem = groupItems[0];
      if (!mainItem.lat || !mainItem.lng) return;

      const isSelectedGroup = groupItems.some(i => i.zipCode === selectedZip);
      const icon = isSelectedGroup ? activeIcon : defaultIcon;
      const marker = L.marker([mainItem.lat, mainItem.lng], { icon }).addTo(map);

      const popupHtml = `
        <div style="font-family: system-ui, sans-serif; padding: 4px; min-width: 200px;">
          <h4 style="font-weight: 700; font-size: 15px; color: #0f172a; margin: 0 0 4px 0;">${mainItem.location}</h4>
          <p style="font-size: 13px; color: #475569; margin: 0 0 8px 0;">Servicing ${groupItems.length} ZIP code${groupItems.length > 1 ? 's' : ''} in ${mainItem.city}, ${mainItem.state}</p>
          ${mainItem.phone ? `<p style="font-size: 13px; font-weight: 600; color: #ea580c; margin: 0 0 8px 0;">📞 ${mainItem.phone}</p>` : ''}
          ${mainItem.bookingUrl ? `<a href="${mainItem.bookingUrl}" target="_blank" rel="noopener noreferrer" style="display: inline-block; background-color: #ea580c; color: white; padding: 6px 12px; border-radius: 6px; font-size: 12px; font-weight: 600; text-decoration: none;">Book Service &rarr;</a>` : ''}
        </div>
      `;

      marker.bindPopup(popupHtml);
      markersRef.current.push(marker);
      bounds.extend([mainItem.lat, mainItem.lng]);

      if (isSelectedGroup) selectedMarker = marker;
    });

    if (selectedMarker) {
      selectedMarker.openPopup();
      const pos = selectedMarker.getLatLng();
      map.setView(pos, 11, { animate: true });
    } else if (bounds.isValid() && validItems.length > 0) {
      map.fitBounds(bounds, { padding: [30, 30], maxZoom: 11 });
    }
  }, [items, selectedZip]);

  return (
    <div className="relative w-full rounded-2xl overflow-hidden border border-amber-900/40 shadow-md bg-[#0D0704]">
      <div ref={mapContainerRef} style={{ height }} />
      {items.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#0D0704]/90 text-amber-200/60 font-medium">
          No map coordinates available
        </div>
      )}
    </div>
  );
}

/* ------------------ ZIP SEARCH HERO ------------------ */
function ZipSearchHero({ initialZip = '', onSearch }) {
  const [searchMode, setSearchMode] = useState('zip');
  const [inputVal, setInputVal] = useState(initialZip);

  useEffect(() => {
    if (searchMode === 'zip') setInputVal(initialZip);
  }, [initialZip, searchMode]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (inputVal.trim()) {
      onSearch(inputVal.trim(), searchMode);
    }
  };

  const handleInputChange = (e) => {
    const raw = e.target.value;
    if (searchMode === 'zip') {
      const val = raw.replace(/[^\d]/g, '').slice(0, 5);
      setInputVal(val);
      if (val.length === 5) onSearch(val, 'zip');
    } else {
      setInputVal(raw);
    }
  };

  const handleModeChange = (mode) => {
    setSearchMode(mode);
    setInputVal('');
  };

  return (
    <div className="relative overflow-hidden bg-gradient-to-b from-[#2d1609] via-[#1d0f06] to-[#120b05] text-white pt-10 pb-12 px-4 sm:px-6 lg:px-8 rounded-3xl shadow-2xl border border-orange-900/40 my-4">
      <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-orange-600/20 blur-[120px] rounded-full pointer-events-none" />
      <div className="relative max-w-3xl mx-auto text-center space-y-6">
        <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white py-2">
          Furry Land Zip Lookup
        </h2>

        <div className="inline-flex p-1 bg-[#0d0704]/90 border border-amber-900/50 rounded-2xl shadow-lg">
          <button
            type="button"
            onClick={() => handleModeChange('zip')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              searchMode === 'zip'
                ? 'bg-orange-600 text-white shadow-md shadow-orange-600/30'
                : 'text-amber-200/60 hover:text-white hover:bg-amber-950/40'
            }`}
          >
            <MapPin className="w-4 h-4" />
            <span>Search by ZIP Code</span>
          </button>

          <button
            type="button"
            onClick={() => handleModeChange('location')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              searchMode === 'location'
                ? 'bg-orange-600 text-white shadow-md shadow-orange-600/30'
                : 'text-amber-200/60 hover:text-white hover:bg-amber-950/40'
            }`}
          >
            <Building className="w-4 h-4" />
            <span>Search by Location Name</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="max-w-xl mx-auto mt-4">
          <div className="relative flex items-center bg-[#0d0704]/90 backdrop-blur-xl border border-amber-900/60 p-2 rounded-2xl shadow-2xl focus-within:ring-2 focus-within:ring-orange-500 focus-within:border-orange-500 transition-all">
            <div className="pl-3.5 text-orange-400 flex items-center pointer-events-none">
              {searchMode === 'zip' ? <MapPin className="w-6 h-6 text-orange-400" /> : <Building className="w-6 h-6 text-orange-400" />}
            </div>

            <input
              type="text"
              inputMode={searchMode === 'zip' ? 'numeric' : 'text'}
              maxLength={searchMode === 'zip' ? 5 : 60}
              value={inputVal}
              onChange={handleInputChange}
              placeholder={
                searchMode === 'zip'
                  ? 'Enter 5-Digit ZIP Code (e.g. 70808)'
                  : 'Enter Location or City Name (e.g. Baton Rouge, LA)'
              }
              className="w-full bg-transparent px-3.5 py-3 text-lg font-bold text-white placeholder-amber-200/40 focus:outline-hidden tracking-wider"
            />

            {inputVal && (
              <button
                type="button"
                onClick={() => setInputVal('')}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg transition-colors mr-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            )}

            <button
              type="submit"
              className="bg-orange-600 hover:bg-orange-500 active:bg-orange-700 text-white px-5 py-3 rounded-xl font-bold text-sm flex items-center gap-2 shadow-lg shadow-orange-600/30 transition-all shrink-0 cursor-pointer"
            >
              <span>{searchMode === 'zip' ? 'Check ZIP' : 'Search Location'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ------------------ SEARCH RESULT CARD ------------------ */
function SearchResultCard({ result, onOpenExpansionModal, onRequestQuickExpansion }) {
  const [quickEmail, setQuickEmail] = useState('');
  const [expansionSubmitted, setExpansionSubmitted] = useState(false);

  const { isServiced, searchedZip, searchMode = 'zip', searchedQuery, matchedItem, matchedItemsForLocation, similarZips } = result;

  const handleQuickExpansionSubmit = (e) => {
    e.preventDefault();
    if (quickEmail && onRequestQuickExpansion) {
      onRequestQuickExpansion(searchedZip, quickEmail);
      setExpansionSubmitted(true);
    }
  };

  const displayMapItems = matchedItemsForLocation && matchedItemsForLocation.length > 0
    ? matchedItemsForLocation
    : matchedItem ? [matchedItem] : [];

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="max-w-4xl mx-auto my-6"
    >
      {isServiced && matchedItem ? (
        <div className="bg-[#161B22] rounded-3xl border border-emerald-800/60 shadow-2xl overflow-hidden">
          <div className="bg-gradient-to-r from-emerald-950 via-teal-900 to-emerald-950 text-white px-6 sm:px-8 py-5 flex flex-wrap items-center justify-between gap-4 border-b border-emerald-800/60">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-400/30 backdrop-blur-md flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-7 h-7 text-emerald-400" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider bg-emerald-900/60 text-emerald-300 border border-emerald-700/60 px-2.5 py-0.5 rounded-full">
                    {searchMode === 'location' ? 'Location Match' : 'Serviced Area'}
                  </span>
                  <span className="text-xs text-emerald-200/80 font-medium">
                    {searchMode === 'location' ? (
                      <>Search: <strong className="text-white font-bold">{searchedQuery}</strong></>
                    ) : (
                      <>ZIP: <strong className="text-white font-bold">{searchedZip}</strong></>
                    )}
                  </span>
                </div>
                <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-white mt-0.5">
                  {searchMode === 'location' ? `Location Serviced (${matchedItemsForLocation?.length || 1} Covered Areas)` : 'ZIP Code Serviced'}
                </h3>
              </div>
            </div>

            {matchedItem.bookingUrl && (
              <a
                href={matchedItem.bookingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 active:bg-emerald-600 text-slate-950 font-extrabold px-5 py-2.5 rounded-xl shadow-lg text-sm transition-all"
              >
                <Calendar className="w-4 h-4" />
                <span>Book Now</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-80" />
              </a>
            )}
          </div>

          <div className="p-6 sm:p-8 space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
              <div className="bg-[#0F1115] rounded-2xl p-5 border border-slate-800 flex flex-col justify-between space-y-3">
                <div>
                  <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                    <Building className="w-4 h-4 text-orange-400" />
                    <span>Location Branch</span>
                  </div>
                  <p className="text-lg font-bold text-slate-100">{matchedItem.location}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{matchedItem.city}, {matchedItem.state} {matchedItem.zipCode}</p>
                </div>
              </div>

              <div className="bg-[#0F1115] rounded-2xl p-5 border border-slate-800 flex flex-col justify-between space-y-3">
                <div>
                  <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                    <Phone className="w-4 h-4 text-orange-400" />
                    <span>Direct Phone</span>
                  </div>
                  <a
                    href={`tel:${matchedItem.phone.replace(/[^\d+]/g, '')}`}
                    className="text-lg font-extrabold text-orange-400 hover:text-orange-300 hover:underline block mt-1"
                  >
                    {matchedItem.phone || 'Contact Branch'}
                  </a>
                </div>
              </div>

              <div className="bg-[#0F1115] rounded-2xl p-5 border border-slate-800 flex flex-col justify-between space-y-3">
                <div>
                  <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                    <ExternalLink className="w-4 h-4 text-orange-400" />
                    <span>Location Page</span>
                  </div>
                  <p className="text-sm font-bold text-slate-200">Online Scheduling Portal</p>
                  <p className="text-xs text-slate-400 mt-0.5 line-clamp-2">{matchedItem.bookingUrl || 'Official location page'}</p>
                </div>
                {matchedItem.bookingUrl && (
                  <a
                    href={matchedItem.bookingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-2 px-3 rounded-lg text-xs flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <span>Visit Location Page</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>

            {searchMode === 'location' && matchedItemsForLocation && matchedItemsForLocation.length > 0 && (
              <div className="bg-[#0F1115] rounded-2xl p-5 border border-slate-800 space-y-3">
                <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-orange-400" />
                  <span>Covered ZIP Codes for {searchedQuery} ({matchedItemsForLocation.length} Areas)</span>
                </h4>
                <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto pr-1">
                  {matchedItemsForLocation.map(item => (
                    <span key={`${item.zipCode}-${item.city}`} className="bg-slate-800 text-amber-200 border border-slate-700/80 text-xs px-2.5 py-1 rounded-lg font-mono">
                      {item.zipCode} ({item.city})
                    </span>
                  ))}
                </div>
              </div>
            )}

            {matchedItem.notes && (
              <div className="bg-amber-950/40 border border-amber-800/60 text-amber-200 rounded-2xl p-4 flex items-start gap-3 text-sm">
                <AlertCircle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <strong className="font-semibold text-amber-300">Note: </strong>
                  <span>{matchedItem.notes}</span>
                </div>
              </div>
            )}

            <div>
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-sm font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-orange-400" />
                  <span>Interactive Regional Map</span>
                </h4>
                <span className="text-xs text-slate-400 font-medium">{matchedItem.city}, {matchedItem.state}</span>
              </div>
              <LeafletMap items={displayMapItems} selectedZip={searchedZip} height="320px" />
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-[#161B22] rounded-3xl border border-rose-800/60 shadow-2xl overflow-hidden">
          <div className="bg-gradient-to-r from-rose-950 via-rose-900 to-amber-950 text-white px-6 sm:px-8 py-5 flex items-center gap-4 border-b border-rose-800/60">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/20 border border-rose-400/30 backdrop-blur-md flex items-center justify-center shrink-0">
              <XCircle className="w-7 h-7 text-rose-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider bg-rose-900/60 text-rose-300 border border-rose-700/60 px-2.5 py-0.5 rounded-full">
                  Not Serviced
                </span>
                <span className="text-xs text-rose-200/80 font-medium">
                  {searchMode === 'location' ? `Location: ${searchedQuery}` : `ZIP: ${searchedZip}`}
                </span>
              </div>
              <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-white mt-0.5">
                {searchMode === 'location' ? `Location "${searchedQuery}" Not Found` : `ZIP Code ${searchedZip} Not Serviced`}
              </h3>
            </div>
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
              {searchMode === 'location' ? (
                <>Location <strong className="text-white">{searchedQuery}</strong> was not found in our active service area database.</>
              ) : (
                <>ZIP code <strong className="text-white">{searchedZip}</strong> is currently outside active service routes.</>
              )}
            </p>

            <div className="bg-[#0F1115] rounded-2xl p-5 border border-slate-800">
              <h4 className="text-sm font-bold text-slate-100 mb-1">Log Expansion Request for {searchedZip}</h4>
              <p className="text-xs text-slate-400 mb-4">Record contact details to log an expansion request for this route.</p>

              {expansionSubmitted ? (
                <div className="bg-emerald-950/60 border border-emerald-800/80 text-emerald-300 p-3.5 rounded-xl text-xs font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Expansion request logged for ZIP {searchedZip}.</span>
                </div>
              ) : (
                <form onSubmit={handleQuickExpansionSubmit} className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="email"
                    required
                    placeholder="Enter email address"
                    value={quickEmail}
                    onChange={(e) => setQuickEmail(e.target.value)}
                    className="flex-1 bg-[#161B22] border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-hidden"
                  />
                  <button type="submit" className="bg-orange-600 hover:bg-orange-500 text-white font-semibold px-5 py-2.5 rounded-xl text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer">
                    <Send className="w-4 h-4" />
                    <span>Request Coverage</span>
                  </button>
                </form>
              )}
            </div>

            {similarZips && similarZips.length > 0 && (
              <div className="pt-2 border-t border-slate-800">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Nearby Serviced ZIP Codes:</h4>
                <div className="flex flex-wrap gap-2">
                  {similarZips.map(item => (
                    <div key={item.zipCode} className="bg-slate-800/80 text-slate-200 border border-slate-700 px-3 py-1.5 rounded-xl text-xs font-medium flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-orange-400" />
                      <span><strong>{item.zipCode}</strong> - {item.location}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-end pt-2">
              <button onClick={() => onOpenExpansionModal(searchedZip)} className="text-xs font-semibold text-orange-400 hover:text-orange-300 underline cursor-pointer">
                Detailed Expansion Request Form &rarr;
              </button>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
}

/* ------------------ EXPANSION MODAL ------------------ */
function ExpansionModal({ isOpen, onClose, initialZip = '', onSubmit }) {
  const [zipCode, setZipCode] = useState(initialZip);
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [notes, setNotes] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (initialZip) setZipCode(initialZip);
  }, [initialZip]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (zipCode && email) {
      onSubmit({ zipCode, email, name, notes });
      setSubmitted(true);
    }
  };

  const resetAndClose = () => {
    setSubmitted(false);
    setEmail('');
    setName('');
    setNotes('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F1115]/80 backdrop-blur-sm">
      <div className="relative w-full max-w-md bg-[#161B22] rounded-3xl shadow-2xl border border-slate-800 overflow-hidden text-slate-100">
        <div className="bg-gradient-to-r from-orange-950 via-amber-950 to-slate-900 text-white p-6 relative border-b border-amber-900/40">
          <button onClick={resetAndClose} className="absolute top-4 right-4 p-1 rounded-full text-slate-400 hover:text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
          <span className="bg-orange-950/80 text-orange-300 text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full border border-orange-800/60">
            Expansion Request
          </span>
          <h3 className="text-xl font-bold mt-1">Log Expansion Request</h3>
        </div>

        <div className="p-6">
          {submitted ? (
            <div className="text-center py-6 space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-emerald-950/80 border border-emerald-800 text-emerald-400 mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <h4 className="text-lg font-bold text-slate-100">Request Submitted!</h4>
              <p className="text-xs text-slate-300 max-w-xs mx-auto">
                Logged expansion request for ZIP code <strong>{zipCode}</strong> (Contact: <strong>{email}</strong>).
              </p>
              <button onClick={resetAndClose} className="w-full bg-orange-600 hover:bg-orange-500 text-white font-bold py-2.5 px-4 rounded-xl text-xs cursor-pointer">
                Done
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Target ZIP Code *</label>
                <input
                  type="text"
                  required
                  maxLength={5}
                  value={zipCode}
                  onChange={(e) => setZipCode(e.target.value.replace(/[^\d]/g, ''))}
                  placeholder="e.g. 70808"
                  className="w-full bg-[#0F1115] border border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-100 font-bold focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="agent@example.com"
                  className="w-full bg-[#0F1115] border border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Name (Optional)</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contact Name"
                  className="w-full bg-[#0F1115] border border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Additional details..."
                  className="w-full bg-[#0F1115] border border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-hidden"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button type="button" onClick={resetAndClose} className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-slate-200 cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="bg-orange-600 hover:bg-orange-500 text-white font-bold py-2 px-5 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer">
                  <Send className="w-3.5 h-3.5" />
                  <span>Submit Request</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

/* ------------------ MAIN APP COMPONENT ------------------ */
function App() {
  const [serviceAreas] = useState(initialData);
  const [searchedZip, setSearchedZip] = useState('');
  const [searchResult, setSearchResult] = useState(null);
  const [isExpansionModalOpen, setIsExpansionModalOpen] = useState(false);
  const [modalInitialZip, setModalInitialZip] = useState('');
  const [toastMessage, setToastMessage] = useState(null);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const executeSearch = useCallback((query, mode = 'zip') => {
    if (!query) {
      setSearchResult(null);
      return;
    }

    if (mode === 'zip') {
      const cleanZip = query.replace(/[^\d]/g, '').slice(0, 5);
      setSearchedZip(cleanZip);

      if (!cleanZip) {
        setSearchResult(null);
        return;
      }

      const matched = serviceAreas.find(item => item.zipCode === cleanZip);
      let similarZips = [];
      if (!matched && cleanZip.length >= 3) {
        const prefix = cleanZip.slice(0, 3);
        similarZips = serviceAreas.filter(item => item.zipCode.startsWith(prefix)).slice(0, 6);
      }

      setSearchResult({
        isServiced: !!matched,
        searchedZip: cleanZip,
        searchMode: 'zip',
        searchedQuery: cleanZip,
        matchedItem: matched || null,
        similarZips
      });
    } else {
      const term = query.trim().toLowerCase();
      if (!term) {
        setSearchResult(null);
        return;
      }

      const matchedItemsForLocation = serviceAreas.filter(item => {
        const loc = (item.location || '').toLowerCase();
        const city = (item.city || '').toLowerCase();
        const state = (item.state || '').toLowerCase();
        return loc.includes(term) || city.includes(term) || state.includes(term);
      });

      const isServiced = matchedItemsForLocation.length > 0;
      const matchedItem = isServiced ? matchedItemsForLocation[0] : null;

      if (matchedItem) {
        setSearchedZip(matchedItem.zipCode);
      }

      setSearchResult({
        isServiced,
        searchedZip: matchedItem ? matchedItem.zipCode : query,
        searchMode: 'location',
        searchedQuery: query,
        matchedItem,
        matchedItemsForLocation
      });
    }
  }, [serviceAreas]);

  const handleExpansionSubmit = (reqData) => {
    try {
      const existing = JSON.parse(localStorage.getItem('expansion_requests') || '[]');
      existing.push({ ...reqData, timestamp: new Date().toISOString() });
      localStorage.setItem('expansion_requests', JSON.stringify(existing));
    } catch (e) {
      console.warn('LocalStorage save failed:', e);
    }
    showToast(`Expansion request recorded for ZIP ${reqData.zipCode}!`);
  };

  const handleQuickExpansion = (zip, email) => {
    handleExpansionSubmit({ zipCode: zip, email, name: '', notes: 'Quick request from result page' });
  };

  const openExpansionModalForZip = (zip) => {
    setModalInitialZip(zip);
    setIsExpansionModalOpen(true);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#130d09] text-[#E2E8F0] selection:bg-orange-600 selection:text-white">
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#1e130c] text-white text-xs font-bold px-4 py-3 rounded-2xl shadow-2xl border border-amber-900/60 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-12">
        <div className="space-y-6">
          <ZipSearchHero initialZip={searchedZip} onSearch={executeSearch} />
          {searchResult && (
            <SearchResultCard
              result={searchResult}
              onOpenExpansionModal={openExpansionModalForZip}
              onRequestQuickExpansion={handleQuickExpansion}
            />
          )}
        </div>
      </main>

      <ExpansionModal
        isOpen={isExpansionModalOpen}
        onClose={() => setIsExpansionModalOpen(false)}
        initialZip={modalInitialZip}
        onSubmit={handleExpansionSubmit}
      />
    </div>
  );
}

const rootElement = document.getElementById('root');
if (rootElement) {
  createRoot(rootElement).render(<App />);
}
