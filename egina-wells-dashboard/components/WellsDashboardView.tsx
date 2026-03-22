"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import ArrowIcon from "@/components/ArrowIcon";
import ArrowIconLeft from "@/components/ArrowIconLeft";
import NotesFromHenry from "@/components/NotesFromHenry";
import { STATUS_COLORS } from "@/lib/constants";
import { trackClientError, trackEvent } from "@/lib/telemetry";
import type { WellSummary } from "@/lib/well-summary";
import styles from "./WellsDashboardView.module.css";

const WellOverlay = dynamic(() => import("@/components/WellOverlay"), {
  ssr: false,
});

const VIEW_LABELS: Record<string, string> = {
  "/production-kpi": "Production KPI View",
  "/well-health": "Well Health View",
  "/well-integrity": "Well Integrity View",
};

interface MetricConfig {
  label: string;
  key: keyof WellSummary;
}

interface WellsDashboardViewProps {
  title: string;
  metrics: MetricConfig[];
  initialWells?: WellSummary[];
  initialError?: string | null;
  prevHref?: string;
  nextHref?: string;
}

const SKELETON_COUNT = 9;

const WellCard: React.FC<{
  well: WellSummary;
  metrics: MetricConfig[];
  onOpen: () => void;
}> = ({ well, metrics, onOpen }) => (
  <button
    type="button"
    className={styles.wellCard}
    onClick={onOpen}
    aria-label={`Open details for well W${String(well.id).padStart(3, "0")}`}
  >
    <div className={styles.wellHeader}>{`W${String(well.id).padStart(3, "0")}`}</div>
    <div className={styles.metrics}>
      {metrics.map((metric) => (
        <div key={metric.label} className={styles.metricRow}>
          <span className={styles.metricLabel}>{metric.label}</span>
          <div
            className={styles.metricBar}
            style={{
              backgroundColor:
                typeof well[metric.key] === "string"
                  ? (well[metric.key] as string)
                  : STATUS_COLORS.neutral,
            }}
          />
        </div>
      ))}
    </div>
  </button>
);

const WellsDashboardView: React.FC<WellsDashboardViewProps> = ({
  title,
  metrics,
  initialWells,
  initialError,
  prevHref,
  nextHref,
}) => {
  const router = useRouter();
  const [wells, setWells] = useState<WellSummary[]>(initialWells ?? []);
  const [selectedWell, setSelectedWell] = useState<number | null>(null);
  const [loading, setLoading] = useState(!initialWells && !initialError);
  const [error, setError] = useState<string | null>(initialError ?? null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isNavigating, setIsNavigating] = useState(false);
  const [showIntroDialog, setShowIntroDialog] = useState(true);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/wells");
      if (!res.ok) {
        throw new Error("Could not load wells. Please try again.");
      }

      const data: WellSummary[] = await res.json();
      setWells(data);
      trackEvent("wells_loaded", { view: title, count: data.length });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not load wells.";
      setError(message);
      setWells([]);
      trackClientError("wells.fetch", err, { view: title });
    } finally {
      setLoading(false);
    }
  }, [title]);

  useEffect(() => {
    if (initialWells || initialError) {
      return;
    }

    fetchData();
  }, [fetchData, initialError, initialWells]);

  const visibleWells = useMemo(() => wells, [wells]);

  const navigateWithToast = useCallback(
    (href: string, label: string) => {
      if (isNavigating) return;

      setIsNavigating(true);
      const targetView = VIEW_LABELS[href] ?? label;
      setToastMessage(`Switching to ${targetView}...`);
      trackEvent("view_switch_started", { from: title, to: href });

      window.setTimeout(() => {
        router.push(href);
      }, 130);
    },
    [isNavigating, router, title],
  );

  return (
    <div className={styles.container}>
      <NotesFromHenry
        isVisible={showIntroDialog}
        onDismiss={() => setShowIntroDialog(false)}
      />

      <header className={`${styles.header} ${showIntroDialog ? styles.blurred : ""}`}>
        <h1 className={styles.heading}>{title}</h1>
        <p className={styles.subtitle}>Select a well card to view deeper performance context.</p>
      </header>

  <div className={`${styles.contentArea} ${showIntroDialog ? styles.blurred : ""}`}>
        <section className={styles.legend} aria-label="Metric legend and definitions">
          <span className={styles.legendItem}>
            <span className={styles.legendDot} style={{ backgroundColor: STATUS_COLORS.good }} />
            Good
          </span>
          <span className={styles.legendItem}>
            <span className={styles.legendDot} style={{ backgroundColor: STATUS_COLORS.warning }} />
            Warning
          </span>
          <span className={styles.legendItem}>
            <span className={styles.legendDot} style={{ backgroundColor: STATUS_COLORS.critical }} />
            Critical
          </span>
        </section>

        {loading && (
          <div className={styles.gridWrap}>
            <div className={styles.grid} aria-label="Loading wells">
              {Array.from({ length: SKELETON_COUNT }).map((_, index) => (
                <div key={index} className={styles.skeletonCard} />
              ))}
            </div>
          </div>
        )}

        {!loading && error && (
          <div className={styles.stateBox} role="alert">
            <p>{error}</p>
            <button type="button" className={styles.retryButton} onClick={fetchData}>
              Retry
            </button>
          </div>
        )}

        {!loading && !error && visibleWells.length === 0 && (
          <div className={styles.stateBox}>
            <p>No wells found.</p>
          </div>
        )}

        {!loading && !error && visibleWells.length > 0 && (
          <div className={styles.gridWrap}>
            <div className={styles.grid}>
              {visibleWells.map((well) => (
                <WellCard
                  key={`${title}-${well.id}`}
                  well={well}
                  metrics={metrics}
                  onOpen={() => {
                    setSelectedWell(well.id);
                    trackEvent("well_opened", { view: title, wellId: well.id });
                  }}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {selectedWell !== null && (
        <WellOverlay
          wellId={selectedWell}
          onClose={() => {
            setSelectedWell(null);
            trackEvent("well_overlay_closed", { view: title });
          }}
        />
      )}

      {toastMessage && <div className={styles.toast}>{toastMessage}</div>}

      {prevHref && (
        <button
          type="button"
          className={styles.floatingButtonLeft}
          aria-label="Go to previous view"
          onClick={() => navigateWithToast(prevHref, "previous view")}
          disabled={isNavigating}
        >
          <ArrowIconLeft className={styles.icon} />
        </button>
      )}

      {nextHref && (
        <button
          type="button"
          className={styles.floatingButton}
          aria-label="Go to next view"
          onClick={() => navigateWithToast(nextHref, "next view")}
          disabled={isNavigating}
        >
          <ArrowIcon className={styles.icon} />
        </button>
      )}
    </div>
  );
};

export default WellsDashboardView;
