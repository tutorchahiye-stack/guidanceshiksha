Brand files
-----------
Folder : brand/<site>_brand/   (site = guidance | jee | cuet)
Files  : <site>-logo.webp        1200x400 transparent, dark text, for LIGHT backgrounds (portal receipt/print header)
         <site>-logo-white.webp  1200x400 transparent, white text, for DARK backgrounds (header, footer)
         <site>-icon.webp        512x512 square -> served as PNG for /icon, /apple-icon, /favicon.ico, /icons/<size>, manifest
         <site>-og.webp          1200x630 -> served as PNG for the default /opengraph-image + /twitter-image
Notes  : logos have transparent padding; the UI crops it (mark box x86..1158, y115..301) in CSS (.lgi).
         Per-page OG images (colleges, news, exams) stay generated. Missing files fall back to generated art.
Related: promo/ (counselling + scholarship strips), departments/ (department-*.webp 600x400), about/about-us.webp (800x600).
