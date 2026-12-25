# Campus Life dependency notes

Keep the notices in dist/licences with every build. Install exact dependency trees using both lock files. Check release terms for transitive packages, generated native templates and the Gradle wrapper before publishing an installer.

- Plus Jakarta Sans variable font via Fontsource uses the SIL Open Font License. Lucide icons use ISC and include the Feather MIT notice.
- PDF.js (pdfjs-dist) uses Apache 2.0. Zod, jsQR, sql.js and Capacitor use MIT. SQLite is embedded in the device build via sql.js. The server uses SQLite included with Node. No Node runtime is redistributed in the ZIP.
- Development uses esbuild, Prettier, pdf-lib, the Capacitor CLI and the local Firebase emulators. No cloud SDK, model weights or personal data is needed for the sample demo.
- Original Campus Life HTML remains offline. Check the upstream licence before any redistribution. The original DayFlow source was supplied through the founder's local project archive. Verify rights to it and any desktop-specific resources before publication.

The hosted bundle uses the [Firebase JavaScript SDK](https://github.com/firebase/firebase-js-sdk/blob/main/LICENSE) under Apache 2.0. The lockfile pins the resolved modules. Legal notices are retained in the generated bundle. The Apache licence text is also included with PDF.js in dist/licences.

## QR Code Generator for JavaScript

Copyright (c) 2009 Kazuhiko Arase

[Upstream project](https://github.com/kazuhikoarase/qrcode-generator). QR Code is a registered trademark of DENSO WAVE INCORPORATED.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
