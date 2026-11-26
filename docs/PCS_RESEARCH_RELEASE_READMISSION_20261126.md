# Research-workspace release metadata reconciliation

Recorded 2026-11-26 (Asia/Taipei), while completing the user-authorized DEMO V1 integration into the 4D Viewer.

The new upstream commits `8c1e5a86d2c24aa34e99f0582304f0318206db42` and `8b80aa9bf9ca146b83c5d319f84967d7afd2d783` add paper-text ingestion and correct the label for a source whose text was read but is too short for structure analysis. They update the research files, page references and cache tokens. The release integrity metadata still referred to their older bodies, causing one existing guard to fail after preserving those commits.

[Byte-parity evidence](evidence/pcs-4d-demo-v1/research-release-byte-parity.json) confirms:

- Both old normalized hashes match the previous main `5dd74726` exactly.
- Both current local files match GitHub main `8b80aa9b` and the public production files byte-for-byte; live parity was rechecked before this record.
- `research-workspace-runtime.js`: 122,724 bytes, raw SHA-256 `0a34eadaddd93b09a25a359e7667c380fdc6a88cbc4ad0370b855fff20deed39`, normalized SHA-256 `265ab7aea631340a0470a360bdbbac4faa8c52845e6bcf32b4c9ba31e1f4abc0`; upstream diff 198 additions / 29 deletions.
- `research-workspace.js`: 135,535 bytes, raw and normalized SHA-256 `f6cfc253d54328afa42e77c3d6402bf6712c531e5e868a8556ac4560564c00a4`; upstream diff 174 additions / 4 deletions.
- The 16 existing research URL-ingestion / workspace tests pass. Cache-token guards already pass.

This change updates only these two entries in `frozen-assets.json` and appends their exact baseline-to-current release event. It does not modify the research files, cache tokens, tests, Scientific Cartography baseline or scientific artifacts. The existing integrity guard remains enforced against subsequent edits. This routine metadata reconciliation does not broaden the scientific freeze or assert human acceptance of the expanded viewer.
