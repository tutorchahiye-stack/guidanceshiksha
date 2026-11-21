Home banner images
------------------
Folder : banners/<site>_banners/   (site = guidance | jee | cuet)
Names  : <site>-banner-N-desktop.webp  (1920x600, 16:5)
         <site>-banner-N-mobile.webp   (800x1000, 4:5; used below 768px)
Current: guidance 1-4, jee 1-3, cuet 1-3.
Text   : the headline + sub-line are BAKED into the image (white text, left on desktop, top on mobile).
         The site overlays only a CTA button in the calm lower-left area, so keep that area free of text/faces.
Wire-up: src/sites/<site>.ts -> home.banners[n] = { image, mobileImage, alt (= the baked headline), href, cta }.
         Without `image` a gradient placeholder with title/subtitle is shown instead.
