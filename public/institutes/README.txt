Participating institute logos
-----------------------------
Naming : <slug>.webp  (png or svg also fine), where <slug> = the institute's slug in
         src/data/colleges (e.g. mait-delhi.webp, amity-university-noida.webp).
Size   : 400x200 px, transparent background, logo centred with some padding.
Wire-up: in src/sites/shared.ts (PARTICIPATING_INSTITUTES) add
         logo: "/institutes/<slug>.webp" to the institute entry. Without `logo`
         a text badge is shown instead.
