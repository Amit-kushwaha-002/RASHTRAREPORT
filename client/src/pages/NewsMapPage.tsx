import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import L from 'leaflet';
import { ArrowRight, Crosshair, List, Map as MapIcon, MapPin, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { apiFetch } from '@/services/api';
import { Article, Category } from '@/types';
import { formatRelativeTime, getCategoryLabel } from '@/utils/format';
import { EditorialImage } from '@/components/common/EditorialImage';
import { SeoHead } from '@/components/common/SeoHead';

const REGIONS = [
  { label: 'All Locations', country: '', state: '', global: false, center: [22.9734, 78.6569] as [number, number], zoom: 4 },
  { label: 'India', country: 'India', state: '', global: false, center: [22.9734, 78.6569] as [number, number], zoom: 5 },
  { label: 'Madhya Pradesh', country: 'India', state: 'Madhya Pradesh', global: false, center: [23.2599, 77.4126] as [number, number], zoom: 7 },
  { label: 'Delhi NCR', country: 'India', state: 'Delhi', global: false, center: [28.6139, 77.209] as [number, number], zoom: 8 },
  { label: 'Maharashtra', country: 'India', state: 'Maharashtra', global: false, center: [19.076, 72.8777] as [number, number], zoom: 7 },
  { label: 'Karnataka', country: 'India', state: 'Karnataka', global: false, center: [12.9716, 77.5946] as [number, number], zoom: 7 },
  { label: 'Tamil Nadu', country: 'India', state: 'Tamil Nadu', global: false, center: [13.0827, 80.2707] as [number, number], zoom: 7 },
  { label: 'West Bengal', country: 'India', state: 'West Bengal', global: false, center: [22.5726, 88.3639] as [number, number], zoom: 7 },
  { label: 'Gujarat', country: 'India', state: 'Gujarat', global: false, center: [23.0225, 72.5714] as [number, number], zoom: 7 },
  { label: 'Uttar Pradesh', country: 'India', state: 'Uttar Pradesh', global: false, center: [26.8467, 80.9462] as [number, number], zoom: 7 },
  { label: 'Jammu & Kashmir', country: 'India', state: 'Jammu & Kashmir', global: false, center: [34.0837, 74.7973] as [number, number], zoom: 7 },
  { label: 'Global Hubs', country: '', state: '', global: true, center: [28, 20] as [number, number], zoom: 2 },
];

export function NewsMapPage() {
  const { i18n } = useTranslation();
  const queryClient = useQueryClient();
  const lang = i18n.language === 'hi' ? 'hi' : 'en';
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const markersByIdRef = useRef<Map<string, L.CircleMarker>>(new Map());

  const [regionIdx, setRegionIdx] = useState(0);
  const [category, setCategory] = useState('');
  const [selectedArticle, setSelectedArticle] = useState<Article | null>(null);
  const [viewMode, setViewMode] = useState<'split' | 'list'>('split');
  const [refreshing, setRefreshing] = useState(false);
  const [syncStatus, setSyncStatus] = useState<string | null>(null);

  const region = REGIONS[regionIdx];

  const { data: catData } = useQuery({
    queryKey: ['categories'],
    queryFn: () => apiFetch<{ items: Category[] }>('/categories'),
  });

  const { data, isLoading, isError, error, isFetching, refetch } = useQuery({
    queryKey: ['news-map', region.country, region.state, region.global, category, lang],
    queryFn: () => {
      const qs = new URLSearchParams({ language: lang });
      if (region.global) qs.set('global', 'true');
      else if (region.country) qs.set('country', region.country);
      if (region.state) qs.set('state', region.state);
      if (category) qs.set('category', category);
      return apiFetch<{ items: Article[] }>(`/news/map?${qs.toString()}`);
    },
    refetchInterval: 60 * 1000,
  });

  const articles = useMemo(() => data?.items || [], [data]);

  // Spread co-located markers in a tiny spiral so every story dot is clickable
  const spreadArticles = useMemo(() => {
    const coordCounts = new Map<string, number>();
    return articles.map((art) => {
      if (art.location?.lat == null || art.location?.lng == null) {
        return { art, lat: null as number | null, lng: null as number | null };
      }
      const key = `${art.location.lat.toFixed(2)},${art.location.lng.toFixed(2)}`;
      const count = coordCounts.get(key) || 0;
      coordCounts.set(key, count + 1);
      if (count === 0) {
        return { art, lat: art.location.lat, lng: art.location.lng };
      }
      const angle = count * 2.39996; // Golden angle
      const radius = 0.08 * Math.sqrt(count);
      return {
        art,
        lat: art.location.lat + Math.sin(angle) * radius,
        lng: art.location.lng + Math.cos(angle) * radius,
      };
    });
  }, [articles]);

  useEffect(() => {
    if (viewMode === 'list') {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        layerGroupRef.current = null;
      }
      return;
    }

    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: REGIONS[0].center,
        zoom: REGIONS[0].zoom,
        zoomControl: true,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 18,
      }).addTo(map);

      layerGroupRef.current = L.layerGroup().addTo(map);
      mapInstanceRef.current = map;
    }
  }, [viewMode]);

  useEffect(() => {
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        layerGroupRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!mapInstanceRef.current || !layerGroupRef.current) return;
    mapInstanceRef.current.setView(region.center, region.zoom);

    const group = layerGroupRef.current;
    group.clearLayers();
    markersByIdRef.current.clear();

    spreadArticles.forEach(({ art, lat, lng }) => {
      if (lat == null || lng == null) return;
      const isSelected = selectedArticle?._id === art._id;
      const marker = L.circleMarker([lat, lng], {
        radius: isSelected ? 10 : 7,
        fillColor: isSelected ? '#1970D8' : '#C42026',
        color: '#FFFFFF',
        weight: 2,
        opacity: 1,
        fillOpacity: 0.92,
      });

      const cityText = art.location?.city || art.location?.state || art.location?.country || 'Desk';
      const safeTitle = art.title.replace(/</g, '&lt;').replace(/>/g, '&gt;');
      marker.bindTooltip(`<strong>${cityText}</strong>: ${safeTitle}`, {
        direction: 'top',
      });
      marker.bindPopup(
        `<div style="max-width:220px;font-family:Inter,sans-serif">
          <div style="font-size:10px;text-transform:uppercase;color:#1970D8;font-weight:700;margin-bottom:4px">${cityText}</div>
          <div style="font-size:13px;font-weight:700;line-height:1.3;margin-bottom:6px">${safeTitle}</div>
          <a href="/article/${encodeURIComponent(art.slug)}" style="font-size:11px;color:#C42026;font-weight:600;text-decoration:none">Read Full Report →</a>
        </div>`
      );
      marker.on('click', () => setSelectedArticle(art));
      marker.addTo(group);
      markersByIdRef.current.set(art._id, marker);
    });
  }, [spreadArticles, region, selectedArticle?._id]);

  const handleFocusOnMap = (art: Article) => {
    setSelectedArticle(art);
    if (viewMode === 'list') {
      setViewMode('split');
      return;
    }
    const marker = markersByIdRef.current.get(art._id);
    if (marker && mapInstanceRef.current) {
      const pos = marker.getLatLng();
      mapInstanceRef.current.flyTo(pos, Math.max(mapInstanceRef.current.getZoom(), 7), {
        duration: 0.6,
      });
      marker.openPopup();
    }
  };

  const handleLiveSyncMap = async () => {
    setRefreshing(true);
    setSyncStatus(null);
    try {
      const res = await apiFetch<{
        skipped?: boolean;
        reason?: string;
        importedCount?: number;
      }>('/articles/refresh-live', {
        method: 'POST',
        body: JSON.stringify({ force: true }),
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['news-map'] }),
        queryClient.invalidateQueries({ queryKey: ['articles'] }),
      ]);
      if ((res?.importedCount ?? 0) > 0) {
        setSyncStatus(`Added ${res.importedCount} new live regional dispatches`);
      } else if (res?.skipped && res?.reason) {
        setSyncStatus(res.reason);
      } else {
        setSyncStatus('Regional map feed is up to date');
      }
    } catch (err) {
      setSyncStatus(err instanceof Error ? err.message : 'Unable to sync live regional feed');
    } finally {
      await refetch();
      setRefreshing(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <SeoHead
        title="Interactive News Map — RASHTRAREPORT"
        description="Explore verified regional reporting across India and global bureaus."
        canonicalPath="/explore/map"
      />

      <header className="border-b-2 border-[var(--rr-border-strong)] pb-5 mb-5 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-brand uppercase tracking-[0.18em] text-[#1970D8] font-semibold inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-crimson animate-pulse" aria-hidden="true" />
            Live Geographic Newsroom
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold mt-1">
            Interactive News Map
          </h1>
          <p className="text-sm text-[var(--rr-text-muted)] mt-1">
            Click any pin on the map or select a dispatch from the regional wire to inspect coverage.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter map by region"
            value={regionIdx}
            onChange={(e) => {
              setRegionIdx(Number(e.target.value));
              setSelectedArticle(null);
            }}
            className="px-3 py-2 bg-[var(--rr-surface)] border border-[var(--rr-border)] text-xs font-medium"
          >
            {REGIONS.map((r, i) => (
              <option key={r.label} value={i}>
                {r.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter map by category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3 py-2 bg-[var(--rr-surface)] border border-[var(--rr-border)] text-xs font-medium"
          >
            <option value="">All Categories</option>
            {(catData?.items ?? []).map((c) => (
              <option key={c._id} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleLiveSyncMap}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 px-3 py-2 border border-[var(--rr-border)] bg-[var(--rr-surface)] text-xs font-medium hover:border-[#1970D8]"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing || isFetching ? 'animate-spin' : ''}`} />
            Sync Live
          </button>

          <button
            type="button"
            onClick={() => setViewMode((v) => (v === 'split' ? 'list' : 'split'))}
            className="inline-flex items-center gap-1.5 px-3 py-2 border border-[var(--rr-border)] bg-[var(--rr-surface)] text-xs font-medium hover:border-[#1970D8]"
          >
            {viewMode === 'split' ? (
              <>
                <List className="w-3.5 h-3.5" /> Accessible List View
              </>
            ) : (
              <>
                <MapIcon className="w-3.5 h-3.5" /> Map + List View
              </>
            )}
          </button>
        </div>
      </header>

      {syncStatus && (
        <p
          role="status"
          aria-live="polite"
          className="mb-4 text-xs text-[var(--rr-text-muted)] bg-[var(--rr-surface-muted)] border border-[var(--rr-border)] px-3 py-2"
        >
          {syncStatus}
        </p>
      )}

      {isError && (
        <div className="mb-4 border border-crimson/40 bg-crimson/5 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span>
            {error instanceof Error ? error.message : 'Unable to load regional map dispatches right now.'}
          </span>
          <button
            type="button"
            onClick={() => refetch()}
            className="px-3 py-1 border border-[var(--rr-border-strong)] font-brand uppercase font-semibold"
          >
            Retry
          </button>
        </div>
      )}

      {/* Quick Region Chips */}
      <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-5 border-b border-[var(--rr-border)]">
        {REGIONS.map((r, i) => (
          <button
            key={r.label}
            type="button"
            onClick={() => {
              setRegionIdx(i);
              setSelectedArticle(null);
            }}
            className={`px-3 py-1 text-xs font-brand whitespace-nowrap border transition-colors ${
              regionIdx === i
                ? 'bg-[#0F1E33] text-white border-[#0F1E33] dark:bg-[#1970D8] dark:border-[#1970D8]'
                : 'border-[var(--rr-border)] text-[var(--rr-text-muted)] hover:text-[var(--rr-text)]'
            }`}
          >
            {r.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {viewMode === 'split' && (
          <div className="lg:col-span-7 space-y-4">
            <div
              ref={mapContainerRef}
              className="w-full h-[380px] sm:h-[500px] border border-[var(--rr-border)] z-0 bg-[var(--rr-surface-muted)]"
              aria-label="Interactive news map"
            />
            {selectedArticle && (
              <div className="border-t-2 border-[#1970D8] bg-[var(--rr-surface)] p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                <div className="sm:col-span-4 aspect-[16/10] bg-ink overflow-hidden">
                  <EditorialImage
                    src={selectedArticle.featuredImage}
                    alt={selectedArticle.title}
                    categorySlug={selectedArticle.category?.slug || 'india'}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="sm:col-span-8">
                  <span className="text-[11px] font-brand uppercase tracking-wider text-[#1970D8] font-semibold">
                    {getCategoryLabel(selectedArticle.category, lang)} •{' '}
                    {selectedArticle.location?.city || selectedArticle.location?.state || selectedArticle.location?.country}
                  </span>
                  <h2 className="font-serif text-lg sm:text-xl font-bold mt-1 leading-snug">
                    {selectedArticle.title}
                  </h2>
                  <p className="text-xs text-[var(--rr-text-muted)] mt-1.5 line-clamp-2">
                    {selectedArticle.summary}
                  </p>
                  <Link
                    to={`/article/${selectedArticle.slug}`}
                    className="mt-3 inline-flex items-center gap-1.5 text-xs font-brand uppercase tracking-wider text-crimson font-semibold hover:underline"
                  >
                    Read Full Report <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            )}
          </div>
        )}

        <div className={viewMode === 'split' ? 'lg:col-span-5' : 'lg:col-span-12'}>
          <div className="border border-[var(--rr-border)] bg-[var(--rr-surface)] p-4 max-h-[600px] overflow-y-auto">
            <h2 className="font-brand text-xs uppercase tracking-[0.18em] text-[var(--rr-text-muted)] pb-3 border-b border-[var(--rr-border)] flex items-center justify-between">
              <span>Regional Dispatches ({articles.length})</span>
              <span className="text-[10px] text-[#1970D8]">Auto-syncing</span>
            </h2>
            {isLoading ? (
              <p className="text-sm py-4 text-[var(--rr-text-muted)]">Loading locations...</p>
            ) : articles.length === 0 ? (
              <p className="text-sm py-4 text-[var(--rr-text-muted)]">
                No geo-tagged stories match this filter.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--rr-border)]">
                {articles.map((art) => (
                  <li
                    key={art._id}
                    className={`py-3.5 flex gap-3 items-start ${
                      selectedArticle?._id === art._id ? 'bg-[var(--rr-surface-muted)] px-2 -mx-2' : ''
                    }`}
                  >
                    <Link
                      to={`/article/${art.slug}`}
                      className="w-20 aspect-[16/10] bg-ink overflow-hidden shrink-0 mt-0.5"
                    >
                      <EditorialImage
                        src={art.featuredImage}
                        alt={art.title}
                        categorySlug={art.category?.slug || 'india'}
                        className="w-full h-full object-cover"
                      />
                    </Link>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2 text-[11px] uppercase tracking-wider">
                        <span className="inline-flex items-center gap-1 text-[#1970D8] font-semibold">
                          <MapPin className="w-3 h-3 shrink-0" />
                          {art.location?.city || art.location?.state || art.location?.country}
                        </span>
                        <span className="text-[var(--rr-text-muted)]">
                          {formatRelativeTime(art.publishedAt, lang)}
                        </span>
                      </div>

                      <Link
                        to={`/article/${art.slug}`}
                        className="font-serif text-sm font-bold hover:underline block mt-1 leading-snug line-clamp-2"
                      >
                        {art.title}
                      </Link>

                      {viewMode === 'split' && (
                        <button
                          type="button"
                          onClick={() => handleFocusOnMap(art)}
                          className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-brand text-[var(--rr-text-muted)] hover:text-[#1970D8]"
                        >
                          <Crosshair className="w-3 h-3" /> Locate on map
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
