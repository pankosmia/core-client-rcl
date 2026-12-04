import { useEffect, useState } from "react";
import { Box, Typography } from "@mui/material";
import { enqueueSnackbar } from "notistack";
import { getJson } from "pankosmia-lib/http";
import SelectRessourcesHeader from "../../../rcl/v1.0/SelectRessources/SelectRessourcesHeader";
import PanListTable from "../../../rcl/v1.0/ListTable/PanListTable";

export default function SelectRessourcesDemo() {
  const [summary, setSummary] = useState(null);
  const [filtered, setFiltered] = useState([]);

  async function getSummaries() {
    const response = await getJson("/api/burrito/metadata/summaries");
    if (response.ok) {
      setSummary(
        Object.entries(response.json).map(([path, content]) => ({
          ...content,
          local_path: path,
        })),
      );
    }
  }

  useEffect(() => {
    getSummaries();
  }, []);

  const handleItemClick = (entry) => {
    const label = entry.abbreviation || entry.name || entry.local_path || "?";
    enqueueSnackbar(`Item clicked: ${label}`, { variant: "info" });
  };

  // Forces PanListTable to remount when the filtered result changes
  const listKey = filtered.map((r) => r.local_path).join("|");

  // Wait for the data: passing `summary ?? []` would create a new array
  // on every render and make the header re-filter in a loop
  if (!summary) {
    return <Typography>Loading…</Typography>;
  }

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
      <SelectRessourcesHeader list={summary} onFilter={setFiltered} />
      <PanListTable
        key={listKey}
        list={filtered}
        onItemClick={handleItemClick}
      />
    </Box>
  );
}
