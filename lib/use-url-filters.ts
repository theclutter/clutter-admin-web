"use client";

import { useCallback, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

/**
 * Table filters kept in the URL, so a filtered view can be bookmarked, shared and survives a
 * refresh. Changing any filter other than `page` goes back to page 1.
 */
export function useUrlFilters<T extends Record<string, string>>(defaults: T) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const values = useMemo(() => {
    const result = { ...defaults } as T & { page: string };
    for (const key of [...Object.keys(defaults), "page"]) {
      const value = params.get(key);
      if (value !== null) (result as Record<string, string>)[key] = value;
    }
    if (!result.page) result.page = "1";
    return result;
  }, [params, defaults]);

  const set = useCallback(
    (changes: Partial<T> & { page?: string }) => {
      const next = new URLSearchParams(params.toString());
      for (const [key, value] of Object.entries(changes)) {
        if (value === undefined || value === "" || value === defaults[key]) next.delete(key);
        else next.set(key, String(value));
      }
      if (!("page" in changes)) next.delete("page");
      const query = next.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [params, router, pathname, defaults],
  );

  return [values, set] as const;
}
