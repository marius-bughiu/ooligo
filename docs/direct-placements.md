# Direct sponsorship delivery

## Before accepting dates

Both UTC dates are inclusive. Start at 00:00:00 on `starts`. Stop at 00:00:00 on the day **after** `ends`. For adjacent flights that stop and the next start are one handoff.

[Astro selects the creative](../apps/web/src/lib/ads.ts) when the build loads the module. A build started before midnight can publish yesterday’s selection afterward. [Publication](../.github/workflows/deploy.yml) runs on pushes to `main` or manual dispatch on `main`. There is no timer. Queueing, building, publication and cache refresh all take time. Even a successful release cannot change an open tab, a restored page or a saved copy.

**Decline bookings that require an exact midnight switch, uninterrupted coverage or a hard stop for every reader.** Only accept dates if the buyer agrees to the timing and cache limits and an operator can cover and verify every boundary, including recovery. Scheduled publishing or a paid service needs a separate decision and cost review.

## Rehearse offline

Use Node 22 and the locked dependencies already installed. Run this test from the repository root.

```sh
node --import tsx --test apps/web/scripts/ad-delivery.test.mjs
```

The test uses a disposable clock, two synthetic flights and local SVGs. It scopes Astro to four tool entries and runs the same [Pages packaging](../apps/web/scripts/prepare-pages.mjs) as production. Each local publication selects a fresh directory. Expect available → first sponsor → stale first sponsor at the missed handoff → second sponsor after recovery → available. The detached prior copy still shows the first sponsor. Checks cover English and French, another tool, a hub and both rate-sheet samples. Nothing is uploaded. This exercises static files only and cannot measure production cache lifetimes or propagation.

## Verify each publication

1. Follow the [booking preflight](../README.md#check-direct-placements). Record the approved pages, locales, dates, advertiser, destination, alt and artwork checksum. Use a unique versioned image URL per creative. Never replace bytes at an old URL. Retain old files for lazy images on stale pages. Public files can be fetched outside the flight.
2. Before the start, confirm the prior state. At or after each UTC boundary use the approved publication process with current reviewed `main`. Check the actual UTC build window, commit, successful Pages deployment and active release. If a build spans midnight or another release overtakes it, verify the selection again against today's UTC date.
3. Compare the deployment URL and canonical pages in a fresh session with browser caching disabled, then with normal caching. Check targeted routes and locales on desktop and phone. In the same `aside.ad-slot`, match `data-placement`, visible label and `aria-label` with localized disclosure and advertiser, link `href` and `rel="sponsored noopener"`, image `src` and `alt`. Inspect the link without clicking. Scroll the image into view. Check legibility and clipping, then match the downloaded image checksum to the approved file.
4. Verify the next sponsor or the available placeholder after expiry. Check a known unsold page and both samples on each localized `/advertise/` for placeholders with no creative. Record UTC observations, release ID and any mismatch without visitor data.

The [headers file](../apps/web/public/_headers) sets no special expiry for these pages or images. Check HTML and image responses separately for `Cache-Control`, `Age`, validators and cache status where present. Bypassing the browser cache does not flush an edge cache. One fresh response cannot establish global freshness.

## Missed publication or rollback

Check the canonical pages first. A failed build can leave the prior release serving, and a later step can fail after publication. Save a detached copy of the previous HTML and artwork for comparison.

Determine the correct selection for **now in UTC**. Fix or revert the faulty change in reviewed source, preserve current bookings and rebuild for today. If the correct creative cannot be verified, seek approval to withdraw it and publish the available slot. Never replay a missed day or restore an expired package. Repeat the checks above. Confirm the old image URL still matches the detached copy. Record any gap or overrun and escalate unresolved mismatches before claiming delivery.
