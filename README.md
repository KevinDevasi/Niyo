# PhotoReady — Niyo Product Builder proof of work

## What it does

- Accepts a photo through file selection or drag and drop.
- Crops from the center to a 4:6 portrait aspect ratio.
- Resizes the output to 800 × 1200 pixels.
- Compresses to JPEG and progressively lowers quality until the file is under 2 MB.
- Provides a browser download and keeps the original photo client-side.

## HEIC interview explanation

The browser canvas API does not consistently decode HEIC across browsers. In production, I would detect HEIC by MIME type and file signature, then convert it to JPEG using a server-side image worker or a vetted bundled decoder such as `libheif`/`heic2any`. I would correct the EXIF orientation before cropping, enforce file-size and pixel-count limits, process the file in temporary private storage, return a short-lived download URL, and delete the source and output after the retention window. The worker would have retries, timeouts, and alerts for unsupported or corrupted files.

## Run locally

Open `index.html` in a browser, or run a simple static server from this folder:

```bash
python3 -m http.server 8080
```

Then visit `http://localhost:8080`.
