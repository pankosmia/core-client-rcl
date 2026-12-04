import { useContext, useEffect, useState } from "react";
import { Box, IconButton, Tabs, Tab } from "@mui/material";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import PanListTable from "../../../rcl/v1.0/ListTable/PanListTable";
import { getJson } from "pankosmia-lib/http";
import { debugContext, netContext } from "../../../rcl";
import { enqueueSnackbar } from "notistack";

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

export default function PanListTableDemo() {
  const [summary, setSummary] = useState(null);
  const [summaryDoor43, setSummaryDoor43] = useState(null);
  const [activeTab, setActiveTab] = useState(0);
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
        `/api/gitea/remote-repos/git.door43.org/BurritoTruck`,
        debugRef.current,
      );
      setSummaryDoor43(t.json);
    }
    if (enabledRef.current) {
      getSummaryDoor43();
    }
  }, [enabledRef.current]);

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

  return (
    <Box>
      <Tabs
        value={activeTab}
        onChange={(_, newValue) => setActiveTab(newValue)}
      >
        <Tab label="Summary" />
        <Tab label="Door43 Summary" />
      </Tabs>

      {activeTab === 0 && (
        <PanListTable
          list={summary}
          onItemClick={handleItemClick}
          IconButtonSecondary={testButton}
          infoReadOnly={false}
          onInfoSaved={getSummaries}
          // gives the "Check updates" button and the "Update" lines
          updateFunction={fakeUpdateFunction}
          onUpdated={getSummaries}
        />
      )}
      {activeTab === 1 && (
        <PanListTable
          list={summaryDoor43}
          onItemClick={handleItemClick}
          IconButtonSecondary={testButton}
        />
      )}
    </Box>
  );
}
