import { useCallback, useContext, useState } from "react";
import { getJson } from "pankosmia-lib/http";
import { doI18n } from "pankosmia-lib/i18n";
import { enqueueSnackbar } from "notistack";
import I18nContext from "../../contexts/i18nContext";
import DebugContext from "../../contexts/debugContext";

/**
 * Checks local resources against their remote repos and updates them.
 *
 * @param list            array of burrito summaries (with `local_path` and `timestamp`)
 * @param updateFunction  (params, remoteRepoPath, postType) => Promise<{ ok, status, error }>
 *                        same function as PanDownload's `downloadFunction`,
 *                        called with postType "fetch"
 * @param onUpdated       optional (entry) => void, called after a successful update
 *                        (e.g. to reload the summaries)
 *
 * @returns {
 *   updates:      { [local_path]: "updatable" | "updating" | "upToDate" },
 *   checking:     true while the check is running,
 *   checkUpdates: () => Promise, starts the check,
 *   updateEntry:  (entry) => Promise, updates one resource
 * }
 */
export default function useResourceUpdates({
  list,
  updateFunction,
  onUpdated,
}) {
  const { i18nRef } = useContext(I18nContext);
  const { debugRef } = useContext(DebugContext);
  const [updates, setUpdates] = useState({});
  const [checking, setChecking] = useState(false);
  const t = (key) => doI18n(key, i18nRef.current);

  const setStatus = (path, status) =>
    setUpdates((current) => ({ ...current, [path]: status }));

  const checkUpdates = useCallback(async () => {
    if (!list) return;
    setChecking(true);
    try {
      // Only resources that come from a remote repo AND are on disk
      // (a local `timestamp` to compare with).
      // local_path looks like "git.door43.org/BurritoTruck/fr_psle"
      const remoteEntries = list.filter(
        (r) =>
          r.local_path &&
          !r.local_path.startsWith("_local_") &&
          r.local_path.split("/").length > 2 &&
          typeof r.timestamp === "number",
      );

      // One request per source ("git.door43.org/BurritoTruck")
      const sources = [
        ...new Set(
          remoteEntries.map((r) =>
            r.local_path.split("/").slice(0, 2).join("/"),
          ),
        ),
      ];
      // A source can be an organization or a user:
      // try the org endpoint first, then the user one
      const fetchRepos = async (url) => {
        try {
          const res = await getJson(url, debugRef.current);
          if (res.ok && Array.isArray(res.json)) {
            return { repos: res.json };
          }
          return {
            error: `${url} → ${res.status ?? "?"} ${res.error?.reason ?? ""}`,
          };
        } catch (e) {
          return { error: `${url} → ${e?.message ?? e}` };
        }
      };

      const fetchSource = async (source) => {
        const org = await fetchRepos(`/api/gitea/remote-repos/${source}`);
        if (org.repos) return { source, repos: org.repos };
        const user = await fetchRepos(`/api/gitea/user-remote-repos/${source}`);
        if (user.repos) return { source, repos: user.repos };
        return { source, errors: [org.error, user.error] };
      };

      const responses = await Promise.all(sources.map(fetchSource));

      // "<source>/<repo name>" → release date of the remote repo
      const released = {};
      const failedSources = [];
      for (const { source, repos, errors } of responses) {
        if (repos) {
          for (const repo of repos) {
            released[`${source}/${repo.name}`] = repo.released;
          }
        } else {
          failedSources.push(source);
          console.error(`Check updates failed for ${source}:`, errors);
        }
      }

      // Same rule as PanDownload: remote newer than local → updatable
      const newUpdates = {};
      for (const r of remoteEntries) {
        const remoteRelease = released[r.local_path];
        if (!remoteRelease) continue;
        const remoteUpdateTime = Date.parse(remoteRelease) / 1000;
        newUpdates[r.local_path] =
          remoteUpdateTime - r.timestamp > 0 ? "updatable" : "upToDate";
      }
      setUpdates(newUpdates);

      // How many resources can be updated
      const updatableCount = Object.values(newUpdates).filter(
        (status) => status === "updatable",
      ).length;
      enqueueSnackbar(
        updatableCount > 0
          ? t("pages:core-remote-resources:updates_found").replace(
              "%%COUNT%%",
              updatableCount,
            )
          : t("pages:core-remote-resources:no_updates_found"),
        { variant: updatableCount > 0 ? "info" : "success" },
      );

      if (failedSources.length > 0) {
        enqueueSnackbar(
          `${t("pages:core-remote-resources:check_updates_failed")} : ${failedSources.join(", ")}`,
          { variant: "error" },
        );
      }
      return newUpdates;
    } finally {
      setChecking(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [list, debugRef]);

  const updateEntry = async (entry) => {
    const path = entry.local_path;
    const label = entry.abbreviation?.toUpperCase() ?? path;
    setStatus(path, "updating");
    try {
      const response = await updateFunction({ row: entry }, path, "fetch");
      if (response.ok) {
        enqueueSnackbar(
          `${label} ${t("pages:core-remote-resources:updated")}`,
          {
            variant: "success",
          },
        );
        setStatus(path, "upToDate");
        onUpdated?.(entry);
      } else {
        enqueueSnackbar(
          `${label} ${t("pages:core-remote-resources:failed")} : ${
            response.error?.reason ?? ""
          } (${response.status})`,
          { variant: "error" },
        );
        setStatus(path, "updatable");
      }
    } catch (e) {
      console.error(e);
      enqueueSnackbar(`${label} ${t("pages:core-remote-resources:failed")}`, {
        variant: "error",
      });
      setStatus(path, "updatable");
    }
  };

  return { updates, checking, checkUpdates, updateEntry };
}
