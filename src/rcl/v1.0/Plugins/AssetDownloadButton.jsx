import { useState, useEffect, useContext } from "react";
import {
  Button,
  LinearProgress,
  Typography,
  Tooltip,
  Box,
} from "@mui/material";
import CheckCircleIcon from "@mui/icons-material/CheckOutlined";
import ErrorIcon from "@mui/icons-material/ErrorOutlined";
import DownloadIcon from "@mui/icons-material/SaveAltOutlined";
import { doI18n } from "pankosmia-lib/i18n";
import I18nContext from "../../contexts/i18nContext";
import NetContext from "../../contexts/netContext";

const LABEL_KEYS = {
  unavailable: "download_unavailable",
  checking: "download_checking",
  idle: "download",
  downloading: "download_downloading",
  installing: "download_installing",
  complete: "download_installed",
  error: "download_retry",
};

// Names of the window.electronAPI methods for each asset
const ASSET_API = {
  ffmpeg: {
    check: "checkFfmpegInstalled",
    getSize: "getFfmpegDownloadSize",
    onProgress: "onFfmpegDownloadProgress",
    onComplete: "onFfmpegDownloadComplete",
    download: "downloadFfmpeg",
  },
  firefox: {
    check: "checkFirefoxInstalled",
    getSize: "getFirefoxDownloadSize",
    onProgress: "onDownloadProgress",
    onComplete: "onDownloadComplete",
    download: "downloadFirefox",
  },
};

// Keep only entries Intl accepts, preserving the user's language order.
function toIntlLocales(languages) {
  if (!Array.isArray(languages)) return undefined;
  const valid = [];
  for (const lang of languages) {
    try {
      valid.push(...Intl.getCanonicalLocales(lang));
    } catch {
      // skip codes Intl can't use
    }
  }
  return valid.length ? valid : undefined; // undefined = system default
}

// Decimal megabytes (1 MB = 1,000,000 bytes), matching the "MB" unit label.
function formatDownloadSize(bytes, locales) {
  if (typeof bytes !== "number" || !(bytes > 0)) {
    return null;
  }
  const megabytes = bytes / 1_000_000;
  return new Intl.NumberFormat(locales, {
    style: "unit",
    unit: "megabyte",
    unitDisplay: "short",
    maximumFractionDigits: megabytes < 10 ? 1 : 0,
  }).format(megabytes);
}

export default function AssetDownloadButton({
  asset,
  actionButtonPlugin,
  positionCenter = false,
}) {
  const { i18nRef } = useContext(I18nContext);
  const { enabledRef } = useContext(NetContext);
  const isOnline = !!enabledRef.current;
  const [status, setStatus] = useState("checking"); // checking | idle | downloading | complete | error
  const [progress, setProgress] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);
  const [downloadSize, setDownloadSize] = useState(null); // bytes, or null = don't show
  const [locales, setLocales] = useState(undefined);
  const isElectron = !!window.electronAPI;
  const api = ASSET_API[asset];

  // User's ordered UI languages, used only to format the download size
  useEffect(() => {
    if (!isElectron) {
      return;
    }
    let cancelled = false;
    fetch("/api/settings/languages")
      .then((res) => (res.ok ? res.json() : null))
      .then((languages) => {
        if (!cancelled) setLocales(toIntlLocales(languages));
      })
      .catch(() => {
        // keep system default
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Installed check
  useEffect(() => {
    if (!isElectron || !api) {
      return;
    }
    let cancelled = false;
    window.electronAPI[api.check]().then((installed) => {
      if (!cancelled) {
        setStatus(installed ? "complete" : "idle");
      }
    });
    return () => {
      cancelled = true;
    };
  }, [asset]);

  // Download size: fetch once, when it's needed and the app is online
  useEffect(() => {
    if (!isElectron || !api?.getSize) {
      return;
    }
    if (!isOnline || downloadSize !== null) {
      return;
    }
    if (status !== "idle" && status !== "error") {
      return; // still checking, already installed, or mid-download
    }
    let cancelled = false;
    window.electronAPI[api.getSize]()
      .then((bytes) => {
        if (!cancelled && typeof bytes === "number" && bytes > 0) {
          setDownloadSize(bytes);
        }
      })
      .catch(() => {
        // no size shown
      });
    return () => {
      cancelled = true;
    };
  }, [asset, status, isOnline, downloadSize]);

  // Progress and completion listeners
  useEffect(() => {
    if (!isElectron || !api) {
      return;
    }
    const removeProgress = window.electronAPI[api.onProgress]((percent) => {
      if (percent === "installing") {
        setStatus("installing");
        setProgress(null);
        return;
      }
      if (typeof percent === "number" && !Number.isNaN(percent)) {
        setProgress(Math.max(0, Math.min(100, percent)));
      }
    });
    const removeComplete = window.electronAPI[api.onComplete](
      (success, message) => {
        setStatus(success ? "complete" : "error");
        setErrorMessage(success ? null : message || null);
        if (success) {
          setProgress(100);
          if (actionButtonPlugin) {
            setTimeout(() => {
              actionButtonPlugin?.();
            }, 1000);
          }
        }
      },
    );
    return () => {
      removeProgress();
      removeComplete();
    };
  }, [asset]);

  const handleInstall = () => {
    if (!isElectron || !api) {
      return;
    }
    setStatus("downloading");
    setProgress(null);
    setErrorMessage(null);
    window.electronAPI[api.download]();
  };

  const hasProgress = typeof progress === "number";

  const labelKey =
    LABEL_KEYS[status === "checking" && !isElectron ? "unavailable" : status];
  const labelText = doI18n(
    `library:pankosmia-rcl:${labelKey}`,
    i18nRef.current,
  );
  const formattedSize =
    isElectron &&
    (status === "idle" || status === "downloading" || status === "error")
      ? formatDownloadSize(downloadSize, locales)
      : null;

  const tooltipText = !isElectron
    ? doI18n("library:pankosmia-rcl:download_unavailable_tip", i18nRef.current)
    : !enabledRef.current
      ? doI18n("library:pankosmia-rcl:tooltip_offline_mode", i18nRef.current)
      : "";

  return (
    <>
      <Box
        style={{
          width: "100%",
          textAlign: positionCenter && "center",
          display: "flex",
          flexDirection: "column",
        }}
      >
        <Tooltip title={tooltipText}>
          <span>
            <Button
              size="medium"
              variant="contained"
              startIcon={
                status === "complete" ? (
                  <CheckCircleIcon />
                ) : status === "error" ? (
                  <ErrorIcon />
                ) : (
                  <DownloadIcon />
                )
              }
              onClick={handleInstall}
              disabled={
                status === "checking" ||
                status === "downloading" ||
                status === "installing" ||
                status === "complete" ||
                !isElectron ||
                !enabledRef.current
              }
            >
              {labelText}
            </Button>
          </span>
        </Tooltip>
        {formattedSize && (
          <Typography
            variant="caption"
            color="textSecondary"
            sx={{ paddingTop: "3px" }}
          >
            {formattedSize}
          </Typography>
        )}
      </Box>

      {status === "downloading" && (
        <>
          <LinearProgress
            key={hasProgress ? "determinate" : "indeterminate"}
            variant={hasProgress ? "determinate" : "indeterminate"}
            value={hasProgress ? progress : undefined}
          />
          <Typography variant="body2">
            {hasProgress
              ? `${Math.round(progress)}% ${doI18n("library:pankosmia-rcl:download_percent_complete", i18nRef.current)}`
              : doI18n(
                  "library:pankosmia-rcl:download_downloading",
                  i18nRef.current,
                )}
          </Typography>
        </>
      )}

      {status === "installing" && (
        <>
          <LinearProgress variant="indeterminate" />
          <Typography variant="body2">
            {doI18n(
              "library:pankosmia-rcl:download_installing",
              i18nRef.current,
            )}
          </Typography>
        </>
      )}

      {status === "error" && (
        <Typography variant="body2" color="error">
          {doI18n("library:pankosmia-rcl:download_failed", i18nRef.current)}
          {errorMessage ? `: ${errorMessage}` : ""}.
        </Typography>
      )}
    </>
  );
}
