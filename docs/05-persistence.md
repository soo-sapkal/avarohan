# 05 — Local storage and portable JSON

## Storage design
Use localStorage for project metadata and bounded project JSON. Store one project per key (`avarohan:project:<uuid>`), an index (`avarohan:index`), and preferences (`avarohan:settings`). Include schema version in every envelope. Browser storage is origin-specific and may be cleared or unavailable; Vercel preview and production URLs have separate storage. No automatic cross-device synchronization.

Debounce autosave (suggested 750 ms), save on explicit command, and flush pending changes on visibility change where possible. Display saving/saved/error status and last successful save time. Catch quota and security errors; preserve in-memory state and offer immediate JSON download. Never delete an existing project to make space automatically. Listen for storage events and warn on conflicting edits in another tab. Do not claim localStorage writes are transactional across keys; reconcile index against project records on startup.

Large telemetry or attachments can exceed localStorage capacity. Initial release should enforce a conservative configurable size budget and allow export of large projects without promising persistence. Optional later IndexedDB adapter may store large data locally, but portable JSON must still include all supported project data or explicitly report excluded attachments before export. Avoid silently omitting data.

## JSON envelope example
```json
{
  "format": "avarohan-project",
  "schemaVersion": 1,
  "appVersion": "0.1.0",
  "exportedAt": "2026-12-23T00:00:00Z",
  "project": {
    "id": "example-id",
    "name": "Example project",
    "revision": 1,
    "createdAt": "2026-12-23T00:00:00Z",
    "updatedAt": "2026-12-23T00:00:00Z",
    "rocketConfigurations": [],
    "assemblies": [],
    "designs": [],
    "referenceSnapshots": [],
    "materials": [],
    "assets": [],
    "flightDatasets": [],
    "riskRecords": [],
    "reportSettings": {},
    "exportSettings": {},
    "workspaceState": {},
    "notes": ""
  }
}
```
Example is illustrative, not the final validation schema. Define Zod schemas for every nested record, UUIDs, ISO timestamps, finite numeric values, enums and reference integrity. Preserve source snapshots, model versions, input values, drawing annotations, imported datasets within supported limits, design revisions and report preferences. Derived results may be stored for audit but must be marked stale and recomputed when model/input versions differ. Workspace state includes active design, selected tab and relevant display settings; do not serialize transient modal state.

## Import workflow
Read file locally, check size, parse JSON safely, validate envelope, migrate older versions sequentially, validate nested data and references, show project summary and conflict options (import as copy, replace after confirmation, cancel). Commit only after successful validation. Reject unsupported future versions without modifying existing data. When copying, allocate a new project ID and preserve or consistently remap internal IDs. Never trust imported cached calculations as current. Export original backup before destructive replacement if requested.

## Tests
Round-trip full project, reload browser, multiple projects, duplicate import, corrupt JSON, unsupported version, missing references, quota failure, disabled storage, cross-tab conflict and interrupted index write. Compare canonical project data excluding export timestamps. Test JSON portability on a clean browser profile.
