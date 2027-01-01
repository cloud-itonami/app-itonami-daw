<!-- Auto-generated from osdk/ontology.mts + osdk/ontology.oac.kotoba. Do not hand-edit. -->
# cloud-itonami/app-itonami-daw — Palantir OSDK & Kotoba OaC

- **Ontology RID**: `ri.ontology.main.ontology.cloud-itonami-app-itonami-daw-v1`
- **Display Name**: KAMI DAW Ontology
- **Verification State**: `hypothesis`
- **Canonical Interface**: `gov.DomainGovernedArtifact` (zero local interface duplication)
- **Canonical Parent Target**: `oac.SekaiShushuDomain`
- **Cross-Ontology Links (2)**: `kamiDawOntologyToRepositoryAnchor` -> `gov.RepositoryAnchor`, `kamiDawOntologyToCanonicalParent` -> `oac.SekaiShushuDomain`
- **Indexed Markdown Artifacts**: 1 (`osdk/docs-manifest.oac.kotoba`)

## Local ObjectTypes (10)
- `PluginPackage` (PK: `entityId`) — A distributable audio-processing plugin artifact registered in the DAW workspace.
- `AudioObjectBed` (PK: `entityId`) — An immersive audio bed configuration (stereo, 5.1, or 7.1.4) with normalized coordinates per ITU-R BS.2076-3.
- `PublisherTrustRecord` (PK: `entityId`) — A trust record for a plugin publisher, including revocation list state and signing-key fingerprint.
- `KeyRotationRecord` (PK: `entityId`) — A compare-and-swap key rotation event for a trusted publisher's signing key.
- `WorkspaceSession` (PK: `entityId`) — An active DAW workspace session tracking open state, media/render context, and plugin load status.
- `AssetSource` (PK: `entityId`) — An external or local audio asset source registered for ingestion into the DAW workspace.
- `ListeningSession` (PK: `entityId`) — A local acoustic listening session (`rawAudioBytesSent = 0`) for AI DJ analysis (`AWAI-5008`).
- `AudioFeatureSnapshot` (PK: `entityId`) — Derived local acoustic features (RMS, spectral centroid, bands, onset density, BPM/key hypotheses).
- `GenerationProposal` (PK: `entityId`) — Green-Cross-safe, artist-free music generation proposal (`egress-off` default, `rawAudioBytesSent = 0`).
- `DeckTransitionPlan` (PK: `entityId`) — Bounded equal-power 2-deck DJ transition plan (`playbackRate` clamped `0.75..1.35`).
