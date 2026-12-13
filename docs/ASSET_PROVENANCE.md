# Asset Provenance

## NotX mascot

The NotX mascot artwork is supplied by the project owner and is proprietary project material. The owner requires that it remain visually unchanged. The mascot is the NotX brand identity; no standalone X logo/emblem may be added. No animation is included in this phase.

The NotX Agent repository currently contains an owner-provided banner at:
- https://raw.githubusercontent.com/TheNotXDev/NotX-Agent/main/assets/notx-readme-banner.webp
- Source repository: https://github.com/TheNotXDev/NotX-Agent

This banner is reused as supplied; it is not modified. The uploaded `NotX-Web-Project-Pack(1).zip` contains only the original banner and portrait; it does not include standalone pose PNG files. The newer owner-uploaded `NotX-Web-Redesigned.html` contains 12 embedded transparent PNG pose candidates in its `MASCOT_POSES` object. During the 2026-12-09 audit, those data URIs were extracted without image editing. They are owner-supplied candidate assets, but have not yet been matched against a separate original pose-pack manifest or added as standalone repository files. Do not create replacement poses. Before using them as bundled assets, import the exact bytes, preserve alpha/transparency, map each pose to its key, and verify the SHA-256 values below.

## Provider logo policy

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:ab835ba084bf3c2df511c881475c9c429ddfff27fe93ff4e84bb5886c806a38f -->

Only official provider artwork with recorded provenance may be added. The current application uses provider names and links, without a third-party logo feed.

<!-- /coderabbit-ai-generated:v1 -->

Until each provider's exact logo is verified from an official provider source and recorded with source URL, retrieved date, variant, format, trademark/use conditions and SHA-256, display a text label linked to the provider's official website. Do not substitute invented marks or rely on remote third-party logo delivery for offline operation. Configuration remains a separate action from the provider-site link.

## Disallowed

No xAI/Grok entry or logo, no fabricated provider marks, no third-party mascot, no AI-generated or hand-drawn replacement for the owner's mascot.


## Embedded pose candidate inventory — 2026-12-09

Source: owner-uploaded `NotX-Web-Redesigned.html`, `MASCOT_POSES` object. The PNG files were extracted from the original data URIs; dimensions and hashes below describe those extracted bytes. These hashes establish identity for future import but do not prove equivalence with a separate master pose pack.

| Pose key | Extracted file | Dimensions | SHA-256 |
|---|---|---:|---|
| angry | embedded-01.png | 377 × 329 | `01ff39524d9e5741e4b3ec04159b4715fb65734199167498a8b082eabda6070f` |
| idea | embedded-02.png | 359 × 341 | `beed344ed540764fbbe026dd28cd415f13830c71335b0eba693357b3b8dea1c0` |
| laughing | embedded-03.png | 372 × 320 | `56fcc71b3893d9f836085f0a39a804d20124bf55d56384776135cfd8b12c2221` |
| presenting | embedded-04.png | 383 × 327 | `cb36ba53a314af0baf76b803523020e57c95b0918bd34b6fc5f211a1b0aa1942` |
| reach | embedded-05.png | 377 × 330 | `4f97973202ecf5dd2a55325167e9966fa97027b735bc8146720c92ef987f89d9` |
| relaxed | embedded-06.png | 345 × 324 | `9d0d5782252eaf0082842cf3bdae08d516d4af006eb82be8673841cabb514193` |
| showcase | embedded-07.png | 384 × 332 | `fa05a1c496207ec611f56ebdab3c76ab63255f1d1d821fcc6a35d385207b5b00` |
| sleeping | embedded-08.png | 384 × 271 | `6715c646c9a5615343a1a4dc4f7426c1d3a591a5eebb0b6292d4ed8c35108721` |
| thinking | embedded-09.png | 371 × 318 | `2524d49fae2449e49b94bc4467c8f6851368c9028ca4ef9aeeca7292a2b424ae` |
| thumbs-up | embedded-10.png | 375 × 332 | `b3401be163d6842ba8ea62c09e1979ba7ab528c5dc237cb728fca327979b944f` |
| waving | embedded-11.png | 352 × 323 | `e559f7917b9fe7ff9d94b3d6aed1bc838bc225b24117a87fbf898f907b400752` |
| working | embedded-12.png | 376 × 304 | `1fae5ece7bb339b6c5717d4317b29d71e0765df4554a440abcefa73409dcc207` |

Do not edit these images. When the standalone files are imported, preserve these hashes or document an explicit source-of-truth mismatch and resolve it before shipping.

## Owner-provided originals in the NotX Web Project Pack — 2026-12-09

The uploaded `NotX-Web-Project-Pack(1).zip` contains two exact owner-provided original mascot files. Their archive names end in `.png`, but their byte signatures are RIFF/WEBP. The bytes must not be transcoded; when copied into this Web repository, use a truthful `.webp` extension and preserve the hashes below.

| Project Pack path | Size | Actual format | SHA-256 | Import status |
|---|---:|---|---|---|
| `assets/mascot-originals/notx-mascot-banner-original.png` | 87,912 bytes | WebP | `d2c26512385b4de3be50336f7e7427284f35894bfce1cf4e0f4bc1a89d4c091c` | Verified from source ZIP; not yet bundled in Web repository |
| `assets/mascot-originals/notx-mascot-portrait-original.png` | 168,204 bytes | WebP | `c703349d9bc398d0534ae1311e173bf5b03ba0b06d2f24749377fc2fd2d711fc` | Verified from source ZIP; not yet bundled in Web repository |

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:6dfd36de46ccae924a095a0ef20adff26e2e37e3e6091aa9c73475076d9a9e83 -->

Launch and workspace images now use `assets/notx-readme-banner.webp`, SHA-256 `3deb4fe63ddb4766d750c5be0546100e1e425f3abdeb56309dc94e00cda858d5`, copied without transcoding from Agent. The static check verifies this digest. Neither Project Pack original matches; both remain required. Do not relabel this image as either original.

<!-- /coderabbit-ai-generated:v1 -->
