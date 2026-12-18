import { useContext, useEffect, useMemo, useState } from "react";
import {
  Box,
  CircularProgress,
  IconButton,
  Tabs,
  Tab,
  Typography,
} from "@mui/material";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import {
  Check,
  FileDownloadOutlined,
  FolderOutlined,
} from "@mui/icons-material";
import PanListTable from "../../../rcl/v1.0/ListTable/PanListTable";
import { getJson } from "pankosmia-lib/http";
import { debugContext, netContext } from "../../../rcl";
import { enqueueSnackbar } from "notistack";

const DOOR43_SOURCE = "git.door43.org/BurritoTruck";

// Demo only: pretends to update the resource after 1.5 s.
// In the app, pass the same function as PanDownload's `downloadFunction`
// (called here with postType "fetch").
const fakeUpdateFunction = (params, remoteRepoPath, postType) =>
  new Promise((resolve) =>
    setTimeout(() => {
      console.log("update", remoteRepoPath, postType);
      resolve({ ok: true, status: 200 });
    }, 1500),
  );

// Demo only: an update that always fails, to test the error snackbar
const fakeFailingUpdateFunction = (params, remoteRepoPath, postType) =>
  new Promise((resolve) =>
    setTimeout(() => {
      console.log("update (fails)", remoteRepoPath, postType);
      resolve({ ok: false, status: 500, error: { reason: "Fake error" } });
    }, 1500),
  );

// Demo only: pretends to download the resource after 1.5 s.
// In the app, use PanDownload's `downloadFunction` with postType "clone".
const fakeDownloadFunction = (params, remoteRepoPath, postType) =>
  new Promise((resolve) =>
    setTimeout(() => {
      console.log("download", remoteRepoPath, postType);
      resolve({ ok: true, status: 200 });
    }, 1500),
  );

export default function PanListTableDemo() {
  const [summary, setSummary] = useState(null);
  const [summaryDoor43, setSummaryDoor43] = useState(null);
  const [activeTab, setActiveTab] = useState(0);
  // "<source>/<repo name>" → "downloading" | "downloaded" | "notDownloaded"
  // only for the downloads started here; the rest comes from the local summaries
  const [downloadStatus, setDownloadStatus] = useState({});
  const { debugRef } = useContext(debugContext);
  const { enabledRef } = useContext(netContext);

  async function getSummaries() {
    const fullMetadataResponse = await getJson(
      `/api/burrito/metadata/summaries`,
    );

    if (fullMetadataResponse.ok) {
      const entry = Object.entries(fullMetadataResponse.json).map(
        ([path, content]) => ({
          ...content,
          local_path: path,
        }),
      );

      setSummary(entry);
    }
  }

  useEffect(() => {
    getSummaries();
  }, []);

  useEffect(() => {
    async function getSummaryDoor43() {
      let t = await getJson(
        `/api/gitea/remote-repos/${DOOR43_SOURCE}`,
        debugRef.current,
      );
      setSummaryDoor43(t.json);
    }
    if (enabledRef.current) {
      getSummaryDoor43();
    }
  }, [enabledRef.current]);

  // Paths of the resources already on disk
  const localPaths = useMemo(
    () => new Set((summary ?? []).map((s) => s.local_path)),
    [summary],
  );

  // Remote repos don't carry `local_path` or the local `timestamp`, and the
  // update check needs both: add them (timestamp only when it is downloaded)
  const door43List = useMemo(() => {
    if (!summaryDoor43) return null;
    const localByPath = Object.fromEntries(
      (summary ?? []).map((s) => [s.local_path, s]),
    );
    return summaryDoor43.map((repo) => {
      const path = `${DOOR43_SOURCE}/${repo.name}`;
      return {
        ...repo,
        local_path: path,
        timestamp: localByPath[path]?.timestamp,
      };
    });
  }, [summaryDoor43, summary]);

  // A few local resources only, to test a short list
  const shortList = useMemo(
    () => (summary ? summary.slice(0, 3) : null),
    [summary],
  );

  // Same idea as PanDownload: a remote repo is downloaded when its path is local
  const getStatus = (entry) => {
    const path = `${DOOR43_SOURCE}/${entry.name}`;
    return (
      downloadStatus[path] ??
      (localPaths.has(path) ? "downloaded" : "notDownloaded")
    );
  };

  // Row click on the Door43 tab: download, unless it is already there / running
  const download = async (entry) => {
    const status = getStatus(entry);
    if (status !== "notDownloaded") return;
    const path = `${DOOR43_SOURCE}/${entry.name}`;
    const label = entry.abbreviation?.toUpperCase() ?? entry.name;
    setDownloadStatus((s) => ({ ...s, [path]: "downloading" }));
    const response = await fakeDownloadFunction({ row: entry }, path, "clone");
    if (response.ok) {
      setDownloadStatus((s) => ({ ...s, [path]: "downloaded" }));
      enqueueSnackbar(`${label} downloaded`, { variant: "success" });
      getSummaries();
    } else {
      setDownloadStatus((s) => ({ ...s, [path]: "notDownloaded" }));
      enqueueSnackbar(`${label} failed`, { variant: "error" });
    }
  };

  // Row click
  const handleItemClick = (entry) => {
    const label = entry.abbreviation || entry.name || entry.local_path || "?";
    enqueueSnackbar(`Item clicked: ${label}`, { variant: "info" });
  };

  // Test button (shown in the row actions, next to the info button)
  const testButton = (
    <IconButton
      onClick={() =>
        enqueueSnackbar("Test button clicked", { variant: "success" })
      }
    >
      <MoreVertIcon />
    </IconButton>
  );

  // Download state icon, for the Door43 tab
  const downloadIcon = (entry) => {
    const status = getStatus(entry);
    if (status === "downloading") return <CircularProgress size={20} />;
    if (status === "downloaded")
      return <Check sx={{ color: "action.disabled" }} />;
    return <FileDownloadOutlined />;
  };

  /* ---------------------------------------------------------------- */
  /* One tab per configuration of PanListTable's props                 */
  /* ---------------------------------------------------------------- */
  const configs = [
    {
      label: "Full (local)",
      description:
        "Clickable rows, per-resource 3-dots button, editable info dialog, check updates.",
      props: {
        list: summary,
        onItemClick: handleItemClick,
        renderSecondaryAction: (entry) => (
          <IconButton
            onClick={() =>
              enqueueSnackbar(`Action: ${entry.local_path}`, {
                variant: "info",
              })
            }
          >
            <MoreVertIcon />
          </IconButton>
        ),
        infoReadOnly: false,
        onInfoSaved: getSummaries,
        updateFunction: fakeUpdateFunction,
        onUpdated: getSummaries,
      },
    },
    {
      label: "Download (Door43)",
      description:
        "Start icon shows the download state, clicking a row downloads it, check updates on the downloaded repos.",
      props: {
        list: door43List,
        onItemClick: download,
        updateFunction: fakeUpdateFunction,
        onUpdated: getSummaries,
        renderSecondaryAction: () => testButton,
        renderStartIcon: downloadIcon,
      },
    },
    {
      label: "Minimal",
      description:
        "Only `list`: rows are not clickable, info dialog is read-only, no update button.",
      props: {
        list: summary,
      },
    },
    {
      label: "Without copyright",
      description:
        "Open a resource's info dialog: showCopyright={false} hides the Copyright tab, leaving Details and Language.",
      props: {
        list: summary,
        showCopyright: false,
      },
    },
    {
      label: "Clickable only",
      description: "`list` + `onItemClick`, nothing else.",
      props: {
        list: summary,
        onItemClick: handleItemClick,
      },
    },
    {
      label: "Not clickable + 3-dots",
      description:
        "No `onItemClick`: the row does not react, the 3-dots button still works.",
      props: {
        list: summary,
        renderSecondaryAction: () => testButton,
      },
    },
    {
      label: "Start icon, no click",
      description:
        "`renderStartIcon` without `onItemClick`: the icon is only decoration.",
      props: {
        list: summary,
        renderStartIcon: () => <FolderOutlined />,
      },
    },
    {
      label: "Updates fail",
      description:
        "Check updates works, but every update fails: test the error snackbar and the 'Update' line coming back.",
      props: {
        list: summary,
        onItemClick: handleItemClick,
        updateFunction: fakeFailingUpdateFunction,
      },
    },
    {
      label: "Updates + start icon",
      description:
        "Check the 'Update' line left padding: 72px when the row has a start icon (32px otherwise).",
      props: {
        list: summary,
        onItemClick: handleItemClick,
        updateFunction: fakeUpdateFunction,
        onUpdated: getSummaries,
        renderStartIcon: () => <FolderOutlined />,
      },
    },
    {
      label: "Short list",
      description: "Only the first 3 local resources.",
      props: {
        list: shortList,
        onItemClick: handleItemClick,
        renderSecondaryAction: () => testButton,
      },
    },
    {
      label: "Empty list",
      description: "`list={[]}`: nothing to show.",
      props: {
        list: [],
        onItemClick: handleItemClick,
      },
    },
    {
      label: "Loading",
      description: "`list={null}`: shows the spinner.",
      props: {
        list: null,
      },
    },
  ];

  const config = configs[activeTab];

  return (
    <Box>
      <Tabs
        value={activeTab}
        onChange={(_, newValue) => setActiveTab(newValue)}
        variant="scrollable"
        scrollButtons="auto"
      >
        {configs.map((c) => (
          <Tab key={c.label} label={c.label} />
        ))}
      </Tabs>

      <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
        {config.description}
      </Typography>

      {/* key: each tab gets a fresh PanListTable (its own update check state) */}
      <PanListTable key={config.label} {...config.props} />
    </Box>
  );
}
