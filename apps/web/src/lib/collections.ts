import { getCollection, type CollectionEntry, type CollectionKey } from "astro:content";

/**
 * getCollection() once per build instead of once per page.
 *
 * In Astro 5 a content-layer getCollection() copies every entry of the
 * collection (spread + a deep walk of `data` for image references) on each
 * call, uncached. Detail pages read up to four whole collections, so the
 * full build was copying ~8,800 entries for each of ~8,800 pages.
 *
 * The cached array is shared by every page and frozen, so filter/map/slice
 * freely, but copy before sorting in place (`[...entries].sort()`); an
 * in-place mutation throws instead of leaking into other pages. Entry objects
 * are shared too: never write to `entry.data`.
 *
 * Entries are sorted by id. The content store's order varies from build to
 * build, and score-ranked rails (`.sort(by score).slice(0, 4)`) break ties by
 * input order, so unsorted they picked different related links on each
 * deploy.
 *
 * Dev keeps calling getCollection() directly so edits show up without a
 * restart.
 */
const cache = new Map<CollectionKey, Promise<unknown>>();

function load<C extends CollectionKey>(collection: C): Promise<CollectionEntry<C>[]> {
  return getCollection(collection).then((list) =>
    list.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)),
  );
}

export function allEntries<C extends CollectionKey>(collection: C): Promise<CollectionEntry<C>[]> {
  if (import.meta.env.DEV) return load(collection);
  let entries = cache.get(collection) as Promise<CollectionEntry<C>[]> | undefined;
  if (!entries) {
    entries = load(collection).then((list) => Object.freeze(list) as CollectionEntry<C>[]);
    cache.set(collection, entries);
  }
  return entries;
}
