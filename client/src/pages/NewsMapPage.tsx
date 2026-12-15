import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import L from 'leaflet';
import { List, Map as MapIcon, MapPin, ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { apiFetch } from '@/services/api';
import { Article, Category } from '@/types';
import { getCategoryLabel } from '@/utils/format';
import { SeoHead } from '@/components/common/SeoHead';

const REGIONS = [
  { label: 'All Locations', country: '', state: '', center: [22.9734, 78.6569] as [number, number], zoom: 4 },
  { label: 'India', country: 'India', state: '', center: [22.9734, 78.6569] as [number, number], zoom: 5 },
  { label: 'Madhya Pradesh', country: 'India', state: 'Madhya Pradesh', center: [23.2599, 77.4126] as [number, number], zoom: 7 },
  { label: 'Delhi NCR', country: 'India', state: 'Delhi', center: [28.6139, 77.209] as [number, number], zoom: 8 },
  { label: 'Maharashtra', country: 'India', state: 'Maharashtra', center: [19.076, 72.8777] as [number, number], zoom: 7 },
  { label: 'Karnataka', country: 'India', state: 'Karnataka', center: [12.9716, 77.5946] as [number, number], zoom: 7 },
  { label: 'Global Hubs', country: '', state: '', center: [25, 40] as [number, number], zoom: 2 },
];

export function NewsMapPage() {
  const { i18n } = useTranslation();
  const lang = i18n.language === 'hi' ? 'hi' : 'en';
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  const [regionIdx, setRegionIdx] = useState(0);
  const [category, setCategory] = useState('');
  const [selectedArticle, setSelectedArticle] = useState<Article | null>(null);
  const [viewMode, setViewMode] = useState<'split' | 'list'>('split');

  const region = REGIONS[regionIdx];

  const { data: catData } = useQuery({
    queryKey: ['categories'],
    queryFn: () => apiFetch<{ items: Category[] }>('/categories'),
  });

  const { data, isLoading } = useQuery({
    queryKey: ['news-map', region.country, region.state, category, lang],
    queryFn: () => {
      const qs = new URLSearchParams({ language: lang });
      if (region.country) qs.set('country', region.country);
      if (region.state) qs.set('state', region.state);
      if (category) qs.set('category', category);
      return apiFetch<{ items: Article[] }>(`/news/map?${qs.toString()}`);
    },
  });

  const articles = useMemo(() => data?.items || [], [data]);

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

    articles.forEach((art) => {
      if (art.location?.lat == null || art.location?.lng == null) return;
      const marker = L.circleMarker([art.location.lat, art.location.lng], {
        radius: 8,
        fillColor: '#C42026',
        color: '#FFFFFF',
        weight: 2,
        opacity: 1,
        fillOpacity: 0.9,
      });
      marker.bindTooltip(`${art.location.city || art.location.state}: ${art.title}`, {
        direction: 'top',
      });
      marker.on('click', () => setSelectedArticle(art));
      marker.addTo(group);
    });
  }, [articles, region]);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <SeoHead
        title="Interactive News Map — RASHTRAREPORT"
        description="Explore verified regional reporting across India and global bureaus."
        canonicalPath="/explore/map"
      />

      <header className="border-b-2 border-[var(--rr-border-strong)] pb-5 mb-6 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-brand uppercase tracking-[0.18em] text-crimson font-semibold">
            Geographic Coverage
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold mt-1">
            Interactive News Map
          </h1>
          <p className="text-sm text-[var(--rr-text-muted)] mt-1">
            Displaying only published reports with verified geographic metadata in the database.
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
            {catData?.items.map((c) => (
              <option key={c._id} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setViewMode((v) => (v === 'split' ? 'list' : 'split'))}
            className="inline-flex items-center gap-1.5 px-3 py-2 border border-[var(--rr-border)] bg-[var(--rr-surface)] text-xs font-medium hover:border-crimson"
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {viewMode === 'split' && (
          <div className="lg:col-span-7 space-y-4">
            <div
              ref={mapContainerRef}
              className="w-full h-[380px] sm:h-[480px] border border-[var(--rr-border)] z-0 bg-[var(--rr-surface-muted)]"
              aria-label="Interactive news map"
            />
            {selectedArticle && (
              <div className="border border-crimson bg-[var(--rr-surface)] p-5">
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="font-brand uppercase tracking-wider text-crimson font-semibold">
                    {getCategoryLabel(selectedArticle.category, lang)} •{' '}
                    {selectedArticle.location?.city}, {selectedArticle.location?.state || selectedArticle.location?.country}
                  </span>
                </div>
                <h2 className="font-serif text-xl font-bold">{selectedArticle.title}</h2>
                <p className="text-sm text-[var(--rr-text-muted)] mt-2">{selectedArticle.summary}</p>
                <Link
                  to={`/article/${selectedArticle.slug}`}
                  className="mt-3 inline-flex items-center gap-1.5 text-xs font-brand uppercase tracking-wider text-crimson font-semibold hover:underline"
                >
                  Read Full Report <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}
          </div>
        )}

        <div className={viewMode === 'split' ? 'lg:col-span-5' : 'lg:col-span-12'}>
          <div className="border border-[var(--rr-border)] bg-[var(--rr-surface)] p-4 max-h-[560px] overflow-y-auto">
            <h2 className="font-brand text-xs uppercase tracking-[0.18em] text-[var(--rr-text-muted)] pb-3 border-b border-[var(--rr-border)]">
              Regional Dispatches ({articles.length})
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
                  <li key={art._id} className="py-3.5">
                    <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-crimson font-semibold">
                      <MapPin className="w-3 h-3" />
                      <span>
                        {art.location?.city || art.location?.state || art.location?.country}
                      </span>
                    </div>
                    <Link
                      to={`/article/${art.slug}`}
                      className="font-serif text-base font-semibold hover:text-crimson block mt-1"
                    >
                      {art.title}
                    </Link>
                    <p className="text-xs text-[var(--rr-text-muted)] mt-1 line-clamp-2">
                      {art.summary}
                    </p>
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
