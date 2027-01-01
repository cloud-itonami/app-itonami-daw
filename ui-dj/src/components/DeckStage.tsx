import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  COORDINATE_SYSTEM,
  Deck,
  OrbitView,
  OrthographicView,
  type DeckProps,
  type Layer,
  type View,
} from "@deck.gl/core";
import { ColumnLayer, LineLayer, PathLayer, ScatterplotLayer, TextLayer } from "@deck.gl/layers";
import {
  CAMELOT_WHEEL,
  camelotCompatibility,
  compatibleCamelotCodes,
  equalPowerGains,
  keyToCamelot,
  type FeatureSnapshot,
} from "../audio/dsp";
import type { LocalOntologyRecord, LocalStoreSnapshot } from "../osdk/localClient";

export type StageMode = "acoustic" | "harmonic" | "ontology";

export interface DeckStageProps {
  readonly mode: StageMode;
  readonly onModeChange: (mode: StageMode) => void;
  readonly snapshot: FeatureSnapshot;
  readonly trajectory: readonly { readonly centroidNorm: number; readonly rms: number }[];
  readonly beatPhase: number;
  readonly crossfade: number;
  readonly filterHz: number;
  readonly listening: boolean;
  readonly deckBPlaying: boolean;
  readonly proposedKey: string | null;
  readonly preferredCamelotKeys?: readonly string[];
  readonly keyHistory: readonly string[];
  readonly storeSnapshot: LocalStoreSnapshot;
  readonly selectedRecordId: string | null;
  readonly onSelectRecord: (record: LocalOntologyRecord) => void;
}

interface GraphNode {
  readonly id: string;
  readonly label: string;
  readonly sub: string;
  readonly type: string;
  readonly position: [number, number, number];
  readonly color: [number, number, number, number];
  readonly record: LocalOntologyRecord | null;
}

interface GraphEdge {
  readonly source: [number, number, number];
  readonly target: [number, number, number];
  readonly color: [number, number, number, number];
}

function camelotPos(num: number, radius: number): [number, number, number] {
  const angle = ((num % 12) / 12) * Math.PI * 2 - Math.PI / 2;
  return [Math.cos(angle) * radius, Math.sin(angle) * radius, 0];
}

function buildOntologyGraph(store: LocalStoreSnapshot): {
  nodes: GraphNode[];
  edges: GraphEdge[];
  headers: { position: [number, number, number]; text: string }[];
} {
  const nodes: GraphNode[] = [];
  const edges: GraphEdge[] = [];
  const posById = new Map<string, [number, number, number]>();

  const proposals = store.recordsByType.GenerationProposal.slice(0, 6);
  const allSnapshots = store.recordsByType.AudioFeatureSnapshot;
  const snapById = new Map(allSnapshots.map((s) => [s.__primaryKey, s]));
  const selectedSnapshots: LocalOntologyRecord[] = [];
  const seenSnap = new Set<string>();
  for (const prop of proposals) {
    const refId = String(prop.featureSnapshotId ?? "");
    const ref = snapById.get(refId);
    if (ref && !seenSnap.has(ref.__primaryKey) && selectedSnapshots.length < 6) {
      selectedSnapshots.push(ref);
      seenSnap.add(ref.__primaryKey);
    }
  }
  for (const snap of allSnapshots) {
    if (selectedSnapshots.length >= 6) break;
    if (!seenSnap.has(snap.__primaryKey)) {
      selectedSnapshots.push(snap);
      seenSnap.add(snap.__primaryKey);
    }
  }

  const columns: ReadonlyArray<{
    title: string;
    x: number;
    items: readonly LocalOntologyRecord[];
    color: [number, number, number, number];
    placeholder: string;
    linkKey?: string;
  }> = [
    {
      title: "SESSION",
      x: -265,
      items: store.recordsByType.ListeningSession.slice(0, 4),
      color: [245, 158, 11, 235],
      placeholder: "ListeningSession (idle)",
    },
    {
      title: "SNAPSHOTS",
      x: -90,
      items: selectedSnapshots.slice(0, 4),
      color: [56, 189, 248, 235],
      placeholder: "AudioFeatureSnapshot",
      linkKey: "listeningSessionId",
    },
    {
      title: "PROPOSALS",
      x: 90,
      items: proposals,
      color: [52, 211, 153, 235],
      placeholder: "GenerationProposal",
      linkKey: "featureSnapshotId",
    },
    {
      title: "TRANSITIONS",
      x: 265,
      items: store.recordsByType.DeckTransitionPlan.slice(0, 6),
      color: [167, 139, 250, 235],
      placeholder: "DeckTransitionPlan",
      linkKey: "proposalId",
    },
  ];

  const headers = columns.map((c) => ({
    position: [c.x, -104, 0] as [number, number, number],
    text: `${c.title} (${c.items.length})`,
  }));

  for (const col of columns) {
    if (col.items.length === 0) {
      nodes.push({
        id: `empty-${col.title}`,
        label: col.placeholder,
        sub: "awaiting action",
        type: col.title,
        position: [col.x, 0, 0],
        color: [col.color[0], col.color[1], col.color[2], 90],
        record: null,
      });
      continue;
    }
    const count = col.items.length;
    const spacing = Math.min(48, Math.max(36, 196 / Math.max(1, count)));
    const startY = -((count - 1) * spacing) / 2;

    col.items.forEach((rec, idx) => {
      const pos: [number, number, number] = [col.x, startY + idx * spacing, 0];
      const pk = rec.__primaryKey;
      posById.set(pk, pos);
      const shortPk = pk.length > 16 ? `${pk.slice(0, 14)}…` : pk;
      const sub =
        col.title === "SNAPSHOTS"
          ? `${rec.estimatedBpm ?? "—"} BPM`
          : col.title === "PROPOSALS"
            ? rec.stylePresetId
              ? `${String(rec.stylePresetId).slice(0, 12)} · ${String(rec.section ?? "")}`
              : `${rec.model ?? "musicgen"}`
            : col.title === "TRANSITIONS"
              ? `x${Number(rec.playbackRate ?? 1).toFixed(2)}`
              : `${rec.sourceMode ?? "room"}`;

      nodes.push({
        id: pk,
        label: shortPk,
        sub: String(sub),
        type: rec.__apiName,
        position: pos,
        color: col.color,
        record: rec,
      });

      if (col.linkKey) {
        const parentId = String(rec[col.linkKey] ?? "");
        const parentPos = posById.get(parentId);
        if (parentPos) {
          edges.push({
            source: parentPos,
            target: pos,
            color: [col.color[0], col.color[1], col.color[2], 140],
          });
        }
      }
    });
  }

  return { nodes, edges, headers };
}

export function DeckStage(props: DeckStageProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const propsRef = useRef(props);
  const [rendererLabel, setRendererLabel] = useState<"deck.gl" | "canvas-2d" | "init">("init");
  const sizeRef = useRef({ width: 1000, height: 365 });
  const refreshRef = useRef<() => void>(() => {});

  useLayoutEffect(() => {
    propsRef.current = props;
    refreshRef.current();
  });

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    let live = true;
    let deck: Deck<View[]> | null = null;
    let observer: ResizeObserver | null = null;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      sizeRef.current = {
        width: Math.max(320, Math.round(rect.width)),
        height: Math.max(220, Math.round(rect.height)),
      };
    };
    updateSize();

    const makeCanvas = () => {
      const c = document.createElement("canvas");
      el.replaceChildren(c);
      return c;
    };

    const startFallback2D = () => {
      if (!live) return;
      if (deck) {
        deck.finalize();
        deck = null;
      }
      const c = makeCanvas();
      const ctx = c.getContext("2d");
      if (!ctx) return;
      el.dataset.renderer = "canvas-2d";
      setRendererLabel("canvas-2d");
      refreshRef.current = () => {
        const { width, height } = sizeRef.current;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        c.width = width * dpr;
        c.height = height * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.fillStyle = "#070b12";
        ctx.fillRect(0, 0, width, height);
        ctx.fillStyle = "#94a3b8";
        ctx.font = "12px ui-monospace, monospace";
        ctx.fillText(
          `2D Fallback (${propsRef.current.mode}) — WebGL2 unavailable in this browser`,
          16,
          height / 2,
        );
      };
      refreshRef.current();
    };

    const buildDeckProps = (): DeckProps<View[]> => {
      const p = propsRef.current;
      const { width, height } = sizeRef.current;
      const gains = equalPowerGains(p.crossfade);

      if (p.mode === "acoustic") {
        const spec = p.snapshot.spectrum32;
        const cols = spec.map((val, i) => ({
          idx: i,
          position: [(i - 15.5) * 1.12, -2, 0] as [number, number, number],
          elevation: Math.max(0.45, Math.pow(val, 0.6) * 16 + (p.listening ? 0.6 : 0.2)),
          norm: i / 31,
          val,
        }));

        const trailPath = p.trajectory.map((pt, i) => {
          const x = (i / Math.max(1, p.trajectory.length - 1)) * 34 - 17;
          const y = 6.5 - pt.centroidNorm * 6;
          const z = 0.6 + pt.rms * 16;
          return [x, y, z] as [number, number, number];
        });

        const beatPulse = Math.max(0, 1 - p.beatPhase);
        const auraData = [
          {
            position: [-9, 4.5, 0.1] as [number, number, number],
            radius: 2.2 + gains.deckA * 4.5 + p.snapshot.rmsLinear * 6,
            color: [56, 189, 248, Math.round(55 + gains.deckA * 125)] as [number, number, number, number],
          },
          {
            position: [9, 4.5, 0.1] as [number, number, number],
            radius: 2.2 + gains.deckB * 4.5 + (p.deckBPlaying ? 2.2 : 0),
            color: [52, 211, 153, Math.round(55 + gains.deckB * 125)] as [number, number, number, number],
          },
        ];

        const ringData = [0, 1, 2].map((k) => {
          const phase = (p.beatPhase + k * 0.33) % 1;
          return {
            position: [0, 1, 0.05] as [number, number, number],
            radius: 3 + phase * 16,
            alpha: Math.round((1 - phase) * (p.listening ? 140 : 65)),
          };
        });

        const gridLines: { s: [number, number, number]; t: [number, number, number] }[] = [];
        for (let g = -18; g <= 18; g += 3) {
          gridLines.push({ s: [g, -10, 0], t: [g, 10, 0] });
        }
        for (let g = -9; g <= 9; g += 3) {
          gridLines.push({ s: [-18, g, 0], t: [18, g, 0] });
        }

        const layers: Layer[] = [
          new LineLayer({
            id: "acoustic-grid",
            coordinateSystem: COORDINATE_SYSTEM.CARTESIAN,
            data: gridLines,
            getSourcePosition: (d) => d.s,
            getTargetPosition: (d) => d.t,
            getColor: [30, 41, 59, 170],
            getWidth: 1,
          }),
          new ScatterplotLayer({
            id: "beat-rings",
            coordinateSystem: COORDINATE_SYSTEM.CARTESIAN,
            data: ringData,
            getPosition: (d) => d.position,
            getRadius: (d) => d.radius,
            filled: false,
            stroked: true,
            lineWidthMinPixels: 1.5,
            getLineColor: (d) => [56, 189, 248, d.alpha],
            radiusUnits: "common",
          }),
          new ScatterplotLayer({
            id: "deck-auras",
            coordinateSystem: COORDINATE_SYSTEM.CARTESIAN,
            data: auraData,
            getPosition: (d) => d.position,
            getRadius: (d) => d.radius,
            filled: true,
            stroked: true,
            lineWidthMinPixels: 2,
            getFillColor: (d) => [d.color[0], d.color[1], d.color[2], Math.round(d.color[3] * 0.4)],
            getLineColor: (d) => d.color,
            radiusUnits: "common",
          }),
          new ColumnLayer({
            id: "fft-columns",
            coordinateSystem: COORDINATE_SYSTEM.CARTESIAN,
            data: cols,
            diskResolution: 8,
            radius: 0.4,
            extruded: true,
            elevationScale: 1,
            getPosition: (d) => d.position,
            getElevation: (d) => d.elevation,
            getFillColor: (d) => {
              const r = Math.round(56 + d.norm * 40 - gains.deckB * 18);
              const g = Math.round(189 + d.val * 55 + gains.deckB * 22);
              const b = Math.round(248 - d.norm * 100 - gains.deckB * 85);
              return [Math.max(20, r), Math.min(255, g), Math.max(80, b), 235];
            },
            updateTriggers: {
              getElevation: [p.snapshot.observedAt, p.listening],
              getFillColor: [p.crossfade, p.snapshot.observedAt],
            },
          }),
          ...(trailPath.length >= 2
            ? [
                new PathLayer({
                  id: "centroid-ribbon",
                  coordinateSystem: COORDINATE_SYSTEM.CARTESIAN,
                  data: [{ path: trailPath }],
                  getPath: (d) => d.path,
                  getColor: [245, 158, 11, 225],
                  getWidth: 2.5,
                  widthUnits: "pixels",
                }),
              ]
            : []),
          new TextLayer({
            id: "acoustic-labels",
            coordinateSystem: COORDINATE_SYSTEM.CARTESIAN,
            data: [
              {
                position: [-9, 4.5, 1.2 + beatPulse * 0.4],
                text: `DECK A · ${Math.round(gains.deckA * 100)}%`,
                color: [56, 189, 248, 255] as [number, number, number, number],
              },
              {
                position: [9, 4.5, 1.2 + (p.deckBPlaying ? beatPulse * 0.4 : 0)],
                text: `DECK B · ${Math.round(gains.deckB * 100)}%`,
                color: [52, 211, 153, 255] as [number, number, number, number],
              },
              {
                position: [0, -5.2, 0.5],
                text: `LPF ${p.filterHz >= 1000 ? `${(p.filterHz / 1000).toFixed(1)}kHz` : `${p.filterHz}Hz`}`,
                color: [245, 158, 11, 230] as [number, number, number, number],
              },
            ],
            getPosition: (d) => d.position,
            getText: (d) => d.text,
            getColor: (d) => d.color,
            getSize: 12,
            fontFamily: "ui-monospace, Menlo, monospace",
            fontWeight: "bold",
            characterSet: "auto",
            parameters: { depthWriteEnabled: false, depthCompare: "always" },
          }),
        ];

        const zoom = Math.log2(Math.max(12, Math.min(28, width / 40)));
        return {
          width,
          height,
          views: [new OrbitView({ id: "orbit", orbitAxis: "Z" })],
          viewState: {
            orbit: {
              target: [0, 0, 3.0] as [number, number, number],
              rotationX: 58,
              rotationOrbit: -14 + Math.sin(p.beatPhase * Math.PI * 2) * (p.listening ? 1.5 : 0),
              zoom,
            },
          } as unknown as DeckProps<View[]>["viewState"],
          controller: false,
          layers,
        };
      }

      if (p.mode === "harmonic") {
        const deckAEntry = keyToCamelot(p.snapshot.key);
        const deckBEntry = keyToCamelot(p.proposedKey);
        const preferred = new Set(p.preferredCamelotKeys ?? []);
        const compat = new Set(deckAEntry ? compatibleCamelotCodes(deckAEntry.code) : []);
        const outerR = 148;
        const innerR = 96;

        const keyNodes = CAMELOT_WHEEL.map((entry) => {
          const radius = entry.letter === "B" ? outerR : innerR;
          const pos = camelotPos(entry.number, radius);
          const isA = deckAEntry?.code === entry.code;
          const isB = deckBEntry?.code === entry.code;
          const isPreferred = preferred.has(entry.code);
          const isCompat = compat.has(entry.code);
          const fill: [number, number, number, number] = isA
            ? [56, 189, 248, 250]
            : isB
              ? [52, 211, 153, 240]
              : isCompat
                ? [245, 158, 11, 195]
                : isPreferred
                  ? [139, 92, 246, 165]
                  : [30, 41, 59, 210];
          const stroke: [number, number, number, number] = isA
            ? [248, 250, 252, 255]
            : isB
              ? [167, 243, 208, 255]
              : isPreferred
                ? [196, 181, 253, 255]
                : isCompat
                  ? [245, 158, 11, 255]
                  : [71, 85, 105, 180];
          return {
            ...entry,
            position: pos,
            radius: isA || isB ? 21 : 17,
            fill,
            stroke,
          };
        });

        const compatLines: GraphEdge[] = [];
        if (deckAEntry) {
          const posA = camelotPos(deckAEntry.number, deckAEntry.letter === "B" ? outerR : innerR);
          for (const code of compat) {
            if (code === deckAEntry.code) continue;
            const target = keyNodes.find((k) => k.code === code);
            if (target) {
              compatLines.push({
                source: posA,
                target: target.position,
                color: [245, 158, 11, 150],
              });
            }
          }
          if (deckBEntry && deckBEntry.code !== deckAEntry.code) {
            const posB = camelotPos(deckBEntry.number, deckBEntry.letter === "B" ? outerR : innerR);
            const rel = camelotCompatibility(deckAEntry.code, deckBEntry.code);
            compatLines.push({
              source: posA,
              target: posB,
              color:
                rel === "same" || rel === "adjacent" || rel === "relative"
                  ? [52, 211, 153, 240]
                  : [248, 113, 113, 210],
            });
          }
        }

        const historyLines: GraphEdge[] = [];
        for (let i = 1; i < p.keyHistory.length; i++) {
          const ea = keyToCamelot(p.keyHistory[i - 1]);
          const eb = keyToCamelot(p.keyHistory[i]);
          if (ea && eb && ea.code !== eb.code) {
            historyLines.push({
              source: camelotPos(ea.number, ea.letter === "B" ? outerR : innerR),
              target: camelotPos(eb.number, eb.letter === "B" ? outerR : innerR),
              color: [56, 189, 248, 110],
            });
          }
        }

        const layers: Layer[] = [
          new ScatterplotLayer({
            id: "camelot-rings",
            coordinateSystem: COORDINATE_SYSTEM.CARTESIAN,
            data: [{ r: outerR }, { r: innerR }],
            getPosition: [0, 0, 0],
            getRadius: (d) => d.r,
            filled: false,
            stroked: true,
            lineWidthMinPixels: 1.5,
            getLineColor: [51, 65, 85, 170],
            radiusUnits: "common",
          }),
          new LineLayer({
            id: "camelot-history",
            coordinateSystem: COORDINATE_SYSTEM.CARTESIAN,
            data: historyLines,
            getSourcePosition: (d) => d.source,
            getTargetPosition: (d) => d.target,
            getColor: (d) => d.color,
            getWidth: 2,
          }),
          new LineLayer({
            id: "camelot-compat",
            coordinateSystem: COORDINATE_SYSTEM.CARTESIAN,
            data: compatLines,
            getSourcePosition: (d) => d.source,
            getTargetPosition: (d) => d.target,
            getColor: (d) => d.color,
            getWidth: 3,
          }),
          ...(deckBEntry
            ? [
                new ScatterplotLayer({
                  id: "camelot-deckb-halo",
                  coordinateSystem: COORDINATE_SYSTEM.CARTESIAN,
                  data: [
                    {
                      position: camelotPos(
                        deckBEntry.number,
                        deckBEntry.letter === "B" ? outerR : innerR,
                      ),
                    },
                  ],
                  getPosition: (d) => d.position,
                  getRadius: 25,
                  filled: false,
                  stroked: true,
                  lineWidthMinPixels: 3,
                  getLineColor: [52, 211, 153, 255],
                  radiusUnits: "common",
                }),
              ]
            : []),
          new ScatterplotLayer({
            id: "camelot-nodes",
            coordinateSystem: COORDINATE_SYSTEM.CARTESIAN,
            data: keyNodes,
            getPosition: (d) => d.position,
            getRadius: (d) => d.radius,
            getFillColor: (d) => d.fill,
            getLineColor: (d) => d.stroke,
            stroked: true,
            lineWidthMinPixels: 2,
            radiusUnits: "common",
          }),
          new TextLayer({
            id: "camelot-codes",
            coordinateSystem: COORDINATE_SYSTEM.CARTESIAN,
            data: keyNodes,
            getPosition: (d) => [d.position[0], d.position[1] - 5, 0],
            getText: (d) => d.code,
            getColor: [248, 250, 252, 255],
            getSize: 12,
            fontFamily: "ui-monospace, Menlo, monospace",
            fontWeight: "bold",
            characterSet: "auto",
            parameters: { depthWriteEnabled: false, depthCompare: "always" },
          }),
          new TextLayer({
            id: "camelot-names",
            coordinateSystem: COORDINATE_SYSTEM.CARTESIAN,
            data: keyNodes,
            getPosition: (d) => [d.position[0], d.position[1] + 7, 0],
            getText: (d) => d.shortLabel,
            getColor: [226, 232, 240, 225],
            getSize: 9,
            fontFamily: "ui-monospace, Menlo, monospace",
            characterSet: "auto",
            parameters: { depthWriteEnabled: false, depthCompare: "always" },
          }),
          new TextLayer({
            id: "camelot-center",
            coordinateSystem: COORDINATE_SYSTEM.CARTESIAN,
            data: [
              {
                position: [0, -8, 0] as [number, number, number],
                text: deckAEntry ? `A: ${deckAEntry.code} ${deckAEntry.shortLabel}` : "A: UNMEASURED",
                color: [56, 189, 248, 255] as [number, number, number, number],
              },
              {
                position: [0, 10, 0] as [number, number, number],
                text: deckBEntry ? `B: ${deckBEntry.code} ${deckBEntry.shortLabel}` : "B: OPEN",
                color: [52, 211, 153, 255] as [number, number, number, number],
              },
            ],
            getPosition: (d) => d.position,
            getText: (d) => d.text,
            getColor: (d) => d.color,
            getSize: 12,
            fontFamily: "ui-monospace, Menlo, monospace",
            fontWeight: "bold",
            characterSet: "auto",
            parameters: { depthWriteEnabled: false, depthCompare: "always" },
          }),
        ];

        const zoom = Math.log2(Math.max(0.45, Math.min(width, height) / 370));
        return {
          width,
          height,
          views: [new OrthographicView({ id: "ortho" })],
          viewState: {
            ortho: { target: [0, 0, 0] as [number, number, number], zoom },
          } as unknown as DeckProps<View[]>["viewState"],
          controller: false,
          layers,
        };
      }

      // Ontology Graph mode
      const { nodes, edges, headers } = buildOntologyGraph(p.storeSnapshot);
      const layers: Layer[] = [
        new LineLayer({
          id: "ont-edges",
          coordinateSystem: COORDINATE_SYSTEM.CARTESIAN,
          data: edges,
          getSourcePosition: (d) => d.source,
          getTargetPosition: (d) => d.target,
          getColor: (d) => d.color,
          getWidth: 2,
        }),
        new ScatterplotLayer<GraphNode>({
          id: "ont-nodes",
          coordinateSystem: COORDINATE_SYSTEM.CARTESIAN,
          data: nodes,
          pickable: true,
          getPosition: (d) => d.position,
          getRadius: (d) => (d.id === p.selectedRecordId ? 16 : d.record ? 12 : 10),
          getFillColor: (d) =>
            d.id === p.selectedRecordId ? [248, 250, 252, 240] : d.color,
          getLineColor: (d) => (d.id === p.selectedRecordId ? [56, 189, 248, 255] : [15, 23, 42, 255]),
          stroked: true,
          lineWidthMinPixels: 2,
          radiusUnits: "common",
          onClick: (info) => {
            if (info.object?.record) {
              propsRef.current.onSelectRecord(info.object.record);
            }
          },
        }),
        new TextLayer({
          id: "ont-headers",
          coordinateSystem: COORDINATE_SYSTEM.CARTESIAN,
          data: headers,
          getPosition: (d) => d.position,
          getText: (d) => d.text,
          getColor: [148, 163, 184, 240],
          getSize: 11,
          fontFamily: "ui-monospace, Menlo, monospace",
          fontWeight: "bold",
          characterSet: "auto",
          parameters: { depthWriteEnabled: false, depthCompare: "always" },
        }),
        new TextLayer<GraphNode>({
          id: "ont-labels",
          coordinateSystem: COORDINATE_SYSTEM.CARTESIAN,
          data: nodes,
          getPosition: (d) => [d.position[0], d.position[1] + 22, 0],
          getText: (d) => `${d.label}\n${d.sub}`,
          getColor: [226, 232, 240, 235],
          getSize: 9.5,
          fontFamily: "ui-monospace, Menlo, monospace",
          characterSet: "auto",
          parameters: { depthWriteEnabled: false, depthCompare: "always" },
        }),
      ];

      const zoom = Math.log2(Math.max(0.45, Math.min(width / 740, height / 325)));
      return {
        width,
        height,
        views: [new OrthographicView({ id: "ortho" })],
        viewState: {
          ortho: { target: [0, 0, 0] as [number, number, number], zoom },
        } as unknown as DeckProps<View[]>["viewState"],
        controller: false,
        layers,
      };
    };

    try {
      if (!window.WebGL2RenderingContext) {
        startFallback2D();
        return;
      }
      const canvas = makeCanvas();
      const { width, height } = sizeRef.current;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);

      const gl = canvas.getContext("webgl2", {
        alpha: true,
        antialias: true,
        preserveDrawingBuffer: true,
      });
      if (!gl) {
        startFallback2D();
        return;
      }
      canvas.addEventListener("webglcontextlost", startFallback2D, { once: true });

      deck = new Deck<View[]>({
        canvas,
        gl,
        useDevicePixels: dpr,
        ...buildDeckProps(),
      });
      el.dataset.renderer = "deck.gl";
      setRendererLabel("deck.gl");

      refreshRef.current = () => {
        if (!live || !deck) return;
        const { width: w, height: h } = sizeRef.current;
        const curDpr = Math.min(window.devicePixelRatio || 1, 2);
        if (canvas.width !== Math.round(w * curDpr) || canvas.height !== Math.round(h * curDpr)) {
          canvas.width = Math.round(w * curDpr);
          canvas.height = Math.round(h * curDpr);
        }
        deck.setProps(buildDeckProps());
      };

      observer = new ResizeObserver(() => {
        updateSize();
        refreshRef.current();
      });
      observer.observe(el);
    } catch {
      startFallback2D();
    }

    return () => {
      live = false;
      observer?.disconnect();
      if (deck) {
        deck.finalize();
        deck = null;
      }
    };
  }, []);

  const deckAEntry = keyToCamelot(props.snapshot.key);
  const deckBEntry = keyToCamelot(props.proposedKey);
  const compatLabel = camelotCompatibility(deckAEntry?.code, deckBEntry?.code);

  return (
    <div className="stage-card" data-renderer={rendererLabel}>
      <div className="stage-host" ref={hostRef} />
      <div className="stage-overlay-top">
        <div className="mode-pills" role="tablist" aria-label="Visualization mode">
          <button
            type="button"
            role="tab"
            aria-selected={props.mode === "acoustic"}
            className={`mode-pill ${props.mode === "acoustic" ? "active" : ""}`}
            onClick={() => props.onModeChange("acoustic")}
          >
            <span>Acoustic Space</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={props.mode === "harmonic"}
            className={`mode-pill ${props.mode === "harmonic" ? "active" : ""}`}
            onClick={() => props.onModeChange("harmonic")}
          >
            <span>Harmonic Wheel</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={props.mode === "ontology"}
            className={`mode-pill ${props.mode === "ontology" ? "active" : ""}`}
            onClick={() => props.onModeChange("ontology")}
          >
            <span>Ontology Graph</span>
          </button>
        </div>

        <div className="stage-badges">
          <span className="stage-badge">
            {rendererLabel === "deck.gl" ? "WebGL2 · deck.gl 9.4" : rendererLabel}
          </span>
          <span className="stage-badge">ZERO EXTERNAL TILES</span>
        </div>
      </div>

      <div className="stage-overlay-bottom">
        <span>
          {props.mode === "acoustic"
            ? `32-bin FFT · Centroid ${props.snapshot.spectralCentroidHz.toFixed(0)} Hz · RMS ${props.snapshot.rmsDbfs.toFixed(1)} dBFS`
            : props.mode === "harmonic"
              ? `Camelot Harmonic Wheel · Compatibility: ${compatLabel}`
              : `Click any object node to open OSDK Inspector · ${props.storeSnapshot.receipts.length} receipts`}
        </span>
        <span>
          {props.mode === "harmonic"
            ? `A ${deckAEntry?.code ?? "—"} · B ${deckBEntry?.code ?? "—"} · Preset ★ ${(props.preferredCamelotKeys ?? []).join("/") || "—"}`
            : "Local Analysis Only · rawAudioBytesSent=0"}
        </span>
      </div>
    </div>
  );
}
